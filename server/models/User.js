const mongoose = require('mongoose');

const roundTypeSchema = {
  score: { type: Number, default: 0 },
  wins: { type: Number, default: 0 },
  gamesPlayed: { type: Number, default: 0 }
};

const UserSchema = new mongoose.Schema({
  username: { type: String, required: true },
  email: { type: String }, // Optional
  passwordHash: { type: String }, // Optional (guests skip this)
  isGuest: { type: Boolean, default: true },
  isAdmin: { type: Boolean, default: false },
  avatarUrl: { type: String },
  cookieConsent: {
    necessary: { type: Boolean, default: true },
    analytics: { type: Boolean, default: false },
    timestamp: { type: Date, default: Date.now }
  },
  friends: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  friendRequests: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  stats: {
    gamesPlayed: { type: Number, default: 0 },
    gamesWon: { type: Number, default: 0 },
    timesCaughtAsChameleon: { type: Number, default: 0 },
    timesVotedCorrectly: { type: Number, default: 0 }
  },
  // Leaderboard data (only updated for signed-in, non-guest users)
  leaderboard: {
    totalScore: { type: Number, default: 0 },
    // Per-role scores
    asChameleon: {
      score: { type: Number, default: 0 },
      wins: { type: Number, default: 0 },
      gamesPlayed: { type: Number, default: 0 }
    },
    asVillager: {
      score: { type: Number, default: 0 },
      wins: { type: Number, default: 0 },
      gamesPlayed: { type: Number, default: 0 }
    },
    // Per round-type breakdowns
    rounds5: roundTypeSchema,
    rounds10: roundTypeSchema,
    rounds15: roundTypeSchema,
    rounds20: roundTypeSchema
  },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('User', UserSchema);
