const fs = require('fs');
const path = require('path');
const Room = require('../models/Room');
const Round = require('../models/Round');
const wordBankService = require('./WordBankService');
const chatService = require('./ChatService');

const ACTIVE_GAMES = new Map(); // code -> GameState

let classicBankCache = null;
function loadClassicBank() {
  if (classicBankCache) return classicBankCache;
  const p = path.join(__dirname, '../data/classic-words.json');
  if (fs.existsSync(p)) {
    try {
      classicBankCache = JSON.parse(fs.readFileSync(p, 'utf8'));
      return classicBankCache;
    } catch (err) {
      console.error('[GameEngine] Failed to read classic-words.json:', err.message);
    }
  }
  return null;
}

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function normalizeText(str) {
  return String(str || '').replace(/\s+/g, ' ').trim().toLowerCase();
}

function sanitizeClue(raw) {
  return String(raw || '').replace(/[\r\n\t]+/g, ' ').trim().replace(/\s+/g, ' ').slice(0, 28);
}

class GameEngine {
  constructor(io) {
    this.io = io;
  }

  async initializeGame(roomCode) {
    const room = await Room.findOne({ code: roomCode }).populate('players.userId');
    if (!room) throw new Error('Room not found');
    if (ACTIVE_GAMES.has(roomCode)) return;

    const playersWithScores = room.players.map((p) => ({
      id: p.userId._id.toString(),
      username: p.userId.username,
      avatarUrl: p.userId.avatarUrl,
      score: 0,
      isOnline: p.isConnected !== false,
      isSpectator: p.isSpectator || false,
    }));

    const gameState = {
      code: roomCode,
      roomId: room._id,
      players: playersWithScores,
      settings: room.settings,
      currentRoundNumber: 1,
      chameleonId: null,
      peekProviderId: null,
      peekSent: false,
      secretWord: null,
      boardWords: [],
      category: null,
      clues: [],
      submittedClueIds: [],
      agentClueFeed: [],
      votes: [],
      readyIds: [],
      discussionReadyIds: [],
      chameleonGuess: null,
      chameleonGuessCorrect: null,
      scoreDeltas: {},
      outcome: null,
      winner: null,
      history: [],
      timerTimeout: null,
      previousChameleonId: null,
      endsAt: null,
      phase: 'assigning_roles',
    };

    ACTIVE_GAMES.set(roomCode, gameState);
    await chatService.addSystemMessage(roomCode, `Round ${gameState.currentRoundNumber} started!`);
    await this.startRound(roomCode);
  }

  resetGame(roomCode) {
    const game = ACTIVE_GAMES.get(roomCode);
    if (game && game.timerTimeout) {
      clearTimeout(game.timerTimeout);
      game.timerTimeout = null;
    }
    ACTIVE_GAMES.delete(roomCode);
    if (this.io) {
      this.io.to(`room:${roomCode}`).emit('game:state', null);
    }
  }

  isGameActive(roomCode) {
    return ACTIVE_GAMES.has(roomCode);
  }

  async _pickBoardAndCategory(enabledCategories) {
    const bank = loadClassicBank();
    if (bank) {
      const allNames = Object.keys(bank);
      const valid = Array.isArray(enabledCategories)
        ? enabledCategories.filter((c) => bank[c] && Array.isArray(bank[c].words) && bank[c].words.length >= 9)
        : [];
      // If user picked exclusively DB/custom categories not in classic-words.json, use MongoDB fallback
      const hasOnlyCustom =
        Array.isArray(enabledCategories) &&
        enabledCategories.length > 0 &&
        valid.length === 0;

      if (!hasOnlyCustom) {
        const pool = valid.length > 0 ? valid : allNames;
        const category = pool[Math.floor(Math.random() * pool.length)];
        const picked = shuffle(bank[category].words).slice(0, 9);
        const secretWord = picked[Math.floor(Math.random() * picked.length)];
        return { category, boardWords: picked, secretWord };
      }
    }

    if (!enabledCategories || enabledCategories.length === 0) {
      throw new Error('No categories enabled');
    }
    const category = enabledCategories[Math.floor(Math.random() * enabledCategories.length)];
    const { boardWords, secretWord } = await wordBankService.getRoundBoard(category, 9);
    return { category, boardWords, secretWord };
  }

