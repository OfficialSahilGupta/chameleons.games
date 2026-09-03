const Room = require('../models/Room');
const Round = require('../models/Round');
const wordBankService = require('./WordBankService');
const chatService = require('./ChatService');

const ACTIVE_GAMES = new Map(); // code -> GameState

class GameEngine {
  constructor(io) {
    this.io = io;
  }

  async initializeGame(roomCode) {
    const room = await Room.findOne({ code: roomCode }).populate('players.userId');
    if (!room) throw new Error('Room not found');

    if (ACTIVE_GAMES.has(roomCode)) return;

    // Initialize scores if not present
    const playersWithScores = room.players.map(p => ({
      id: p.userId._id.toString(),
      username: p.userId.username,
      avatarUrl: p.userId.avatarUrl,
      score: 0,
      isOnline: p.isConnected !== false,
      isSpectator: p.isSpectator || false
    }));

    const gameState = {
      code: roomCode,
      roomId: room._id,
      players: playersWithScores,
      settings: room.settings,
      currentRoundNumber: 1,
      chameleonId: null,
      secretWord: null,
      boardWords: [],
      category: null,
      clues: [],
      votes: [],
      timerTimeout: null,
      previousChameleonId: null,
      phase: 'assigning_roles' // assigning_roles -> clue_writing -> discussion -> voting -> reveal
    };

    ACTIVE_GAMES.set(roomCode, gameState);
    await chatService.addSystemMessage(roomCode, `Round ${gameState.currentRoundNumber} started!`);
    await this.startRound(roomCode);
  }

  resetGame(roomCode) {
    const game = ACTIVE_GAMES.get(roomCode);
    if (game && game.timerTimeout) {
      clearTimeout(game.timerTimeout);
    }
    ACTIVE_GAMES.delete(roomCode);
    if (this.io) {
      this.io.to(`room:${roomCode}`).emit('game:state', null);
    }
  }

  isGameActive(roomCode) {
    return ACTIVE_GAMES.has(roomCode);
  }

  async startRound(roomCode) {
    const game = ACTIVE_GAMES.get(roomCode);
    if (!game) return;

    game.phase = 'assigning_roles';
    game.clues = [];
    game.votes = [];
    this.broadcastState(roomCode, game);

    // 1. Assign Role
    let potentialChameleons = game.players.filter(p => !p.isSpectator && p.id !== game.previousChameleonId);
    if (potentialChameleons.length === 0) potentialChameleons = game.players.filter(p => !p.isSpectator);
    const chameleon = potentialChameleons[Math.floor(Math.random() * potentialChameleons.length)];
    game.chameleonId = chameleon.id;
    game.previousChameleonId = chameleon.id;

    // Pre-select a random agent to provide the peek clue to the chameleon
    const agents = game.players.filter(p => !p.isSpectator && p.id !== game.chameleonId);
    if (agents.length > 0) {
      game.peekProviderId = agents[Math.floor(Math.random() * agents.length)].id;
    }

    // 2. Pick Word and Board
    const enabledCategories = game.settings.enabledCategories;
    if (enabledCategories.length === 0) throw new Error('No categories enabled');
    game.category = enabledCategories[Math.floor(Math.random() * enabledCategories.length)];
    
    const { boardWords, secretWord } = await wordBankService.getRoundBoard(game.category, 9);
    game.secretWord = secretWord;
    game.boardWords = boardWords;

    // Save round to DB
    const round = new Round({
      roomId: game.roomId,
      roundNumber: game.currentRoundNumber,
      category: game.category,
      secretWord: game.secretWord,
      chameleonUserId: game.chameleonId
    });
    const savedRound = await round.save();
    game.currentRoundDbId = savedRound._id;

    // Wait a brief moment for dramatic effect
    setTimeout(() => {
      // Reveal words
      game.players.forEach(p => {
        const isChameleon = p.id === game.chameleonId;
        this.io.to(`user:${p.id}`).emit('word:reveal', {
          category: game.category,
          word: (isChameleon || p.isSpectator) ? null : game.secretWord,
          boardWords: game.boardWords,
          isChameleon
        });
      });

      this.startClueWriting(roomCode);
    }, 3000);
  }

