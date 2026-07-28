const mongoose = require('mongoose');

const feedbackSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: false
  },
  username: {
    type: String,
    required: false
  },
  email: {
    type: String,
    required: false
  },
  type: {
    type: String,
    enum: ['bug', 'feature', 'other'],
    default: 'other'
  },
  message: {
    type: String,
    required: true
  },
  status: {
    type: String,
    enum: ['new', 'reviewed', 'resolved'],
    default: 'new'
  }
}, { timestamps: true });

module.exports = mongoose.model('Feedback', feedbackSchema);