  async startRound(roomCode) {
    const game = ACTIVE_GAMES.get(roomCode);
    if (!game) return;
    if (game.timerTimeout) clearTimeout(game.timerTimeout);

    game.phase = 'assigning_roles';
    game.clues = [];
    game.submittedClueIds = [];
    game.agentClueFeed = [];
    game.votes = [];
    game.readyIds = [];
    game.discussionReadyIds = [];
    game.peekSent = false;
    game.chameleonGuess = null;
    game.chameleonGuessCorrect = null;
    game.scoreDeltas = {};
    game.outcome = null;
    game.winner = null;

    // 1. Assign rotating Chameleon
    let potentialChameleons = game.players.filter((p) => !p.isSpectator && !p.hasLeftRound && p.id !== game.previousChameleonId);
    if (potentialChameleons.length === 0) {
      potentialChameleons = game.players.filter((p) => !p.isSpectator && !p.hasLeftRound);
    }
    const chameleon = potentialChameleons[Math.floor(Math.random() * potentialChameleons.length)];
    game.chameleonId = chameleon.id;
    game.previousChameleonId = chameleon.id;

    // Always pre-select 1 random Agent to provide the private hint peek to the Chameleon
    const agents = game.players.filter((p) => !p.isSpectator && !p.hasLeftRound && p.id !== game.chameleonId);
    game.peekProviderId = agents.length > 0 ? agents[Math.floor(Math.random() * agents.length)].id : null;

    // 2. Pick category & 3x3 board (9 words)
    const { category, boardWords, secretWord } = await this._pickBoardAndCategory(game.settings.enabledCategories);
    game.category = category;
    game.secretWord = secretWord;
    game.boardWords = boardWords;

    // Save round to DB
    try {
      const round = new Round({
        roomId: game.roomId,
        roundNumber: game.currentRoundNumber,
        category: game.category,
        secretWord: game.secretWord,
        chameleonUserId: game.chameleonId,
      });
      const savedRound = await round.save();
      game.currentRoundDbId = savedRound._id;
    } catch (err) {
      console.error('[GameEngine] Round save error:', err.message);
    }

    // Send private word reveals immediately so Role Reveal shows the board/role
    game.players.forEach((p) => {
      const isChameleon = p.id === game.chameleonId;
      this.io.to(`user:${p.id}`).emit('word:reveal', {
        category: game.category,
        word: isChameleon || p.isSpectator ? null : game.secretWord,
        boardWords: game.boardWords,
        isChameleon,
      });
    });

    // 5s Role Reveal timer (or all online players click Ready)
    const endsAt = Date.now() + 5000;
    game.endsAt = endsAt;
    this.broadcastState(roomCode, game, { endsAt });

    game.timerTimeout = setTimeout(() => {
      this.startClueWriting(roomCode);
    }, 5000);
  }

  handlePlayerReady(roomCode, userId) {
    const game = ACTIVE_GAMES.get(roomCode);
    if (!game || game.phase !== 'assigning_roles') return;
    const p = game.players.find((pl) => pl.id === userId);
    if (!p || p.isSpectator || p.hasLeftRound) return;

    if (!game.readyIds.includes(userId)) {
      game.readyIds.push(userId);
    }
    const onlineActive = game.players.filter((pl) => pl.isOnline !== false && !pl.isSpectator && !pl.hasLeftRound);
    if (onlineActive.length > 0 && onlineActive.every((pl) => game.readyIds.includes(pl.id))) {
      clearTimeout(game.timerTimeout);
      this.startClueWriting(roomCode);
    } else {
      this.broadcastState(roomCode, game);
    }
  }

