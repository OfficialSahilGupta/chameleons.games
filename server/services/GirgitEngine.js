/**
 * GirgitEngine.js — Game engine for "Modern Girgit" mode
 *
 * Rules:
 *   - Agents (majority) all get the same secret word
 *   - Girgits (1-2) get a different word from the same board (their "decoy")
 *   - Girgits know each other's identity
 *   - Clues are given SEQUENTIALLY (one player at a time, ordered randomly each round)
 *   - Discussion → Voting → Reveal
 *   - If a Girgit is eliminated → Agents win (+50 each correct voter)
 *   - If an Agent is eliminated → Girgits win (+100 each Girgit)
 *   - No chameleon-guess phase
 *
 * Socket events emitted:
 *   girgit:state        — sanitized game state (room broadcast)
 *   girgit:word_reveal  — private per-player role/word reveal
 *   girgit:clue_turn    — whose turn it is to give a clue (room broadcast)
 *   girgit:clue_submitted — a player submitted their clue (room broadcast)
 *   girgit:vote_submitted — a player voted (room broadcast)
 */

const Room = require('../models/Room');
const Round = require('../models/Round');
const wordBankService = require('./WordBankService');
const chatService = require('./ChatService');

const GIRGIT_GAMES = new Map(); // roomCode -> GirgitState

// How many Girgits to assign based on active player count
function getGirgitCount(playerCount) {
  if (playerCount >= 9) return 2;
  return 1;
}

class GirgitEngine {
  constructor(io) {
    this.io = io;
  }

  // ── PUBLIC API ────────────────────────────────────────────────────────

  async initializeGame(roomCode) {
    const room = await Room.findOne({ code: roomCode }).populate('players.userId');
    if (!room) throw new Error('Room not found');
    if (GIRGIT_GAMES.has(roomCode)) return;

    const activePlayers = room.players
      .filter(p => !p.isSpectator)
      .map(p => ({
        id: p.userId._id.toString(),
        username: p.userId.username,
        avatarUrl: p.userId.avatarUrl,
        score: 0,
        isOnline: p.isConnected !== false,
        isSpectator: false,
      }));

    const spectators = room.players
      .filter(p => p.isSpectator)
      .map(p => ({
        id: p.userId._id.toString(),
        username: p.userId.username,
        avatarUrl: p.userId.avatarUrl,
        score: 0,
        isOnline: p.isConnected !== false,
        isSpectator: true,
      }));

    const gameState = {
      code: roomCode,
      roomId: room._id,
      players: [...activePlayers, ...spectators],
      settings: room.settings,
      currentRoundNumber: 1,
      // Role arrays
      girgitIds: [],
      agentIds: [],
      // Per-round data
      secretWord: null,       // agents' word
      girgitWord: null,       // girgits' decoy word
      boardWords: [],
      category: null,
      // Sequential clue phase
      clueOrder: [],          // [userId, ...] — randomised each round
      currentClueIndex: 0,    // pointer into clueOrder
      clues: [],              // [{ userId, text, submittedAt }]
      votes: [],
      timerTimeout: null,
      phase: 'assigning_roles',
      currentRoundDbId: null,
    };

    GIRGIT_GAMES.set(roomCode, gameState);
    await chatService.addSystemMessage(roomCode, `🦎 Modern Girgit — Round ${gameState.currentRoundNumber} begins!`);
    await this.startRound(roomCode);
  }

  resetGame(roomCode) {
    const game = GIRGIT_GAMES.get(roomCode);
    if (game?.timerTimeout) clearTimeout(game.timerTimeout);
    GIRGIT_GAMES.delete(roomCode);
    if (this.io) this.io.to(`room:${roomCode}`).emit('girgit:state', null);
  }

  isGameActive(roomCode) {
    return GIRGIT_GAMES.has(roomCode);
  }

  // ── ROUND LIFECYCLE ───────────────────────────────────────────────────

