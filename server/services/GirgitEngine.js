const chatService = require('./ChatService');
const Room = require('../models/Room');
const Round = require('../models/Round');
const wordBankService = require('./WordBankService');
const wordPairEngine = require('./WordPairEngine');

const GIRGIT_GAMES = new Map(); // roomCode -> GirgitState

function normalizeText(str) {
  return String(str || '').replace(/\s+/g, ' ').trim().toLowerCase();
}

function sanitizeClue(raw) {
  return String(raw || '').replace(/[\r\n\t]+/g, ' ').trim().replace(/\s+/g, ' ').slice(0, 28);
}

function maxGirgitsFor(playerCount) {
  return Math.max(1, Math.floor((playerCount - 1) / 2));
}

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

class GirgitEngine {
  constructor(io) {
    this.io = io;
  }

  async initializeGame(roomCode) {
    const room = await Room.findOne({ code: roomCode }).populate('players.userId');
    if (!room) throw new Error('Room not found');
    if (GIRGIT_GAMES.has(roomCode)) return;

    const players = room.players.map((p) => ({
      id: p.userId._id.toString(),
      username: p.userId.username,
      avatarUrl: p.userId.avatarUrl,
      isSpectator: p.isSpectator || false,
      isOnline: p.isConnected !== false,
      score: 0,
    }));

    const settingsObj = room.settings?.toObject ? room.settings.toObject() : { ...room.settings };
    // Lock canonical free4talk rules: always aware, no last-chance guess
    settingsObj.girgitAwareness = 'aware';
    settingsObj.girgitsKnowEachOther = true;
    settingsObj.lastChanceGuess = false;

    const gameState = {
      roomId: room._id.toString(),
      currentRoundNumber: 1,
      settings: settingsObj,
      players,
      category: null,
      secretWord: null,
      girgitWord: null,
      assignedGirgitWords: [],
      boardWords: [], // NO word board in Modern Girgit
      girgitIds: [],
      agentIds: [],
      usedWords: [],
      usedPairKeys: [],
      eliminatedIds: [],
      pastRounds: [],
      pastClues: [],
      history: [],
      readyPlayers: new Set(),
      lastEliminatedId: null,
      lastEliminatedWasImpostor: null,
      outcome: null,
      winner: null,
      winnerClueUserId: null,
      scoreDeltas: {},
      isRevote: false,
      clueOrder: [],
      currentClueIndex: 0,
      clues: [],
      votes: [],
      timerTimeout: null,
      phase: 'ROLE_REVEAL',
      currentRoundDbId: null,
      deadlineTs: null,
    };

    GIRGIT_GAMES.set(roomCode, gameState);
    await chatService.addSystemMessage(roomCode, 'Modern Girgit — The match begins.');
    await this.startRound(roomCode);
  }

  resetGame(roomCode) {
    const game = GIRGIT_GAMES.get(roomCode);
    if (game?.timerTimeout) {
      clearTimeout(game.timerTimeout);
      game.timerTimeout = null;
    }
    GIRGIT_GAMES.delete(roomCode);
    if (this.io) this.io.to(`room:${roomCode}`).emit('girgit:state', null);
  }

  isGameActive(roomCode) {
    return GIRGIT_GAMES.has(roomCode);
  }

  _alivePlayers(game) {
    const elim = new Set(game.eliminatedIds || []);
    return game.players.filter((p) => !p.isSpectator && !elim.has(p.id));
  }

  _onlineAlivePlayers(game) {
    return this._alivePlayers(game).filter((p) => p.isOnline !== false);
  }

