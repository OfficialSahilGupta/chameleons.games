const chatService = require("./ChatService");
const Room = require('../models/Room');
const Round = require('../models/Round');
const wordBankService = require('./WordBankService');
const wordPairEngine = require('./WordPairEngine');

const GIRGIT_GAMES = new Map(); // roomCode -> GirgitState

class GirgitEngine {
  constructor(io) {
    this.io = io;
  }

  async initializeGame(roomCode) {
    const room = await Room.findOne({ code: roomCode }).populate('players.userId');
    if (!room) throw new Error('Room not found');
    if (GIRGIT_GAMES.has(roomCode)) return;

    const players = room.players.map(p => ({
      id: p.userId._id.toString(),
      username: p.userId.username,
      avatarUrl: p.userId.avatarUrl,
      isSpectator: p.isSpectator,
      isOnline: p.isConnected !== false,
      score: 0,
    }));

    const gameState = {
      roomId: room._id.toString(),
      currentRoundNumber: 1,
      settings: room.settings,
      players,
      category: null,
      secretWord: null,
      girgitWord: null,
      assignedGirgitWords: [],
      boardWords: [],
      girgitIds: [],
      agentIds: [],
      usedWords: [],
      
      pastRounds: [],
      readyPlayers: new Set(),
      lastEliminatedId: null,
      winner: null,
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
    await chatService.addSystemMessage(roomCode, `🦎 Modern Girgit — The game begins!`);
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

  async startRound(roomCode) {
    const game = GIRGIT_GAMES.get(roomCode);
    if (!game) return;

    // Save history of the PREVIOUS round if clues exist
    if (game.clues && game.clues.length > 0) {
      game.pastRounds.push({
        roundNumber: game.currentRoundNumber - 1,
        category: game.category,
        secretWord: game.secretWord,
        girgitWord: game.girgitWord,
        girgitIds: game.girgitIds,
        eliminatedId: game.lastEliminatedId || null,
        clues: [...game.clues],
      });
    }

    game.clues = [];
    game.votes = [];
    game.clueOrder = [];
    game.currentClueIndex = 0;
    
    if (game.currentRoundNumber === 1) {
      game.phase = 'ROLE_REVEAL';
      game.readyPlayers = new Set();
      
      const enabledCategories = game.settings.enabledCategories;
      if (!enabledCategories || !enabledCategories.length) throw new Error('No categories enabled');
      game.category = enabledCategories[Math.floor(Math.random() * enabledCategories.length)];

      const { boardWords, secretWord } = await wordBankService.getRoundBoard(game.category, 9);
      game.secretWord = secretWord;
      game.boardWords = boardWords;

      const eligibleForRoles = game.players.filter(p => !p.isSpectator);
      const maxGirgitsLimit = Math.max(1, Math.floor((eligibleForRoles.length - 1) / 2));
      const girgitCountLimit = Math.min(game.settings.girgitCount || 1, maxGirgitsLimit);
      const difficulty = game.settings.wordCloseness || 'medium';
      const sameWord = game.settings.girgitWordAssignment !== 'different';
      
      const assignedGirgitWords = wordPairEngine.getGirgitWords(
        game.category,
        secretWord,
        boardWords,
        difficulty,
        girgitCountLimit,
        sameWord,
        game.usedWords
      );

      game.usedWords.push(secretWord);
      assignedGirgitWords.forEach(w => game.usedWords.push(w));

      game.girgitWord = assignedGirgitWords[0];
      game.assignedGirgitWords = assignedGirgitWords;

      const shuffled = [...eligibleForRoles].sort(() => 0.5 - Math.random());
      const girgits = shuffled.slice(0, girgitCountLimit);
      const agents = shuffled.slice(girgitCountLimit);

      game.girgitIds = girgits.map(p => p.id);
      game.agentIds = agents.map(p => p.id);
    }

    const eliminatedSet = new Set(game.pastRounds.map(r => r.eliminatedId).filter(Boolean));
    const activeEligible = game.players.filter(p => !p.isSpectator && !eliminatedSet.has(p.id));
    game.clueOrder = [...activeEligible].sort(() => 0.5 - Math.random()).map(p => p.id);

    const round = new Round({
      roomId: game.roomId,
      roundNumber: game.currentRoundNumber,
      category: game.category,
      secretWord: game.secretWord,
      chameleonUserId: game.girgitIds[0],
    });
    const savedRound = await round.save();
    game.currentRoundDbId = savedRound._id;

    if (game.currentRoundNumber === 1) {
      const duration = 15000;
      game.deadlineTs = Date.now() + duration;
      
      this.broadcastState(roomCode, game, { deadlineTs: game.deadlineTs });
      this.io.to(`room:${roomCode}`).emit('girgit:refresh_roles');
      
      if (game.timerTimeout) clearTimeout(game.timerTimeout);
      game.timerTimeout = setTimeout(() => {
        this.startCluePhase(roomCode);
      }, duration);
    } else {
      // For subsequent rounds, skip the role reveal screen and go straight to clue phase
      this.startCluePhase(roomCode);
    }
  }

  handlePlayerReady(roomCode, userId) {
    const game = GIRGIT_GAMES.get(roomCode);
    if (!game || game.phase !== 'ROLE_REVEAL') return;

    const isSpectator = game.players.find(p => p.id === userId)?.isSpectator;
    if (isSpectator) return;

    game.readyPlayers.add(userId);
    this.broadcastState(roomCode, game);

    const eliminatedSet = new Set(game.pastRounds.map(r => r.eliminatedId).filter(Boolean));
    const eligible = game.players.filter(p => !p.isSpectator && !eliminatedSet.has(p.id));
    
    if (game.readyPlayers.size >= eligible.length) {
      if (game.timerTimeout) clearTimeout(game.timerTimeout);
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
      this._endCluePhase(roomCode);
      return;
    }

    const currentUserId = game.clueOrder[game.currentClueIndex];
    const endsAt = Date.now() + (game.settings.timerSeconds || 30) * 1000;
    game.deadlineTs = endsAt;

    this.io.to(`room:${roomCode}`).emit('girgit:clue_turn', { currentUserId });
    this.broadcastState(roomCode, game, { endsAt, currentClueTurnUserId: currentUserId });

    game.timerTimeout = setTimeout(() => {
      if (!game.clues.find(c => c.userId === currentUserId)) {
        game.clues.push({ userId: currentUserId, text: '*time ran out*', submittedAt: new Date() });
      }
      game.currentClueIndex++;
      this._advanceClue(roomCode);
    }, (game.settings.timerSeconds || 30) * 1000);
  }

  handleClueSubmit(roomCode, userId, text) {
    const game = GIRGIT_GAMES.get(roomCode);
    if (!game || game.phase !== 'CLUE_TURNS') return;

    const currentUserId = game.clueOrder[game.currentClueIndex];
    if (currentUserId !== userId) return;
    if (game.clues.find(c => c.userId === userId)) return;

    game.clues.push({ userId, text, submittedAt: new Date() });
    
    this.io.to(`room:${roomCode}`).emit('girgit:clue_submitted', { userId, text });
    
    if (game.timerTimeout) clearTimeout(game.timerTimeout);
    game.currentClueIndex++;

    // NEW MECHANIC: If the Girgit submits the exact secret word as their clue, they immediately win!
    const isGirgit = game.girgitIds && game.girgitIds.includes(userId);
    const isSecretWordMatch = text.trim().toLowerCase() === game.secretWord.trim().toLowerCase();
    
    if (isGirgit && isSecretWordMatch) {
      game.winner = 'girgits';
      game.winnerClueUserId = userId; // track who won by clue guess
      
      chatService.addSystemMessage(roomCode, `🎯 🤯 WOW! The Girgit guessed the exact secret word ("${game.secretWord}") directly as their clue! The Girgits instantly win!`);
      
      this.broadcastState(roomCode, game);
      this.endGame(roomCode);
      return;
    }

    this.broadcastState(roomCode, game);
    this._advanceClue(roomCode);
  }

  _endCluePhase(roomCode) {
    const game = GIRGIT_GAMES.get(roomCode);
    if (!game) return;
    Round.findByIdAndUpdate(game.currentRoundDbId, { clues: game.clues }).catch(() => {});
    this.startDiscussion(roomCode);
  }

  startDiscussion(roomCode) {
    const game = GIRGIT_GAMES.get(roomCode);
    if (!game) return;

    game.phase = 'DISCUSSION';
    game.readyPlayers = new Set();
    chatService.addSystemMessage(roomCode, '💬 The Clue Phase has ended. Discuss!');
    const duration = (game.settings.discussionSeconds || 180) * 1000;
    game.deadlineTs = Date.now() + duration;

    this.broadcastState(roomCode, game, { deadlineTs: game.deadlineTs });

    if (game.timerTimeout) clearTimeout(game.timerTimeout);
    game.timerTimeout = setTimeout(() => this.startVoting(roomCode), duration);
  }

  handleDiscussionReady(roomCode, userId) {
    const game = GIRGIT_GAMES.get(roomCode);
    if (!game || game.phase !== 'DISCUSSION') return;

    const isSpectator = game.players.find(p => p.id === userId)?.isSpectator;
    if (isSpectator) return;

    game.readyPlayers.add(userId);
    this.broadcastState(roomCode, game);

    const eliminatedSet = new Set(game.pastRounds.map(r => r.eliminatedId).filter(Boolean));
    const eligible = game.players.filter(p => !p.isSpectator && !eliminatedSet.has(p.id));
    if (game.readyPlayers.size >= eligible.length) {
      if (game.timerTimeout) clearTimeout(game.timerTimeout);
      this.startVoting(roomCode);
    }
  }

  handleClueReaction(roomCode, userId, clueUserId, reactionType) {
    const game = GIRGIT_GAMES.get(roomCode);
    if (!game || game.phase !== 'DISCUSSION') return;

    const clue = game.clues.find(c => c.userId === clueUserId);
    if (!clue) return;

    if (!clue.reactions) clue.reactions = [];
    const existing = clue.reactions.find(r => r.userId === userId);
    if (existing) {
      if (existing.type === reactionType) {
        clue.reactions = clue.reactions.filter(r => r.userId !== userId);
      } else {
        existing.type = reactionType;
      }
    } else {
      clue.reactions.push({ userId, type: reactionType });
    }

    this.broadcastState(roomCode, game);
  }

  callVote(roomCode) {
    const game = GIRGIT_GAMES.get(roomCode);
    if (!game || game.phase !== 'DISCUSSION') return;
    if (game.timerTimeout) clearTimeout(game.timerTimeout);
    chatService.addSystemMessage(roomCode, '🗳️ Early vote called!');
    this.startVoting(roomCode);
  }

  startVoting(roomCode) {
    const game = GIRGIT_GAMES.get(roomCode);
    if (!game) return;

    game.phase = 'VOTING';
    game.votes = [];
    chatService.addSystemMessage(roomCode, '🗳️ Voting phase — who is the Girgit?');
    const duration = (game.settings.votingSeconds || 30) * 1000;
    game.deadlineTs = Date.now() + duration;

    this.broadcastState(roomCode, game, { deadlineTs: game.deadlineTs });

    if (game.timerTimeout) clearTimeout(game.timerTimeout);
    game.timerTimeout = setTimeout(() => this.endVoting(roomCode), duration);
  }

  handleVote(roomCode, voterId, votedForId) {
    const game = GIRGIT_GAMES.get(roomCode);
    if (!game || game.phase !== 'VOTING') return;

    const existing = game.votes.find(v => v.voterId === voterId);
    if (existing) {
      existing.votedForId = votedForId;
    } else {
      game.votes.push({ voterId, votedForId });
    }

    this.io.to(`room:${roomCode}`).emit('girgit:vote_submitted', { userId: voterId, votes: game.votes });
    this.broadcastState(roomCode, game);

    const eliminatedSet = new Set(game.pastRounds.map(r => r.eliminatedId).filter(Boolean));
    const online = game.players.filter(p => p.isOnline !== false && !p.isSpectator && !eliminatedSet.has(p.id));
    if (online.length > 0 && game.votes.length >= online.length) {
      if (game.timerTimeout) clearTimeout(game.timerTimeout);
      this.endVoting(roomCode);
    }
  }

  async endVoting(roomCode) {
    const game = GIRGIT_GAMES.get(roomCode);
    if (!game) return;

    const voteCounts = {};
    game.votes.forEach(v => {
      if (v.votedForId !== 'skip') {
        voteCounts[v.votedForId] = (voteCounts[v.votedForId] || 0) + 1;
      }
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
      if (game.settings.tieVote === 'revote' && !game.isRevote) {
        game.isRevote = true;
        game.votes = [];
        chatService.addSystemMessage(roomCode, `⚖️ The vote was a tie! 15 second revote starting now!`);
        const duration = 15000;
        game.deadlineTs = Date.now() + duration;
        this.broadcastState(roomCode, game, { deadlineTs: game.deadlineTs });
        game.timerTimeout = setTimeout(() => this.endVoting(roomCode), duration);
        return;
      } else {
        game.isRevote = false;
        chatService.addSystemMessage(roomCode, `🤝 The vote ended in a tie! No one is eliminated this round.`);
        this.endRound(roomCode, null);
        return;
      }
    }

    game.isRevote = false;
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

    if (isGirgitEliminated) {
      game.players.forEach(p => {
        if (game.girgitIds.includes(p.id)) return;
        const vote = game.votes.find(v => v.voterId === p.id);
        if (vote && game.girgitIds.includes(vote.votedForId)) {
          p.score += 50;
        }
      });
    } else if (eliminatedId !== null) {
      game.players.forEach(p => {
        if (game.girgitIds.includes(p.id)) p.score += 100;
      });
    }

    game.phase = 'ELIMINATION';
    game.lastEliminatedId = eliminatedId;

    await Round.findByIdAndUpdate(game.currentRoundDbId, {
      votes: game.votes,
      eliminatedUserId: eliminatedId,
      eliminatedWasChameleon: isGirgitEliminated ?? false,
      outcome: isGirgitEliminated ? 'chameleon_caught' : eliminatedId ? 'chameleon_escaped' : 'tie',
      endedAt: new Date(),
    }).catch(() => {});

    this.broadcastState(roomCode, game, { eliminatedId, isGirgitEliminated });
  }

  handleGirgitGuess(roomCode, userId, guessedWord) {
    const game = GIRGIT_GAMES.get(roomCode);
    if (!game || game.phase !== 'ELIMINATION') return;
    
    if (game.lastEliminatedId !== userId) return;
    
    const isCorrect = guessedWord.toLowerCase().trim() === game.secretWord.toLowerCase().trim();
    if (isCorrect) {
      game.winner = 'girgits';
      chatService.addSystemMessage(roomCode, `🎯 The Girgit guessed the secret word correctly! Girgits win!`);
      this.endGame(roomCode);
    } else {
      if (guessedWord === '__SKIP__') {
        chatService.addSystemMessage(roomCode, `🏃‍♂️ The Girgit couldn't figure out the word!`);
      } else {
        chatService.addSystemMessage(roomCode, `❌ The Girgit guessed incorrectly (${guessedWord})!`);
      }
      this.nextRound(roomCode);
    }
  }

  nextRound(roomCode) {
    const game = GIRGIT_GAMES.get(roomCode);
    if (!game || game.phase !== 'ELIMINATION') return;

    const eliminatedSet = new Set(game.pastRounds.map(r => r.eliminatedId).filter(Boolean));
    if (game.lastEliminatedId) eliminatedSet.add(game.lastEliminatedId);
    
    const alivePlayers = game.players.filter(p => !p.isSpectator && !eliminatedSet.has(p.id));
    const aliveGirgits = alivePlayers.filter(p => game.girgitIds.includes(p.id)).length;
    const aliveAgents = alivePlayers.length - aliveGirgits;

    if (aliveGirgits === 0) {
      game.winner = 'agents';
      this.endGame(roomCode);
    } else if (aliveGirgits >= aliveAgents) {
      game.winner = 'girgits';
      this.endGame(roomCode);
    } else if (game.currentRoundNumber >= game.settings.roundCount) {
      game.winner = 'girgits';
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

    game.phase = 'GAME_OVER';
    this.broadcastState(roomCode, game);
    await this._saveLeaderboardScores(game);
  }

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
        if (rp.isSpectator !== undefined && p.isSpectator !== rp.isSpectator) { p.isSpectator = rp.isSpectator; changed = true; }
      } else if (rp.isSpectator) {
        // New spectator joined mid-game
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

    const sanitized = this._sanitize(game);
    this.io.to(socketId).emit('girgit:state', sanitized);

    const player = game.players.find(p => p.id === userId);
    if (player) {
      if (!player.isOnline) {
        player.isOnline = true;
        this.broadcastState(roomCode, game);
      }
      
      const isGirgit = game.girgitIds.includes(userId);
      // Girgits always know each other when there are multiple girgits in the game.
      // The blind setting still prevents them knowing but otherwise ally awareness is unconditional.
      const isBlind = game.settings.girgitAwareness === 'blind';
      const multipleGirgits = game.girgitIds.length > 1;
      const showAllies = isGirgit && !isBlind && multipleGirgits;

      this.io.to(socketId).emit('girgit:word_reveal', {
        category: game.category,
        boardWords: game.boardWords,
        isGirgit: isGirgit,
        word: isGirgit ? game.girgitWord : (player.isSpectator ? null : game.secretWord),
        girgitIds: showAllies ? game.girgitIds : (isGirgit ? [userId] : []),
      });
    }
  }

  broadcastState(roomCode, game, extra = {}) {
    const sanitized = { ...this._sanitize(game), ...extra };
    this.io.to(`room:${roomCode}`).emit('girgit:state', sanitized);
  }

  _sanitize(game) {
    const reveal = ['ELIMINATION', 'GAME_OVER'].includes(game.phase);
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
      
      pastRounds: game.pastRounds,
      readyPlayers: Array.from(game.readyPlayers || []),
      winner: game.winner,
      winnerClueUserId: game.winnerClueUserId ?? null,
      isRevote: game.isRevote,
      
      girgitIds: reveal ? game.girgitIds : [],
      secretWord: reveal ? game.secretWord : null,
      girgitWord: reveal ? game.girgitWord : null,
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
        const won = playerScore > 0;

        if (!user.leaderboard) user.leaderboard = {};
        user.leaderboard.totalScore = (user.leaderboard.totalScore || 0) + playerScore;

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