  async startRound(roomCode) {
    const game = GIRGIT_GAMES.get(roomCode);
    if (!game) return;

    game.phase = 'assigning_roles';
    game.clues = [];
    game.votes = [];
    game.clueOrder = [];
    game.currentClueIndex = 0;
    this.broadcastState(roomCode, game);

    // 1. Pick category & words
    const enabledCategories = game.settings.enabledCategories;
    if (!enabledCategories.length) throw new Error('No categories enabled');
    game.category = enabledCategories[Math.floor(Math.random() * enabledCategories.length)];

    const { boardWords, secretWord } = await wordBankService.getRoundBoard(game.category, 9);
    game.secretWord = secretWord;
    game.boardWords = boardWords;

    // Pick girgit decoy — a different word from same board
    const otherWords = boardWords.filter(w => w !== secretWord);
    game.girgitWord = otherWords[Math.floor(Math.random() * otherWords.length)];

    // 2. Assign roles — avoid repeating Girgits if possible
    const eligible = game.players.filter(p => !p.isSpectator);
    const girgitCount = getGirgitCount(eligible.length);

    // Shuffle
    const shuffled = [...eligible].sort(() => 0.5 - Math.random());
    const girgits = shuffled.slice(0, girgitCount);
    const agents = shuffled.slice(girgitCount);

    game.girgitIds = girgits.map(p => p.id);
    game.agentIds = agents.map(p => p.id);

    // 3. Determine sequential clue order (all non-spectators)
    game.clueOrder = [...eligible].sort(() => 0.5 - Math.random()).map(p => p.id);

    // 4. Save round to DB
    const round = new Round({
      roomId: game.roomId,
      roundNumber: game.currentRoundNumber,
      category: game.category,
      secretWord: game.secretWord,
      chameleonUserId: game.girgitIds[0], // reuse field for first girgit
    });
    const savedRound = await round.save();
    game.currentRoundDbId = savedRound._id;

    // 5. Dramatic pause, then reveal roles
    setTimeout(() => {
      // Send private role reveals
      game.players.forEach(p => {
        const isGirgit = game.girgitIds.includes(p.id);
        this.io.to(`user:${p.id}`).emit('girgit:word_reveal', {
          category: game.category,
          boardWords: game.boardWords,
          isGirgit,
          word: isGirgit ? game.girgitWord : (p.isSpectator ? null : game.secretWord),
          girgitIds: isGirgit ? game.girgitIds : [],  // Girgits see ally IDs
        });
      });

      this.startCluePhase(roomCode);
    }, 3000);
  }

  startCluePhase(roomCode) {
    const game = GIRGIT_GAMES.get(roomCode);
    if (!game) return;

    game.phase = 'clue_writing';
    game.currentClueIndex = 0;
    chatService.addSystemMessage(roomCode, '🎤 Clue phase started — players give clues one by one!');
    this.broadcastState(roomCode, game);
    this._advanceClue(roomCode);
  }

  _advanceClue(roomCode) {
    const game = GIRGIT_GAMES.get(roomCode);
    if (!game || game.phase !== 'clue_writing') return;

    if (game.timerTimeout) clearTimeout(game.timerTimeout);

    // Skip offline players
    while (
      game.currentClueIndex < game.clueOrder.length &&
      game.players.find(p => p.id === game.clueOrder[game.currentClueIndex])?.isOnline === false
    ) {
      game.clues.push({
        userId: game.clueOrder[game.currentClueIndex],
        text: '*offline*',
        submittedAt: new Date(),
      });
      game.currentClueIndex++;
    }

    if (game.currentClueIndex >= game.clueOrder.length) {
      // All players have given clues
      this._endCluePhase(roomCode);
      return;
    }

    const currentUserId = game.clueOrder[game.currentClueIndex];
    const endsAt = Date.now() + game.settings.timerSeconds * 1000;

    // Broadcast whose turn it is
    this.io.to(`room:${roomCode}`).emit('girgit:clue_turn', { currentUserId });
    this.broadcastState(roomCode, game, { endsAt, currentClueTurnUserId: currentUserId });

    game.timerTimeout = setTimeout(() => {
      // Auto-fill if they didn't submit
      if (!game.clues.find(c => c.userId === currentUserId)) {
        game.clues.push({ userId: currentUserId, text: '*time ran out*', submittedAt: new Date() });
      }
      game.currentClueIndex++;
      this._advanceClue(roomCode);
    }, game.settings.timerSeconds * 1000);
  }