  startClueWriting(roomCode) {
    const game = ACTIVE_GAMES.get(roomCode);
    if (!game) return;
    if (game.timerTimeout) clearTimeout(game.timerTimeout);

    game.phase = 'clue_writing';
    game.clues = [];
    game.submittedClueIds = [];
    game.agentClueFeed = [];
    chatService.addSystemMessage(roomCode, 'Clue phase started — submit simultaneously!');
    const duration = (game.settings.timerSeconds || 45) * 1000;
    const endsAt = Date.now() + duration;
    game.endsAt = endsAt;

    this.broadcastState(roomCode, game, { endsAt });

    game.timerTimeout = setTimeout(() => {
      this.endClueWriting(roomCode);
    }, duration);
  }

  handleClueSubmit(roomCode, userId, rawText) {
    const game = ACTIVE_GAMES.get(roomCode);
    if (!game || game.phase !== 'clue_writing') return;
    const player = game.players.find((p) => p.id === userId);
    if (!player || player.isSpectator || player.hasLeftRound) return;
    if (game.clues.find((c) => c.userId === userId)) return;

    const text = sanitizeClue(rawText);
    if (!text) return;

    const entry = {
      userId,
      username: player.username,
      text,
      submittedAt: new Date(),
      reactions: [],
    };
    game.clues.push(entry);
    if (!Array.isArray(game.submittedClueIds)) game.submittedClueIds = [];
    if (!Array.isArray(game.agentClueFeed)) game.agentClueFeed = [];
    if (!game.submittedClueIds.includes(userId)) {
      game.submittedClueIds.push(userId);
    }

    // Notify everyone only THAT this user submitted (never leak clue text publicly!)
    this.io.to(`room:${roomCode}`).emit('clue:submitted', { userId });

    // 1 random Agent hint peek — always enabled, strictly sent to Chameleon before they submit
    if (
      userId !== game.chameleonId &&
      userId === game.peekProviderId &&
      !game.peekSent &&
      !game.clues.some((c) => c.userId === game.chameleonId)
    ) {
      game.peekSent = true;
      this.io.to(`user:${game.chameleonId}`).emit('clue:peek', {
        fromUserId: userId,
        text,
      });
    }

    // Live clue feed — sent strictly to Agents (never Chameleon)
    const feedEntry = { userId, username: player.username, text };
    game.agentClueFeed.push(feedEntry);
    game.players.forEach((p) => {
      if (p.id !== game.chameleonId) {
        this.io.to(`user:${p.id}`).emit('clue:feed', feedEntry);
      }
    });

    // Update submitted indicators (clues stays [] in public broadcastState during clue_writing)
    this.broadcastState(roomCode, game);

    const expectedClues = game.players.filter((p) => p.isOnline !== false && !p.isSpectator && !p.hasLeftRound).length;
    if (expectedClues > 0 && game.clues.length >= expectedClues) {
      clearTimeout(game.timerTimeout);
      this.endClueWriting(roomCode);
    }
  }