  async startRound(roomCode) {
    const game = GIRGIT_GAMES.get(roomCode);
    if (!game) return;
    if (game.timerTimeout) clearTimeout(game.timerTimeout);

    // Archive previous round clues BEFORE clearing so alive players can compare hints
    if (game.currentRoundNumber > 1 && game.clues && game.clues.length > 0) {
      game.pastClues.push({
        round: game.currentRoundNumber - 1,
        clues: game.clues.map((c) => ({ userId: c.userId, text: c.text, skipped: Boolean(c.skipped) })),
      });
      game.pastRounds.push({
        roundNumber: game.currentRoundNumber - 1,
        category: game.category,
        secretWord: game.secretWord,
        girgitWord: game.girgitWord,
        girgitIds: game.girgitIds.slice(),
        eliminatedId: game.lastEliminatedId || null,
        clues: [...game.clues],
      });
    }

    game.clues = [];
    game.votes = [];
    game.clueOrder = [];
    game.currentClueIndex = 0;
    game.lastEliminatedId = null;
    game.lastEliminatedWasImpostor = null;
    game.outcome = null;
    game.isRevote = false;
    game.scoreDeltas = {};
    game.boardWords = []; // Strictly NO word board in Modern Girgit

    const isNewMatch =
      game.currentRoundNumber === 1 ||
      !game.secretWord ||
      !game.category ||
      game.girgitIds.length === 0;

    if (isNewMatch) {
      game.phase = 'ROLE_REVEAL';
      game.readyPlayers = new Set();

      const eligibleForRoles = game.players.filter((p) => !p.isSpectator);
      const maxG = maxGirgitsFor(Math.max(3, eligibleForRoles.length));
      const girgitCountLimit = Math.min(maxG, Math.max(1, game.settings.girgitCount || 1));

      // Primary: canonical 23-category Excel pair bank (4,245 deduplicated pairs) with shuffle bag
      const pairPack = wordPairEngine.getGirgitRoundPair(
        game.settings.enabledCategories,
        girgitCountLimit,
        game.usedPairKeys
      );

      if (pairPack) {
        game.category = pairPack.category;
        game.secretWord = pairPack.secretWord;
        game.assignedGirgitWords = pairPack.decoys;
        game.girgitWord = pairPack.decoyWord;
        if (pairPack.bagReset) game.usedPairKeys = [];
        game.usedPairKeys.push(pairPack.pairKey);
      } else {
        // Fallback only if girgit-pairs.json is missing
        const enabledCategories = game.settings.enabledCategories;
        if (!enabledCategories || !enabledCategories.length) throw new Error('No categories enabled');
        game.category = enabledCategories[Math.floor(Math.random() * enabledCategories.length)];
        const { boardWords, secretWord } = await wordBankService.getRoundBoard(game.category, 9);
        game.secretWord = secretWord;
        const difficulty = game.settings.wordCloseness || 'medium';
        const sameWord = game.settings.girgitWordAssignment !== 'different';
        const assigned = wordPairEngine.getGirgitWords(
          game.category, secretWord, boardWords, difficulty, girgitCountLimit, sameWord, game.usedWords
        );
        game.assignedGirgitWords = assigned;
        game.girgitWord = assigned[0];
      }

      game.usedWords.push(game.secretWord);
      game.assignedGirgitWords.forEach((w) => game.usedWords.push(w));

      const shuffled = shuffle(eligibleForRoles);
      game.girgitIds = shuffled.slice(0, girgitCountLimit).map((p) => p.id);
      game.agentIds = shuffled.slice(girgitCountLimit).map((p) => p.id);
    }

    // Active alive players enter randomized clue turn order
    const activeEligible = this._alivePlayers(game);
    game.clueOrder = shuffle(activeEligible).map((p) => p.id);

    try {
      const round = new Round({
        roomId: game.roomId,
        roundNumber: game.currentRoundNumber,
        category: game.category,
        secretWord: game.secretWord,
        chameleonUserId: game.girgitIds[0],
      });
      const savedRound = await round.save();
      game.currentRoundDbId = savedRound._id;
    } catch (err) {
      console.error('[GirgitEngine] Round save error:', err.message);
    }

    // Push private word reveals to every player (same word persists on Round 2+!)
    game.players.forEach((p) => {
      this._emitPrivateReveal(game, p.id);
    });

    if (isNewMatch) {
      const duration = 12000; // Canonical 12s Role Reveal timer
      game.deadlineTs = Date.now() + duration;
      this.broadcastState(roomCode, game, { deadlineTs: game.deadlineTs });
      this.io.to(`room:${roomCode}`).emit('girgit:refresh_roles');

      game.timerTimeout = setTimeout(() => {
        this.startCluePhase(roomCode);
      }, duration);
    } else {
      // Round 2+: skip ROLE_REVEAL and jump straight into CLUE_TURNS with the SAME word
      this.startCluePhase(roomCode);
    }
  }