  handleClueSubmit(roomCode, userId, text) {
    const game = GIRGIT_GAMES.get(roomCode);
    if (!game || game.phase !== 'clue_writing') return;

    // Only the current turn player can submit
    const currentTurnId = game.clueOrder[game.currentClueIndex];
    if (userId !== currentTurnId) return;

    // Don't double-submit
    if (game.clues.find(c => c.userId === userId)) return;

    if (game.timerTimeout) clearTimeout(game.timerTimeout);

    game.clues.push({ userId, text, submittedAt: new Date() });
    this.io.to(`room:${roomCode}`).emit('girgit:clue_submitted', { userId, text });

    game.currentClueIndex++;
    this._advanceClue(roomCode);
  }

  _endCluePhase(roomCode) {
    const game = GIRGIT_GAMES.get(roomCode);
    if (!game) return;

    // Persist clues
    Round.findByIdAndUpdate(game.currentRoundDbId, { clues: game.clues }).catch(() => {});
    this.startDiscussion(roomCode);
  }

  startDiscussion(roomCode) {
    const game = GIRGIT_GAMES.get(roomCode);
    if (!game) return;

    game.phase = 'discussion';
    chatService.addSystemMessage(roomCode, '💬 Discussion phase — debate and find the Girgit!');
    const duration = (game.settings.discussionSeconds || 180) * 1000;
    const endsAt = Date.now() + duration;

    this.broadcastState(roomCode, game, { endsAt });

    game.timerTimeout = setTimeout(() => this.startVoting(roomCode), duration);
  }

  callVote(roomCode) {
    const game = GIRGIT_GAMES.get(roomCode);
    if (!game || game.phase !== 'discussion') return;
    if (game.timerTimeout) clearTimeout(game.timerTimeout);
    chatService.addSystemMessage(roomCode, '🗳️ Early vote called!');
    this.startVoting(roomCode);
  }

  startVoting(roomCode) {
    const game = GIRGIT_GAMES.get(roomCode);
    if (!game) return;

    game.phase = 'voting';
    game.votes = [];
    chatService.addSystemMessage(roomCode, '🗳️ Voting phase — who is the Girgit?');
    const duration = (game.settings.votingSeconds || 30) * 1000;
    const endsAt = Date.now() + duration;

    this.broadcastState(roomCode, game, { endsAt });

    game.timerTimeout = setTimeout(() => this.endVoting(roomCode), duration);
  }

  handleVote(roomCode, voterId, votedForId) {
    const game = GIRGIT_GAMES.get(roomCode);
    if (!game || game.phase !== 'voting') return;

    const existing = game.votes.find(v => v.voterId === voterId);
    if (existing) {
      existing.votedForId = votedForId;
    } else {
      game.votes.push({ voterId, votedForId });
    }

    this.io.to(`room:${roomCode}`).emit('girgit:vote_submitted', { userId: voterId, votes: game.votes });
    this.broadcastState(roomCode, game, { votes: game.votes });

    const online = game.players.filter(p => p.isOnline !== false && !p.isSpectator);
    if (online.length > 0 && game.votes.length >= online.length) {
      if (game.timerTimeout) clearTimeout(game.timerTimeout);
      this.endVoting(roomCode);
    }
  }