  startClueWriting(roomCode) {
    const game = ACTIVE_GAMES.get(roomCode);
    if (!game) return;

    game.phase = 'clue_writing';
    chatService.addSystemMessage(roomCode, 'Clue writing phase started.');
    const duration = game.settings.timerSeconds * 1000;
    const endsAt = Date.now() + duration;

    this.broadcastState(roomCode, game, { endsAt });

    game.timerTimeout = setTimeout(() => {
      this.endClueWriting(roomCode);
    }, duration);
  }

  handleClueSubmit(roomCode, userId, text) {
    const game = ACTIVE_GAMES.get(roomCode);
    if (!game || game.phase !== 'clue_writing') return;

    const existingClue = game.clues.find(c => c.userId === userId);
    if (existingClue) return; // Already submitted

    game.clues.push({
      userId,
      text,
      submittedAt: new Date()
    });

    // Notify everyone a clue was submitted
    this.io.to(`room:${roomCode}`).emit('clue:submitted', { userId });

    // Asymmetric peek for Chameleon
    if (userId !== game.chameleonId) {
      const chameleonClue = game.clues.find(c => c.userId === game.chameleonId);
      if (!chameleonClue) {
        // Chameleon hasn't submitted yet, maybe send them a peek
        // Only send the peek when the randomly pre-selected agent submits their clue
        if (userId === game.peekProviderId) {
          this.io.to(`user:${game.chameleonId}`).emit('clue:peek', {
            fromUserId: userId,
            text: text
          });
        }
      }
    } else {
      // If chameleon submits, broadcast to agents
      const player = game.players.find(p => p.id === userId);
      // Agents see live feed
      game.players.forEach(p => {
        if (p.id !== game.chameleonId) {
          this.io.to(`user:${p.id}`).emit('clue:feed', {
            userId,
            username: player.username,
            text
          });
        }
      });
    }

    // Agents also broadcast feed to other agents
    if (userId !== game.chameleonId) {
       const player = game.players.find(p => p.id === userId);
       game.players.forEach(p => {
        if (p.id !== game.chameleonId) {
          this.io.to(`user:${p.id}`).emit('clue:feed', {
            userId,
            username: player.username,
            text
          });
        }
      });
    }

    // Check if everyone online submitted
    const expectedClues = game.players.filter(p => p.isOnline !== false && !p.isSpectator).length;
    if (game.clues.length >= expectedClues) {
      clearTimeout(game.timerTimeout);
      this.endClueWriting(roomCode);
    }
  }

  async endClueWriting(roomCode) {
    const game = ACTIVE_GAMES.get(roomCode);
    if (!game) return;

    // Auto-fill empty clues for non-spectators
    game.players.filter(p => !p.isSpectator).forEach(p => {
      if (!game.clues.find(c => c.userId === p.id)) {
        game.clues.push({ userId: p.id, text: '*Time ran out*', submittedAt: new Date() });
      }
    });

    // Update DB
    await Round.findByIdAndUpdate(game.currentRoundDbId, { clues: game.clues });

    this.startDiscussion(roomCode);
  }

  startDiscussion(roomCode) {
    const game = ACTIVE_GAMES.get(roomCode);
    if (!game) return;

    game.phase = 'discussion';
    chatService.addSystemMessage(roomCode, 'Discussion phase started.');
    const duration = (game.settings.discussionSeconds || 180) * 1000;
    const endsAt = Date.now() + duration;

    // Attach full clues to state for discussion
    const stateToSend = { ...game };
    
    this.broadcastState(roomCode, stateToSend, { endsAt });

    game.timerTimeout = setTimeout(() => {
      this.startVoting(roomCode);
    }, duration);
  }

  callVote(roomCode, userId) {
    const game = ACTIVE_GAMES.get(roomCode);
    if (!game || game.phase !== 'discussion') return;
    
    clearTimeout(game.timerTimeout);
    chatService.addSystemMessage(roomCode, 'A vote has been called early!');
    this.startVoting(roomCode);
  }

  startVoting(roomCode) {
    const game = ACTIVE_GAMES.get(roomCode);
    if (!game) return;

    game.phase = 'voting';
    game.votes = []; // Ensure votes are cleared
    chatService.addSystemMessage(roomCode, 'Voting phase started.');
    const duration = (game.settings.votingSeconds || 30) * 1000;
    const endsAt = Date.now() + duration;

    this.broadcastState(roomCode, game, { endsAt });

    game.timerTimeout = setTimeout(() => {
      this.endVoting(roomCode);
    }, duration);
  }