  _emitPrivateReveal(game, userId, socketId = null) {
    const player = game.players.find((p) => p.id === userId);
    if (!player) return;
    const isGirgit = game.girgitIds.includes(userId);
    const multipleGirgits = game.girgitIds.length > 1;
    const allyIds = isGirgit && multipleGirgits ? game.girgitIds.slice() : isGirgit ? [userId] : [];
    const decoyWord = isGirgit
      ? game.assignedGirgitWords[game.girgitIds.indexOf(userId) % Math.max(1, game.assignedGirgitWords.length)] || game.girgitWord
      : null;

    const payload = {
      category: game.category,
      boardWords: [],
      isGirgit,
      word: isGirgit ? decoyWord : player.isSpectator ? null : game.secretWord,
      girgitIds: allyIds,
      allyIds,
    };

    const target = socketId || `user:${userId}`;
    this.io.to(target).emit('girgit:word_reveal', payload);
  }

  handlePlayerReady(roomCode, userId) {
    const game = GIRGIT_GAMES.get(roomCode);
    if (!game || game.phase !== 'ROLE_REVEAL') return;
    const elim = new Set(game.eliminatedIds || []);
    const p = game.players.find((pl) => pl.id === userId);
    if (!p || p.isSpectator || elim.has(userId)) return;

    game.readyPlayers.add(userId);
    this.broadcastState(roomCode, game);

    const eligible = this._onlineAlivePlayers(game);
    if (eligible.length > 0 && eligible.every((pl) => game.readyPlayers.has(pl.id))) {
      clearTimeout(game.timerTimeout);
      this.startCluePhase(roomCode);
    }
  }

  startCluePhase(roomCode) {
    const game = GIRGIT_GAMES.get(roomCode);
    if (!game) return;
    game.phase = 'CLUE_TURNS';
    game.currentClueIndex = 0;
    this._advanceClue(roomCode);
  }

  _advanceClue(roomCode) {
    const game = GIRGIT_GAMES.get(roomCode);
    if (!game || game.phase !== 'CLUE_TURNS') return;
    if (game.timerTimeout) clearTimeout(game.timerTimeout);

    while (
      game.currentClueIndex < game.clueOrder.length &&
      game.players.find((p) => p.id === game.clueOrder[game.currentClueIndex])?.isOnline === false
    ) {
      game.clues.push({
        userId: game.clueOrder[game.currentClueIndex],
        text: '—',
        submittedAt: new Date(),
        reactions: [],
        skipped: true,
      });
      game.currentClueIndex++;
    }

    if (game.currentClueIndex >= game.clueOrder.length) {
      this._endCluePhase(roomCode);
      return;
    }

    const currentUserId = game.clueOrder[game.currentClueIndex];
    const turnMs = (game.settings.timerSeconds || 30) * 1000;
    game.deadlineTs = Date.now() + turnMs;

    this.io.to(`room:${roomCode}`).emit('girgit:clue_turn', { currentUserId });
    this.broadcastState(roomCode, game, { endsAt: game.deadlineTs, deadlineTs: game.deadlineTs, currentClueTurnUserId: currentUserId });

    game.timerTimeout = setTimeout(() => {
      if (!game.clues.find((c) => c.userId === currentUserId)) {
        game.clues.push({
          userId: currentUserId,
          text: '—',
          submittedAt: new Date(),
          reactions: [],
          skipped: true,
        });
      }
      game.currentClueIndex++;
      this._advanceClue(roomCode);
    }, turnMs);
  }

  handleClueSubmit(roomCode, userId, rawText) {
    const game = GIRGIT_GAMES.get(roomCode);
    if (!game || game.phase !== 'CLUE_TURNS') return;
    if (game.eliminatedIds.includes(userId)) return;

    const currentUserId = game.clueOrder[game.currentClueIndex];
    if (currentUserId !== userId) return;
    if (game.clues.find((c) => c.userId === userId)) return;

    const text = sanitizeClue(rawText);
    if (!text) return;

    game.clues.push({ userId, text, submittedAt: new Date(), reactions: [] });
    this.io.to(`room:${roomCode}`).emit('girgit:clue_submitted', { userId, text });

    if (game.timerTimeout) clearTimeout(game.timerTimeout);

    // Exact-word Instant Win rule (case-insensitive, collapsed whitespace)
    const isGirgit = game.girgitIds.includes(userId);
    if (isGirgit && normalizeText(text) === normalizeText(game.secretWord)) {
      const deltas = {};
      game.players.forEach((p) => {
        if (game.girgitIds.includes(p.id)) {
          p.score += 100;
          deltas[p.id] = 100;
        } else {
          deltas[p.id] = 0;
        }
      });
      game.scoreDeltas = deltas;
      game.winner = 'girgits';
      game.winnerClueUserId = userId;
      game.outcome = 'girgit_instant_win';
      game.history.push({
        round: game.currentRoundNumber,
        category: game.category,
        secretWord: game.secretWord,
        decoyWord: game.girgitWord,
        impostorIds: game.girgitIds.slice(),
        winnerClueUserId: userId,
        winner: 'girgits',
        outcome: 'girgit_instant_win',
      });
      chatService.addSystemMessage(roomCode, `Instant Win! A Girgit wrote the exact secret word ("${game.secretWord}")!`);
      this.endGame(roomCode);
      return;
    }

    game.currentClueIndex++;
    this.broadcastState(roomCode, game);
    this._advanceClue(roomCode);
  }