  async endVoting(roomCode) {
    const game = GIRGIT_GAMES.get(roomCode);
    if (!game) return;

    // Tally votes
    const voteCounts = {};
    game.votes.forEach(v => {
      voteCounts[v.votedForId] = (voteCounts[v.votedForId] || 0) + 1;
    });

    let maxVotes = 0;
    let eliminatedId = null;
    let isTie = false;

    Object.keys(voteCounts).forEach(id => {
      if (voteCounts[id] > maxVotes) {
        maxVotes = voteCounts[id];
        eliminatedId = id;
        isTie = false;
      } else if (voteCounts[id] === maxVotes) {
        isTie = true;
      }
    });

    if (isTie || !eliminatedId) {
      chatService.addSystemMessage(roomCode, `🤝 The vote was a tie! The Girgit escapes this round!`);
      this.endRound(roomCode, null);
      return;
    }

    const isGirgitEliminated = game.girgitIds.includes(eliminatedId);
    const eliminatedPlayer = game.players.find(p => p.id === eliminatedId);
    const eliminatedUsername = eliminatedPlayer?.username || 'Someone';

    await chatService.addSystemMessage(
      roomCode,
      `${eliminatedUsername} was eliminated! They were ${isGirgitEliminated ? 'a 🦎 Girgit' : 'an innocent 🕵️ Agent'}.`
    );

    this.endRound(roomCode, eliminatedId, isGirgitEliminated);
  }

  async endRound(roomCode, eliminatedId, isGirgitEliminated = null) {
    const game = GIRGIT_GAMES.get(roomCode);
    if (!game) return;

    // Scoring
    if (isGirgitEliminated) {
      // Agents win — correct voters get +50
      game.players.forEach(p => {
        if (game.girgitIds.includes(p.id)) return; // Girgits don't score on their own elimination
        const vote = game.votes.find(v => v.voterId === p.id);
        if (vote && game.girgitIds.includes(vote.votedForId)) {
          p.score += 50;
        }
      });
    } else if (eliminatedId !== null) {
      // Girgit wins — all Girgits get +100
      game.players.forEach(p => {
        if (game.girgitIds.includes(p.id)) p.score += 100;
      });
    }
    // Tie: no scoring

    game.phase = 'reveal';

    // Persist
    await Round.findByIdAndUpdate(game.currentRoundDbId, {
      votes: game.votes,
      eliminatedUserId: eliminatedId,
      eliminatedWasChameleon: isGirgitEliminated ?? false,
      outcome: isGirgitEliminated
        ? 'chameleon_caught'
        : eliminatedId
        ? 'chameleon_escaped'
        : 'tie',
      endedAt: new Date(),
    }).catch(() => {});

    this.broadcastState(roomCode, game, { eliminatedId, isGirgitEliminated });
    // Host manually calls nextRound
  }

  nextRound(roomCode) {
    const game = GIRGIT_GAMES.get(roomCode);
    if (!game || game.phase !== 'reveal') return;

    if (game.currentRoundNumber >= game.settings.roundCount) {
      this.endGame(roomCode);
    } else {
      game.currentRoundNumber++;
      this.startRound(roomCode);
    }
  }

  async endGame(roomCode) {
    const game = GIRGIT_GAMES.get(roomCode);
    if (!game) return;

    const room = await Room.findById(game.roomId);
    if (room) {
      room.players.forEach(p => { p.isSpectator = false; });
      room.status = 'finished';
      await room.save();
    }

    game.phase = 'game_over';
    this.broadcastState(roomCode, game);
    await this._saveLeaderboardScores(game);
  }

  // ── DISCONNECT / RECONNECT ─────────────────────────────────────────────

  handleDisconnect(roomCode, userId) {
    const game = GIRGIT_GAMES.get(roomCode);
    if (!game) return;
    const player = game.players.find(p => p.id === userId);
    if (player) {
      player.isOnline = false;
      this.broadcastState(roomCode, game);
    }
  }

