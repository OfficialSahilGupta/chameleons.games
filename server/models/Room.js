const mongoose = require('mongoose');

const RoomSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  hostId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  coHosts: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  settings: {
    maxPlayers: { type: Number, default: 20 },
    minPlayers: { type: Number, default: 3 },
    roundCount: { type: Number, default: 3, min: 1, max: 15 },
    timerSeconds: { type: Number, default: 45, min: 10, max: 300 },
    discussionSeconds: { type: Number, default: 90, min: 15, max: 600 },
    votingSeconds: { type: Number, default: 30, min: 15, max: 120 },
    enabledCategories: [{ type: String }],
    isPrivate: { type: Boolean, default: false },
    password: { type: String },
    turnMode: { type: String, enum: ['simultaneous', 'sequential'], default: 'simultaneous' },
    allowSpectators: { type: Boolean, default: false },
    gameMode: { type: String, enum: ['classic', 'girgit'], default: 'classic' },
    girgitCount: { type: Number, default: 1 },
    girgitAwareness: { type: String, enum: ['blind', 'aware'], default: 'aware' },
    girgitsKnowEachOther: { type: Boolean, default: true },
    wordCloseness: { type: String, enum: ['easy', 'medium', 'hard'], default: 'medium' },
    girgitWordAssignment: { type: String, enum: ['same', 'different'], default: 'same' },
    tieVote: { type: String, enum: ['no_elimination', 'revote'], default: 'revote' },
    lastChanceGuess: { type: Boolean, default: false }
  },

  status: {
    type: String,
    enum: ['lobby', 'in_progress', 'voting', 'reveal', 'finished'],
    default: 'lobby'
  },
  players: [{
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    socketId: { type: String },
    isConnected: { type: Boolean, default: true },
    offlineSince: { type: Date, default: null },
    isChameleon: { type: Boolean, default: false },
    hasSubmittedClue: { type: Boolean, default: false },
    score: { type: Number, default: 0 },
    isSpectator: { type: Boolean, default: false }
  }],
  bannedPlayers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  currentRound: { type: Number, default: 1 },
  createdAt: { type: Date, default: Date.now },
  emptySince: { type: Date, default: null }
});

module.exports = mongoose.model('Room', RoomSchema);