  _endCluePhase(roomCode) {
    const game = GIRGIT_GAMES.get(roomCode);
    if (!game) return;
    if (game.currentRoundDbId) {
      Round.findByIdAndUpdate(game.currentRoundDbId, { clues: game.clues }).catch(() => {});
    }
    this.startDiscussion(roomCode);
  }

  startDiscussion(roomCode) {
    const game = GIRGIT_GAMES.get(roomCode);
    if (!game) return;
    if (game.timerTimeout) clearTimeout(game.timerTimeout);

    game.phase = 'DISCUSSION';
    game.readyPlayers = new Set();
    chatService.addSystemMessage(roomCode, 'Discussion started — mark Ready to Vote when done.');
    const duration = (game.settings.discussionSeconds || 90) * 1000;
    game.deadlineTs = Date.now() + duration;

    this.broadcastState(roomCode, game, { deadlineTs: game.deadlineTs });

    game.timerTimeout = setTimeout(() => this.startVoting(roomCode), duration);
  }

  handleDiscussionReady(roomCode, userId) {
    const game = GIRGIT_GAMES.get(roomCode);
    if (!game || game.phase !== 'DISCUSSION') return;
    const elim = new Set(game.eliminatedIds || []);
    const p = game.players.find((pl) => pl.id === userId);
    if (!p || p.isSpectator || elim.has(userId)) return;

    game.readyPlayers.add(userId);
    const eligible = this._onlineAlivePlayers(game);
    if (eligible.length > 0 && eligible.every((pl) => game.readyPlayers.has(pl.id))) {
      clearTimeout(game.timerTimeout);
      this.startVoting(roomCode);
    } else {
      this.broadcastState(roomCode, game);
    }
  }

  // Allowed across CLUE_TURNS, DISCUSSION, and VOTING (matching free4talk engine.js)
  handleClueReaction(roomCode, userId, clueUserId, reactionType) {
    const game = GIRGIT_GAMES.get(roomCode);
    if (!game || !['CLUE_TURNS', 'DISCUSSION', 'VOTING'].includes(game.phase)) return;
    if (!['sus', 'vague', 'agree'].includes(reactionType)) return;

    const clue = game.clues.find((c) => c.userId === clueUserId);
    if (!clue) return;
    if (!Array.isArray(clue.reactions)) clue.reactions = [];

    const existingIdx = clue.reactions.findIndex((r) => r.userId === userId && r.type === reactionType);
    if (existingIdx >= 0) {
      clue.reactions.splice(existingIdx, 1);
    } else {
      clue.reactions = clue.reactions.filter((r) => r.userId !== userId);
      clue.reactions.push({ userId, type: reactionType });
    }
    this.broadcastState(roomCode, game);
  }

  callVote() {
    // Intentionally disabled per canonical free4talk rules: no Call Vote Early.
  }

  startVoting(roomCode, isRevote = false) {
    const game = GIRGIT_GAMES.get(roomCode);
    if (!game) return;
    if (game.timerTimeout) clearTimeout(game.timerTimeout);

    game.phase = 'VOTING';
    game.isRevote = Boolean(isRevote);
    game.votes = [];
    chatService.addSystemMessage(roomCode, isRevote ? 'Sudden-death revote (15s)!' : 'Voting started — who is the Girgit?');
    const duration = isRevote ? 15000 : (game.settings.votingSeconds || 30) * 1000;
    game.deadlineTs = Date.now() + duration;

    this.broadcastState(roomCode, game, { deadlineTs: game.deadlineTs });

    game.timerTimeout = setTimeout(() => this.endVoting(roomCode), duration);
  }