  syncPlayerProfiles(roomCode, populatedRoom) {
    const game = GIRGIT_GAMES.get(roomCode);
    if (!game) return;
    let changed = false;
    populatedRoom.players.forEach(rp => {
      const p = game.players.find(gp => gp.id === rp.userId._id.toString());
      if (p) {
        if (p.username !== rp.userId.username) { p.username = rp.userId.username; changed = true; }
        if (p.avatarUrl !== rp.userId.avatarUrl) { p.avatarUrl = rp.userId.avatarUrl; changed = true; }
        if (rp.isConnected !== undefined && p.isOnline !== rp.isConnected) { p.isOnline = rp.isConnected; changed = true; }
      }
    });
    if (changed) this.broadcastState(roomCode, game);
  }

  sendStateToUser(roomCode, socketId, userId) {
    const game = GIRGIT_GAMES.get(roomCode);
    if (!game) return;

    const sanitized = this._sanitize(game);
    this.io.to(socketId).emit('girgit:state', sanitized);

    const player = game.players.find(p => p.id === userId);
    if (player) {
      if (!player.isOnline) {
        player.isOnline = true;
        this.broadcastState(roomCode, game);
      }
      const isGirgit = game.girgitIds.includes(userId);
      this.io.to(socketId).emit('girgit:word_reveal', {
        category: game.category,
        boardWords: game.boardWords,
        isGirgit,
        word: isGirgit ? game.girgitWord : (player.isSpectator ? null : game.secretWord),
        girgitIds: isGirgit ? game.girgitIds : [],
      });
    }
  }

  // ── BROADCAST ─────────────────────────────────────────────────────────

  broadcastState(roomCode, game, extra = {}) {
    const sanitized = { ...this._sanitize(game), ...extra };
    this.io.to(`room:${roomCode}`).emit('girgit:state', sanitized);
  }

  _sanitize(game) {
    const reveal = ['reveal', 'game_over'].includes(game.phase);
    return {
      phase: game.phase,
      currentRoundNumber: game.currentRoundNumber,
      category: game.category,
      boardWords: game.boardWords,
      clues: game.clues,
      votes: game.votes,
      players: game.players,
      settings: game.settings,
      clueOrder: game.clueOrder,
      currentClueIndex: game.currentClueIndex,
      currentClueTurnUserId: game.clueOrder?.[game.currentClueIndex] ?? null,
      // Only reveal secret info at reveal/game_over
      girgitIds: reveal ? game.girgitIds : [],
      secretWord: reveal ? game.secretWord : null,
      girgitWord: reveal ? game.girgitWord : null,
    };
  }

  // ── LEADERBOARD ────────────────────────────────────────────────────────

  async _saveLeaderboardScores(game) {
    const User = require('../models/User');
    for (const player of game.players) {
      try {
        const user = await User.findById(player.id);
        if (!user || user.isGuest) continue;
        const isGirgit = game.girgitIds.includes(player.id);
        const playerScore = player.score || 0;
        const won = playerScore > 0;

        if (!user.leaderboard) user.leaderboard = {};
        user.leaderboard.totalScore = (user.leaderboard.totalScore || 0) + playerScore;

        // Reuse 'asChameleon' for Girgit, 'asAgent' for Agent
        if (isGirgit) {
          if (!user.leaderboard.asChameleon) user.leaderboard.asChameleon = { score: 0, wins: 0, gamesPlayed: 0 };
          user.leaderboard.asChameleon.score += playerScore;
          user.leaderboard.asChameleon.gamesPlayed += 1;
          if (won) user.leaderboard.asChameleon.wins += 1;
        } else {
          if (!user.leaderboard.asAgent) user.leaderboard.asAgent = { score: 0, wins: 0, gamesPlayed: 0 };
          user.leaderboard.asAgent.score += playerScore;
          user.leaderboard.asAgent.gamesPlayed += 1;
          if (won) user.leaderboard.asAgent.wins += 1;
        }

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