  handleVote(roomCode, voterId, votedForId) {
    const game = ACTIVE_GAMES.get(roomCode);
    if (!game || game.phase !== 'voting') return;

    const existingVote = game.votes.find(v => v.voterId === voterId);
    if (existingVote) {
      existingVote.votedForId = votedForId;
    } else {
      game.votes.push({ voterId, votedForId });
    }
    
    if (this.io) {
      this.io.to(`room:${roomCode}`).emit('vote:submitted', { userId: voterId, votes: game.votes });
      this.broadcastState(roomCode, game, { votes: game.votes });
    }

    const onlinePlayers = game.players.filter(p => p.isOnline !== false && !p.isSpectator);
    const expectedVotes = onlinePlayers.length;
    if (expectedVotes > 0 && game.votes.length >= expectedVotes) {
      clearTimeout(game.timerTimeout);
      this.endVoting(roomCode);
    }
  }

  async endVoting(roomCode) {
    const game = ACTIVE_GAMES.get(roomCode);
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

    if (isTie) {
      chatService.addSystemMessage(roomCode, `The vote was a tie! The Chameleon escapes!`);
      this.endRound(roomCode, null, null);
      return;
    }

    const isChameleonEliminated = eliminatedId === game.chameleonId;
    let eliminatedUser = game.players.find(p => p.id === eliminatedId);
    let eliminatedUsername = eliminatedUser ? eliminatedUser.username : 'Someone';

    await chatService.addSystemMessage(roomCode, `${eliminatedUsername} was eliminated! They were ${isChameleonEliminated ? 'the Chameleon' : 'an innocent Agent'}.`);

    if (isChameleonEliminated) {
      game.phase = 'chameleon_guess';
      chatService.addSystemMessage(roomCode, `The Chameleon has one chance to guess the secret word!`);
      
      this.broadcastState(roomCode, game, { eliminatedId, isChameleonEliminated, endsAt: Date.now() + 20000 });
      
      game.timerTimeout = setTimeout(() => {
        this.endRound(roomCode, eliminatedId, false); // Failed guess
      }, 20000);
      
    } else {
      // Innocent eliminated -> Chameleon wins round
      chatService.addSystemMessage(roomCode, `The Chameleon is still among you...`);
      this.endRound(roomCode, eliminatedId, null);
    }
  }

  handleChameleonGuess(roomCode, userId, guess) {
    const game = ACTIVE_GAMES.get(roomCode);
    if (!game || game.phase !== 'chameleon_guess') return;
    if (userId !== game.chameleonId) return;

    clearTimeout(game.timerTimeout);
    const correct = guess.trim().toLowerCase() === game.secretWord.trim().toLowerCase();
    
    chatService.addSystemMessage(roomCode, `The Chameleon guessed: ${guess}... ${correct ? 'CORRECT!' : 'WRONG!'}`);
    this.endRound(roomCode, game.chameleonId, correct);
  }

  async endRound(roomCode, eliminatedId, chameleonGuessedCorrectly, chameleonLeftGame = false) {
    const game = ACTIVE_GAMES.get(roomCode);
    if (!game) return;

    const isChameleonEliminated = eliminatedId === game.chameleonId;
    
    // Scoring logic:
    //   Chameleon escapes (innocent eliminated)      → +100 for chameleon
    //   Chameleon caught but guesses word correctly  → +100 for chameleon (still escapes penalty)
    //   Agents catch chameleon (failed guess)     → +50 for agents who voted correctly
    if (isChameleonEliminated) {
      if (chameleonGuessedCorrectly) {
        // Chameleon caught, but saved themselves by guessing the word → chameleon gets 100 points
        // Agents get 0 points. Chameleon DOES NOT get +50 points for their vote.
        game.players.forEach(p => {
          if (String(p.id) === String(game.chameleonId)) {
            p.score += 100;
          }
        });
      } else {
        // Agents successfully caught the chameleon and it failed the guess → agents win
        game.players.forEach(p => {
          // STRICT RULE: Chameleon never gets +50 points for catching the chameleon (even if they voted for themselves)
          if (String(p.id) === String(game.chameleonId)) return;

          if (chameleonLeftGame && !p.hasLeftRound) {
            p.score += 50;
          } else {
            const playerVote = game.votes.find(v => v.voterId === p.id);
            if (playerVote && playerVote.votedForId === game.chameleonId) {
              p.score += 50;
            }
          }
        });
      }
    } else {
      // Innocent eliminated → Chameleon survived → chameleon wins
      game.players.forEach(p => {
        if (p.id === game.chameleonId) p.score += 100;
      });
    }

    game.phase = 'reveal';
    
    // Update round
    await Round.findByIdAndUpdate(game.currentRoundDbId, {
      votes: game.votes,
      eliminatedUserId: eliminatedId,
      eliminatedWasChameleon: isChameleonEliminated,
      outcome: isChameleonEliminated ? (chameleonGuessedCorrectly ? 'chameleon_caught_but_guessed' : 'chameleon_caught') : 'chameleon_escaped',
      endedAt: new Date()
    });

    this.broadcastState(roomCode, game, { eliminatedId, isChameleonEliminated, chameleonGuessedCorrectly });

    // We now wait for the host to trigger the next round manually via 'nextRound'
  }