  handleVote(roomCode, voterId, votedForId) {
    const game = GIRGIT_GAMES.get(roomCode);
    if (!game || game.phase !== 'VOTING') return;
    if (game.eliminatedIds.includes(voterId)) return;

    const aliveIds = this._alivePlayers(game).map((p) => p.id);
    if (votedForId !== 'skip' && !aliveIds.includes(votedForId)) return;

    const existing = game.votes.find((v) => v.voterId === voterId);
    if (existing) {
      existing.votedForId = votedForId;
    } else {
      game.votes.push({ voterId, votedForId });
    }

    this.io.to(`room:${roomCode}`).emit('girgit:vote_submitted', { userId: voterId, votes: game.votes });
    this.broadcastState(roomCode, game);

    const online = this._onlineAlivePlayers(game);
    if (online.length > 0 && game.votes.length >= online.length) {
      clearTimeout(game.timerTimeout);
      this.endVoting(roomCode);
    }
  }

  async endVoting(roomCode) {
    const game = GIRGIT_GAMES.get(roomCode);
    if (!game) return;
    if (game.timerTimeout) clearTimeout(game.timerTimeout);

    // Count all votes INCLUDING 'skip' (canonical free4talk behavior: skip plurality triggers revote/no elimination)
    const voteCounts = {};
    game.votes.forEach((v) => {
      voteCounts[v.votedForId] = (voteCounts[v.votedForId] || 0) + 1;
    });

    let maxVotes = 0;
    let eliminatedId = null;
    let isTie = false;

    Object.keys(voteCounts).forEach((id) => {
      if (voteCounts[id] > maxVotes) {
        maxVotes = voteCounts[id];
        eliminatedId = id;
        isTie = false;
      } else if (voteCounts[id] === maxVotes) {
        isTie = true;
      }
    });

    if (eliminatedId === 'skip') eliminatedId = null;

    if (isTie || !eliminatedId) {
      if (game.settings.tieVote === 'revote' && !game.isRevote) {
        this.startVoting(roomCode, true);
        return;
      }
      game.isRevote = false;
      await chatService.addSystemMessage(roomCode, 'The vote tied — no one is eliminated this round.');
      this.endRound(roomCode, null, null);
      return;
    }

    game.isRevote = false;
    if (!game.eliminatedIds.includes(eliminatedId)) {
      game.eliminatedIds.push(eliminatedId);
    }

    const isGirgitEliminated = game.girgitIds.includes(eliminatedId);
    const eliminatedPlayer = game.players.find((p) => p.id === eliminatedId);
    await chatService.addSystemMessage(
      roomCode,
      `${eliminatedPlayer?.username || 'Someone'} was eliminated — they were ${isGirgitEliminated ? 'a Girgit' : 'an innocent Agent'}.`
    );

    this.endRound(roomCode, eliminatedId, isGirgitEliminated);
  }

  async endRound(roomCode, eliminatedId, isGirgitEliminated = null) {
    const game = GIRGIT_GAMES.get(roomCode);
    if (!game) return;
    if (game.timerTimeout) clearTimeout(game.timerTimeout);
    game.deadlineTs = null;

    const deltas = {};
    game.players.forEach((p) => { deltas[p.id] = 0; });

    if (isGirgitEliminated) {
      game.players.forEach((p) => {
        if (game.girgitIds.includes(p.id)) return;
        const vote = game.votes.find((v) => v.voterId === p.id);
        if (vote && game.girgitIds.includes(vote.votedForId)) {
          p.score += 50;
          deltas[p.id] = 50;
        }
      });
      game.outcome = 'girgit_eliminated';
    } else if (eliminatedId) {
      game.players.forEach((p) => {
        if (game.girgitIds.includes(p.id)) {
          p.score += 100;
          deltas[p.id] = 100;
        }
      });
      game.outcome = 'agent_eliminated';
    } else {
      game.outcome = 'tie_no_elimination';
    }

    game.scoreDeltas = deltas;
    game.lastEliminatedId = eliminatedId;
    game.lastEliminatedWasImpostor = isGirgitEliminated;

    game.history.push({
      round: game.currentRoundNumber,
      category: game.category,
      secretWord: game.secretWord,
      decoyWord: game.girgitWord,
      impostorIds: game.girgitIds.slice(),
      eliminatedId,
      wasGirgit: isGirgitEliminated,
      outcome: game.outcome,
    });

    if (game.currentRoundDbId) {
      await Round.findByIdAndUpdate(game.currentRoundDbId, {
        votes: game.votes,
        eliminatedUserId: eliminatedId,
        eliminatedWasChameleon: Boolean(isGirgitEliminated),
        outcome: game.outcome,
        endedAt: new Date(),
      }).catch(() => {});
    }

    // Immediate win check (since lastChanceGuess is locked false per free4talk rules)
    const alive = this._alivePlayers(game);
    const aliveGirgits = alive.filter((p) => game.girgitIds.includes(p.id)).length;
    const aliveAgents = alive.length - aliveGirgits;

    if (aliveGirgits === 0) {
      game.winner = 'agents';
      await this.endGame(roomCode, { eliminatedId, isGirgitEliminated });
      return;
    }
    if (aliveAgents === 0 || aliveGirgits >= aliveAgents || game.currentRoundNumber >= (game.settings.roundCount || 3)) {
      game.winner = 'girgits';
      await this.endGame(roomCode, { eliminatedId, isGirgitEliminated });
      return;
    }

    game.phase = 'ELIMINATION';
    this.broadcastState(roomCode, game, { eliminatedId, isGirgitEliminated });
  }