  handleClueReaction(roomCode, userId, clueUserId, reactionType) {
    const game = ACTIVE_GAMES.get(roomCode);
    if (!game || !['clue_writing', 'discussion', 'voting'].includes(game.phase)) return;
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

  async endClueWriting(roomCode) {
    const game = ACTIVE_GAMES.get(roomCode);
    if (!game) return;

    game.players
      .filter((p) => !p.isSpectator && !p.hasLeftRound)
      .forEach((p) => {
        if (!game.clues.find((c) => c.userId === p.id)) {
          game.clues.push({
            userId: p.id,
            username: p.username,
            text: 'Timed out',
            submittedAt: new Date(),
            reactions: [],
            skipped: true,
          });
        }
      });

    if (game.currentRoundDbId) {
      await Round.findByIdAndUpdate(game.currentRoundDbId, { clues: game.clues }).catch(() => {});
    }

    this.startDiscussion(roomCode);
  }

  startDiscussion(roomCode) {
    const game = ACTIVE_GAMES.get(roomCode);
    if (!game) return;
    if (game.timerTimeout) clearTimeout(game.timerTimeout);

    game.phase = 'discussion';
    game.discussionReadyIds = [];
    chatService.addSystemMessage(roomCode, 'Discussion started — mark Ready to Vote when done.');
    const duration = (game.settings.discussionSeconds || 90) * 1000;
    const endsAt = Date.now() + duration;
    game.endsAt = endsAt;

    this.broadcastState(roomCode, game, { endsAt });

    game.timerTimeout = setTimeout(() => {
      this.startVoting(roomCode);
    }, duration);
  }

  handleDiscussionReady(roomCode, userId) {
    const game = ACTIVE_GAMES.get(roomCode);
    if (!game || game.phase !== 'discussion') return;
    const p = game.players.find((pl) => pl.id === userId);
    if (!p || p.isSpectator || p.hasLeftRound) return;

    if (!game.discussionReadyIds.includes(userId)) {
      game.discussionReadyIds.push(userId);
    }

    const onlineActive = game.players.filter((pl) => pl.isOnline !== false && !pl.isSpectator && !pl.hasLeftRound);
    if (onlineActive.length > 0 && onlineActive.every((pl) => game.discussionReadyIds.includes(pl.id))) {
      clearTimeout(game.timerTimeout);
      this.startVoting(roomCode);
    } else {
      this.broadcastState(roomCode, game);
    }
  }

  callVote() {
    // Intentionally disabled per canonical free4talk rules: no Call Vote Early.
  }

  startVoting(roomCode) {
    const game = ACTIVE_GAMES.get(roomCode);
    if (!game) return;
    if (game.timerTimeout) clearTimeout(game.timerTimeout);

    game.phase = 'voting';
    game.votes = [];
    chatService.addSystemMessage(roomCode, 'Voting started — spot the Chameleon!');
    const duration = (game.settings.votingSeconds || 30) * 1000;
    const endsAt = Date.now() + duration;
    game.endsAt = endsAt;

    this.broadcastState(roomCode, game, { endsAt });

    game.timerTimeout = setTimeout(() => {
      this.endVoting(roomCode);
    }, duration);
  }

  handleVote(roomCode, voterId, votedForId) {
    const game = ACTIVE_GAMES.get(roomCode);
    if (!game || game.phase !== 'voting') return;
    const voter = game.players.find((p) => p.id === voterId);
    if (!voter || voter.isSpectator || voter.hasLeftRound) return;
    // Classic Chameleon has no 'skip' vote
    if (votedForId === 'skip') return;
    const target = game.players.find((p) => p.id === votedForId && !p.isSpectator && !p.hasLeftRound);
    if (!target) return;

    const existingVote = game.votes.find((v) => v.voterId === voterId);
    if (existingVote) {
      existingVote.votedForId = votedForId;
    } else {
      game.votes.push({ voterId, votedForId });
    }

    if (this.io) {
      this.io.to(`room:${roomCode}`).emit('vote:submitted', { userId: voterId, votes: game.votes });
      this.broadcastState(roomCode, game, { votes: game.votes });
    }

    const onlinePlayers = game.players.filter((p) => p.isOnline !== false && !p.isSpectator && !p.hasLeftRound);
    if (onlinePlayers.length > 0 && game.votes.length >= onlinePlayers.length) {
      clearTimeout(game.timerTimeout);
      this.endVoting(roomCode);
    }
  }

  async endVoting(roomCode) {
    const game = ACTIVE_GAMES.get(roomCode);
    if (!game) return;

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

    if (isTie || !eliminatedId) {
      await chatService.addSystemMessage(roomCode, 'The vote was a tie! The Chameleon escapes.');
      this.endRound(roomCode, null, false, false, true);
      return;
    }

    const isChameleonEliminated = eliminatedId === game.chameleonId;
    const eliminatedUser = game.players.find((p) => p.id === eliminatedId);
    const eliminatedUsername = eliminatedUser ? eliminatedUser.username : 'Someone';

    if (isChameleonEliminated) {
      await chatService.addSystemMessage(roomCode, `${eliminatedUsername} was caught as the Chameleon! 30s to guess the secret word.`);
      game.phase = 'chameleon_guess';
      const endsAt = Date.now() + 30000;
      game.endsAt = endsAt;
      this.broadcastState(roomCode, game, { eliminatedId, isChameleonEliminated: true, endsAt });

      game.timerTimeout = setTimeout(() => {
        game.chameleonGuess = '(timed out)';
        this.endRound(roomCode, eliminatedId, false);
      }, 30000);
    } else {
      await chatService.addSystemMessage(roomCode, `${eliminatedUsername} was an innocent Agent! The Chameleon escapes.`);
      this.endRound(roomCode, eliminatedId, false, false, false);
    }
  }

  handleChameleonGuess(roomCode, userId, guess) {
    const game = ACTIVE_GAMES.get(roomCode);
    if (!game || game.phase !== 'chameleon_guess') return;
    if (userId !== game.chameleonId) return;

    const cleanGuess = String(guess || '').replace(/[\r\n\t]+/g, ' ').trim().slice(0, 40);
    if (!cleanGuess) return;

    clearTimeout(game.timerTimeout);
    const correct = normalizeText(cleanGuess) === normalizeText(game.secretWord);
    game.chameleonGuess = cleanGuess;

    chatService.addSystemMessage(roomCode, `The Chameleon guessed "${cleanGuess}" — ${correct ? 'CORRECT!' : 'WRONG!'}`);
    this.endRound(roomCode, game.chameleonId, correct);
  }

  async endRound(roomCode, eliminatedId, chameleonGuessedCorrectly, chameleonLeftGame = false, wasTie = false) {
    const game = ACTIVE_GAMES.get(roomCode);
    if (!game) return;
    if (game.timerTimeout) clearTimeout(game.timerTimeout);
    game.endsAt = null;

    const isChameleonEliminated = Boolean(eliminatedId && eliminatedId === game.chameleonId);
    const deltas = {};
    game.players.forEach((p) => { deltas[p.id] = 0; });

    // Canonical free4talk Classic scoring:
    //  - Chameleon caught & guesses wrong / times out => +50 to EVERY Agent
    //  - Chameleon caught & guesses right             => +100 to Chameleon (Agents get 0)
    //  - Innocent voted out OR tie                    => +100 to Chameleon
    if (isChameleonEliminated) {
      if (chameleonGuessedCorrectly) {
        game.players.forEach((p) => {
          if (String(p.id) === String(game.chameleonId)) {
            p.score += 100;
            deltas[p.id] = 100;
          }
        });
        game.outcome = 'chameleon_caught_but_guessed';
        game.winner = 'impostors';
      } else {
        game.players.forEach((p) => {
          if (String(p.id) === String(game.chameleonId)) return;
          if (p.isSpectator || p.hasLeftRound) return;
          p.score += 50;
          deltas[p.id] = 50;
        });
        game.outcome = 'chameleon_caught';
        game.winner = 'agents';
      }
    } else {
      game.players.forEach((p) => {
        if (String(p.id) === String(game.chameleonId)) {
          p.score += 100;
          deltas[p.id] = 100;
        }
      });
      game.outcome = wasTie ? 'tie_chameleon_escaped' : 'chameleon_escaped';
      game.winner = 'impostors';
    }

    game.chameleonGuessCorrect = Boolean(chameleonGuessedCorrectly);
    game.scoreDeltas = deltas;
    game.history.push({
      round: game.currentRoundNumber,
      category: game.category,
      secretWord: game.secretWord,
      impostorIds: [game.chameleonId],
      chameleonGuess: game.chameleonGuess,
      outcome: game.outcome,
      winner: game.winner,
    });

    if (game.currentRoundDbId) {
      await Round.findByIdAndUpdate(game.currentRoundDbId, {
        votes: game.votes,
        eliminatedUserId: eliminatedId,
        eliminatedWasChameleon: isChameleonEliminated,
        outcome: game.outcome,
        endedAt: new Date(),
      }).catch(() => {});
    }

    const totalRounds = game.settings.roundCount || 3;
    if (game.currentRoundNumber >= totalRounds) {
      await this.endGame(roomCode, { eliminatedId, isChameleonEliminated, chameleonGuessedCorrectly });
    } else {
      game.phase = 'reveal';
      this.broadcastState(roomCode, game, { eliminatedId, isChameleonEliminated, chameleonGuessedCorrectly });
    }
  }

  nextRound(roomCode) {
    const game = ACTIVE_GAMES.get(roomCode);
    if (!game || game.phase !== 'reveal') return;

    if (game.currentRoundNumber >= (game.settings.roundCount || 3)) {
      this.endGame(roomCode);
    } else {
      game.currentRoundNumber++;
      this.startRound(roomCode);
    }
  }

  async endGame(roomCode, extraPayload = {}) {
    const game = ACTIVE_GAMES.get(roomCode);
    if (!game) return;
    if (game.timerTimeout) clearTimeout(game.timerTimeout);
    game.endsAt = null;

    const room = await Room.findById(game.roomId);
    if (room) {
      room.players.forEach((p) => { p.isSpectator = false; });
      room.status = 'finished';
      await room.save();
    }

    game.phase = 'game_over';
    this.broadcastState(roomCode, game, extraPayload);
    await this.saveLeaderboardScores(game);
  }

  async saveLeaderboardScores(game) {
    const User = require('../models/User');
    const roundCount = game.settings.roundCount;
    const roundKey = { 3: 'rounds3', 5: 'rounds5', 10: 'rounds10', 15: 'rounds15' }[roundCount] || null;
    const maxScore = Math.max(0, ...game.players.map((p) => p.score || 0));

    for (const player of game.players) {
      try {
        const user = await User.findById(player.id);
        if (!user || user.isGuest) continue;
        const playerScore = player.score || 0;
        const won = maxScore > 0 && playerScore === maxScore;
        const isChameleon = player.id === game.chameleonId;

        if (!user.leaderboard) user.leaderboard = {};
        user.leaderboard.totalScore = (user.leaderboard.totalScore || 0) + playerScore;

        const bucketKey = isChameleon ? 'asChameleon' : 'asAgent';
        if (!user.leaderboard[bucketKey]) user.leaderboard[bucketKey] = { score: 0, wins: 0, gamesPlayed: 0 };
        user.leaderboard[bucketKey].score += playerScore;
        user.leaderboard[bucketKey].gamesPlayed += 1;
        if (won) user.leaderboard[bucketKey].wins += 1;

        if (roundKey) {
          if (!user.leaderboard[roundKey]) user.leaderboard[roundKey] = { score: 0, wins: 0, gamesPlayed: 0 };
          user.leaderboard[roundKey].score += playerScore;
          user.leaderboard[roundKey].gamesPlayed += 1;
          if (won) user.leaderboard[roundKey].wins += 1;
        }

        user.markModified('leaderboard');
        await user.save();
      } catch (err) {
        console.error(`[Leaderboard] Failed to save score for player ${player.id}:`, err.message);
      }
    }
  }

  _sanitize(game) {
    const revealAll = ['reveal', 'game_over'].includes(game.phase);
    const hideClues = game.phase === 'clue_writing';
    return {
      phase: game.phase,
      currentRoundNumber: game.currentRoundNumber,
      totalRounds: game.settings.roundCount || 3,
      category: game.category,
      boardWords: game.boardWords,
      clues: hideClues ? [] : game.clues,
      submittedClueIds: game.submittedClueIds,
      votes: game.votes,
      readyIds: game.readyIds,
      discussionReadyIds: game.discussionReadyIds,
      players: game.players,
      settings: game.settings,
      chameleonId: ['chameleon_guess', 'reveal', 'game_over'].includes(game.phase) ? game.chameleonId : null,
      secretWord: revealAll ? game.secretWord : null,
      chameleonGuess: game.chameleonGuess,
      chameleonGuessCorrect: game.chameleonGuessCorrect,
      scoreDeltas: game.scoreDeltas,
      outcome: game.outcome,
      winner: game.winner,
      history: game.history,
      endsAt: game.endsAt,
    };
  }

  broadcastState(roomCode, game, extraPayload = {}) {
    const sanitizedGame = { ...this._sanitize(game), ...extraPayload };
    this.io.to(`room:${roomCode}`).emit('game:state', sanitizedGame);
  }

  syncPlayerProfiles(roomCode, populatedRoom) {
    const game = ACTIVE_GAMES.get(roomCode);
    if (!game) return;

    let changed = false;
    populatedRoom.players.forEach((rp) => {
      const p = game.players.find((gp) => gp.id === rp.userId._id.toString());
      if (p) {
        if (p.username !== rp.userId.username) { p.username = rp.userId.username; changed = true; }
        if (p.avatarUrl !== rp.userId.avatarUrl) { p.avatarUrl = rp.userId.avatarUrl; changed = true; }
        if (p.isOnline !== rp.isConnected && rp.isConnected !== undefined) { p.isOnline = rp.isConnected; changed = true; }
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

    if (changed) {
      this.broadcastState(roomCode, game);
    }
  }

  sendStateToUser(roomCode, socketId, userId) {
    const game = ACTIVE_GAMES.get(roomCode);
    if (!game) return;

    this.io.to(socketId).emit('game:state', this._sanitize(game));

    const player = game.players.find((p) => p.id === userId);
    if (player) {
      if (player.isOnline !== true) {
        player.isOnline = true;
        this.broadcastState(roomCode, game);
      }

      const isChameleon = game.chameleonId === userId;
      this.io.to(socketId).emit('word:reveal', {
        category: game.category,
        word: isChameleon || player.isSpectator ? null : game.secretWord,
        boardWords: game.boardWords,
        isChameleon,
      });

      if (game.phase === 'clue_writing' && !isChameleon && game.agentClueFeed.length > 0) {
        game.agentClueFeed.forEach((entry) => {
          this.io.to(socketId).emit('clue:feed', entry);
        });
      }
    }
  }

  handleDisconnect(roomCode, userId) {
    const game = ACTIVE_GAMES.get(roomCode);
    if (!game) return;

    const player = game.players.find((p) => p.id === userId);
    if (player) {
      player.isOnline = false;
      this.broadcastState(roomCode, game);
      this.checkPhaseCompletion(roomCode);
    }
  }

  checkPhaseCompletion(roomCode) {
    const game = ACTIVE_GAMES.get(roomCode);
    if (!game) return;

    const pendingOffline = game.players.filter((p) => !p.isOnline && !p.hasLeftRound && !p.isSpectator);
    if (pendingOffline.length > 0) return;

    const activePlayers = game.players.filter((p) => !p.hasLeftRound && !p.isSpectator);
    if (game.phase === 'clue_writing') {
      if (activePlayers.length > 0 && game.clues.length >= activePlayers.length) {
        clearTimeout(game.timerTimeout);
        this.endClueWriting(roomCode);
      }
    } else if (game.phase === 'voting') {
      if (activePlayers.length > 0 && game.votes.length >= activePlayers.length) {
        clearTimeout(game.timerTimeout);
        this.endVoting(roomCode);
      }
    } else if (game.phase === 'discussion') {
      if (activePlayers.length > 0 && activePlayers.every((p) => game.discussionReadyIds.includes(p.id))) {
        clearTimeout(game.timerTimeout);
        this.startVoting(roomCode);
      }
    }
  }

  playWithoutOffline(roomCode) {
    const game = ACTIVE_GAMES.get(roomCode);
    if (!game) return;

    const pendingOffline = game.players.filter((p) => !p.isOnline && !p.hasLeftRound && !p.isSpectator);
    let chameleonLeft = false;

    for (const p of pendingOffline) {
      p.hasLeftRound = true;
      if (p.id === game.chameleonId) {
        chameleonLeft = true;
        chatService.addSystemMessage(roomCode, `The Chameleon (${p.username}) left the game!`);
      } else {
        chatService.addSystemMessage(roomCode, `${p.username} left the game.`);
      }
    }

    if (chameleonLeft) {
      this.endRound(roomCode, game.chameleonId, false, true);
    } else {
      this.broadcastState(roomCode, game);
      this.checkPhaseCompletion(roomCode);
    }
  }
}

let instance = null;
module.exports = {
  init: (io) => {
    if (!instance) instance = new GameEngine(io);
    return instance;
  },
  getInstance: () => instance,
  ACTIVE_GAMES,
  GameEngine,
};