  nextRound(roomCode) {
    const game = ACTIVE_GAMES.get(roomCode);
    if (!game) return;
    if (game.phase !== 'reveal') return; // Ensure we only trigger next round from reveal phase

    if (game.currentRoundNumber >= game.settings.roundCount) {
      this.endGame(roomCode);
    } else {
      game.currentRoundNumber++;
      this.startRound(roomCode);
    }
  }

  async endGame(roomCode) {
    const game = ACTIVE_GAMES.get(roomCode);
    if (!game) return;

    // Reset spectator flag for all players in the room so they can play next time
    const room = await Room.findById(game.roomId);
    if (room) {
      room.players.forEach(p => { p.isSpectator = false; });
      room.status = 'finished';
      await room.save();
    }
    
    // Broadcast final state before cleaning up
    game.phase = 'game_over';
    this.broadcastState(roomCode, game);

    // Persist leaderboard scores for signed-in (non-guest) users only
    await this.saveLeaderboardScores(game);
  }

  async saveLeaderboardScores(game) {
    const User = require('../models/User');
    const roundCount = game.settings.roundCount;

    // Map roundCount to the leaderboard field key
    const roundKey = {
      3: 'rounds3',
      5: 'rounds5',
      10: 'rounds10',
      15: 'rounds15'
    }[roundCount] || null;

    for (const player of game.players) {
      try {
        const user = await User.findById(player.id);
        if (!user || user.isGuest) continue; // Skip guests — no persistent leaderboard for them

        const isChameleon = player.id === game.chameleonId;
        const playerScore = player.score || 0;

        // Determine win condition
        // Chameleon wins if they scored 100 in this game; agent wins if they scored 50
        const won = playerScore > 0;

        // Ensure leaderboard sub-document exists
        if (!user.leaderboard) user.leaderboard = {};

        // Total score
        user.leaderboard.totalScore = (user.leaderboard.totalScore || 0) + playerScore;

        // Role-based stats
        if (isChameleon) {
          if (!user.leaderboard.asChameleon) user.leaderboard.asChameleon = { score: 0, wins: 0, gamesPlayed: 0 };
          user.leaderboard.asChameleon.score += playerScore;
          user.leaderboard.asChameleon.gamesPlayed += 1;
          if (won) user.leaderboard.asChameleon.wins += 1;
        } else {
          // Track as Agent
          if (!user.leaderboard.asAgent) user.leaderboard.asAgent = { score: 0, wins: 0, gamesPlayed: 0 };
          user.leaderboard.asAgent.score += playerScore;
          user.leaderboard.asAgent.gamesPlayed += 1;
          if (won) user.leaderboard.asAgent.wins += 1;
        }

        // Round-type stats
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

  broadcastState(roomCode, game, extraPayload = {}) {
    // We don't want to broadcast the secretWord or chameleonId generically to everyone in the room!
    // So we broadcast a sanitized state.
    const sanitizedGame = {
      phase: game.phase,
      currentRoundNumber: game.currentRoundNumber,
      category: game.category, // Category is public
      boardWords: game.boardWords, // Board words are public
      clues: game.clues,
      votes: game.votes,
      players: game.players,
      settings: game.settings,
      chameleonId: ['reveal', 'game_over'].includes(game.phase) ? game.chameleonId : null,
      secretWord: ['reveal', 'game_over'].includes(game.phase) ? game.secretWord : null,
      ...extraPayload
    };
    
    this.io.to(`room:${roomCode}`).emit('game:state', sanitizedGame);
  }

  syncPlayerProfiles(roomCode, populatedRoom) {
    const game = ACTIVE_GAMES.get(roomCode);
    if (!game) return;
    
    let changed = false;
    populatedRoom.players.forEach(rp => {
      const p = game.players.find(gp => gp.id === rp.userId._id.toString());
      if (p) {
        if (p.username !== rp.userId.username) {
          p.username = rp.userId.username;
          changed = true;
        }
        if (p.avatarUrl !== rp.userId.avatarUrl) {
          p.avatarUrl = rp.userId.avatarUrl;
          changed = true;
        }
        if (p.isOnline !== rp.isConnected && rp.isConnected !== undefined) {
          p.isOnline = rp.isConnected;
          changed = true;
        }
      } else {
        // Player joined mid-game, add them to game state as spectator
        game.players.push({
          id: rp.userId._id.toString(),
          username: rp.userId.username,
          avatarUrl: rp.userId.avatarUrl,
          score: 0,
          isOnline: rp.isConnected !== false,
          isSpectator: rp.isSpectator || true // they are a spectator if they join mid-game
        });
        changed = true;
      }
    });
    
    // Also update host online status if needed
    if (changed) {
      this.broadcastState(roomCode, game);
    }
  }

  sendStateToUser(roomCode, socketId, userId) {
    const game = ACTIVE_GAMES.get(roomCode);
    if (!game) return;

    // Build sanitized state for this specific user
    const sanitizedGame = {
      phase: game.phase,
      currentRoundNumber: game.currentRoundNumber,
      category: game.category,
      boardWords: game.boardWords,
      clues: game.clues,
      votes: game.votes,
      players: game.players,
      settings: game.settings,
      chameleonId: ['reveal', 'game_over'].includes(game.phase) ? game.chameleonId : null,
      secretWord: ['reveal', 'game_over'].includes(game.phase) ? game.secretWord : null,
    };

    // Always send the base state to the specific socket
    this.io.to(socketId).emit('game:state', sanitizedGame);

    const player = game.players.find(p => p.id === userId);
    if (player) {
      if (player.isOnline !== true) {
        player.isOnline = true;
        this.broadcastState(roomCode, game); // Update others that they are online
      }

      // Send the specific private info back to them
      const isChameleon = game.chameleonId === userId;
      this.io.to(socketId).emit('word:reveal', {
        category: game.category,
        word: (isChameleon || player.isSpectator) ? null : game.secretWord,
        boardWords: game.boardWords,
        isChameleon
      });
    }
  }

  handleDisconnect(roomCode, userId) {
    const game = ACTIVE_GAMES.get(roomCode);
    if (!game) return;

    const player = game.players.find(p => p.id === userId);
    if (player) {
      player.isOnline = false;
      this.broadcastState(roomCode, game);
      this.checkPhaseCompletion(roomCode);
    }
  }

  checkPhaseCompletion(roomCode) {
    const game = ACTIVE_GAMES.get(roomCode);
    if (!game) return;
    
    // If any active player (non-spectator) is offline and not explicitly skipped yet, pause phase completion
    const pendingOffline = game.players.filter(p => !p.isOnline && !p.hasLeftRound && !p.isSpectator);
    if (pendingOffline.length > 0) return;

    const activePlayers = game.players.filter(p => !p.hasLeftRound && !p.isSpectator);
    
    if (game.phase === 'clue_writing') {
      const expectedClues = activePlayers.length;
      if (game.clues.length >= expectedClues) {
        clearTimeout(game.timerTimeout);
        this.endClueWriting(roomCode);
      }
    } else if (game.phase === 'voting') {
      const expectedVotes = activePlayers.length;
      if (game.votes.length >= expectedVotes) {
        clearTimeout(game.timerTimeout);
        this.endVoting(roomCode);
      }
    }
  }

  playWithoutOffline(roomCode) {
    const game = ACTIVE_GAMES.get(roomCode);
    if (!game) return;

    const pendingOffline = game.players.filter(p => !p.isOnline && !p.hasLeftRound && !p.isSpectator);
    let chameleonLeft = false;

    for (const p of pendingOffline) {
      p.hasLeftRound = true;
      if (p.id === game.chameleonId) {
        chameleonLeft = true;
        const chatService = require('./ChatService');
        chatService.addSystemMessage(roomCode, `The Chameleon (${p.username}) left the game!`);
      } else {
        const chatService = require('./ChatService');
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
  GameEngine
};