  handleGirgitGuess(roomCode, userId, guessedWord) {
    const game = GIRGIT_GAMES.get(roomCode);
    if (!game || game.phase !== 'ELIMINATION') return;
    // Strict guard: only allowed if enabled AND eliminated player is actually a Girgit
    if (!game.settings.lastChanceGuess) return;
    if (!game.lastEliminatedWasImpostor || game.lastEliminatedId !== userId) return;
    if (!game.girgitIds.includes(userId)) return;

    const clean = String(guessedWord || '').trim();
    if (!clean) return;
    if (clean === '__SKIP__') {
      this.nextRound(roomCode);
      return;
    }

    if (normalizeText(clean) === normalizeText(game.secretWord)) {
      game.players.forEach((p) => {
        if (game.girgitIds.includes(p.id)) {
          p.score += 100;
          game.scoreDeltas[p.id] = (game.scoreDeltas[p.id] || 0) + 100;
        }
      });
      game.winner = 'girgits';
      game.outcome = 'girgit_guessed_word';
      if (game.history.length > 0 && game.history[game.history.length - 1].round === game.currentRoundNumber) {
        game.history[game.history.length - 1].outcome = 'girgit_guessed_word';
      }
      this.endGame(roomCode);
    } else {
      this.nextRound(roomCode);
    }
  }

  nextRound(roomCode) {
    const game = GIRGIT_GAMES.get(roomCode);
    if (!game || game.phase !== 'ELIMINATION') return;

    const alive = this._alivePlayers(game);
    const aliveGirgits = alive.filter((p) => game.girgitIds.includes(p.id)).length;
    const aliveAgents = alive.length - aliveGirgits;

    if (aliveGirgits === 0) {
      game.winner = 'agents';
      this.endGame(roomCode);
    } else if (aliveAgents === 0 || aliveGirgits >= aliveAgents || game.currentRoundNumber >= (game.settings.roundCount || 3)) {
      game.winner = 'girgits';
      this.endGame(roomCode);
    } else {
      game.currentRoundNumber++;
      this.startRound(roomCode);
    }
  }

  async endGame(roomCode, extra = {}) {
    const game = GIRGIT_GAMES.get(roomCode);
    if (!game) return;
    if (game.timerTimeout) clearTimeout(game.timerTimeout);
    game.deadlineTs = null;

    const room = await Room.findById(game.roomId);
    if (room) {
      room.players.forEach((p) => { p.isSpectator = false; });
      room.status = 'finished';
      await room.save();
    }

    game.phase = 'GAME_OVER';
    this.broadcastState(roomCode, game, extra);
    await this._saveLeaderboardScores(game);
  }

  handleDisconnect(roomCode, userId) {
    const game = GIRGIT_GAMES.get(roomCode);
    if (!game) return;
    const player = game.players.find((p) => p.id === userId);
    if (player) {
      player.isOnline = false;
      this.broadcastState(roomCode, game);
    }
  }

  syncPlayerProfiles(roomCode, populatedRoom) {
    const game = GIRGIT_GAMES.get(roomCode);
    if (!game) return;
    let changed = false;
    populatedRoom.players.forEach((rp) => {
      const p = game.players.find((gp) => gp.id === rp.userId._id.toString());
      if (p) {
        if (p.username !== rp.userId.username) { p.username = rp.userId.username; changed = true; }
        if (p.avatarUrl !== rp.userId.avatarUrl) { p.avatarUrl = rp.userId.avatarUrl; changed = true; }
        if (rp.isConnected !== undefined && p.isOnline !== rp.isConnected) { p.isOnline = rp.isConnected; changed = true; }
        if (rp.isSpectator !== undefined && p.isSpectator !== rp.isSpectator) { p.isSpectator = rp.isSpectator; changed = true; }
      } else {
        game.players.push({
          id: rp.userId._id.toString(),
          username: rp.userId.username,
          avatarUrl: rp.userId.avatarUrl,
          score: 0,
          isOnline: rp.isConnected !== false,
          isSpectator: true,
        });
        changed = true;
      }
    });
    if (changed) this.broadcastState(roomCode, game);
  }

  sendStateToUser(roomCode, socketId, userId) {
    const game = GIRGIT_GAMES.get(roomCode);
    if (!game) return;

    this.io.to(socketId).emit('girgit:state', this._sanitize(game));

    const player = game.players.find((p) => p.id === userId);
    if (player) {
      if (!player.isOnline) {
        player.isOnline = true;
        this.broadcastState(roomCode, game);
      }
      this._emitPrivateReveal(game, userId, socketId);
    }
  }

  broadcastState(roomCode, game, extra = {}) {
    const sanitized = { ...this._sanitize(game), ...extra };
    this.io.to(`room:${roomCode}`).emit('girgit:state', sanitized);
  }

  _sanitize(game) {
    const revealSecrets = game.phase === 'GAME_OVER';
    return {
      phase: game.phase,
      currentRoundNumber: game.currentRoundNumber,
      totalRounds: game.settings.roundCount || 3,
      category: game.category,
      boardWords: [],
      clues: game.clues,
      votes: game.votes,
      players: game.players,
      settings: game.settings,
      clueOrder: game.clueOrder,
      currentClueIndex: game.currentClueIndex,
      currentClueTurnUserId: game.clueOrder?.[game.currentClueIndex] ?? null,
      pastRounds: game.pastRounds,
      pastClues: game.pastClues,
      history: game.history,
      eliminatedIds: game.eliminatedIds,
      readyPlayers: Array.from(game.readyPlayers || []),
      scoreDeltas: game.scoreDeltas,
      outcome: game.outcome,
      winner: game.winner,
      winnerClueUserId: game.winnerClueUserId ?? null,
      isRevote: game.isRevote,
      deadlineTs: game.deadlineTs,
      endsAt: game.deadlineTs,
      eliminatedId: game.lastEliminatedId,
      isGirgitEliminated: game.lastEliminatedWasImpostor,
      // Only reveal full secretWord/decoyWord/all girgitIds at GAME_OVER (keeps same-word elimination rounds secret!)
      girgitIds: revealSecrets ? game.girgitIds : [],
      secretWord: revealSecrets ? game.secretWord : null,
      girgitWord: revealSecrets ? game.girgitWord : null,
    };
  }

  async _saveLeaderboardScores(game) {
    const User = require('../models/User');
    for (const player of game.players) {
      try {
        const user = await User.findById(player.id);
        if (!user || user.isGuest) continue;
        const isGirgit = game.girgitIds.includes(player.id);
        const playerScore = player.score || 0;
        const won = (game.winner === 'girgits' && isGirgit) || (game.winner === 'agents' && !isGirgit);

        if (!user.leaderboard) user.leaderboard = {};
        user.leaderboard.totalScore = (user.leaderboard.totalScore || 0) + playerScore;

        const bucketKey = isGirgit ? 'asChameleon' : 'asAgent';
        if (!user.leaderboard[bucketKey]) user.leaderboard[bucketKey] = { score: 0, wins: 0, gamesPlayed: 0 };
        user.leaderboard[bucketKey].score += playerScore;
        user.leaderboard[bucketKey].gamesPlayed += 1;
        if (won) user.leaderboard[bucketKey].wins += 1;

        user.markModified('leaderboard');
        await user.save();
      } catch (err) {
        console.error(`[Girgit Leaderboard] Failed for ${player.id}:`, err.message);
      }
    }
  }
}

let instance = null;
module.exports = {
  init: (io) => {
    if (!instance) instance = new GirgitEngine(io);
    return instance;
  },
  getInstance: () => instance,
  GIRGIT_GAMES,
  GirgitEngine,
};
