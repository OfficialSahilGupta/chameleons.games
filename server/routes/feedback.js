const express = require('express');
const router = express.Router();
const Feedback = require('../models/Feedback');
const authMiddleware = require('../middleware/auth');
const adminMiddleware = require('../middleware/adminAuth');

// Submit new feedback
router.post('/', async (req, res) => {
  try {
    const { type, message, username, email, userId } = req.body;
    
    if (!message) {
      return res.status(400).json({ message: 'Feedback message is required.' });
    }

    const feedback = new Feedback({
      type,
      message,
      username: username || 'Guest',
      email: email || '',
      userId: userId || null
    });

    await feedback.save();
    res.status(201).json({ message: 'Feedback submitted successfully', feedback });
  } catch (error) {
    console.error('Error saving feedback:', error);
    res.status(500).json({ message: 'Server error saving feedback' });
  }
});

// Admin: Get all feedback
router.get('/', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const feedbacks = await Feedback.find().sort({ createdAt: -1 });
    res.json(feedbacks);
  } catch (error) {
    console.error('Error fetching feedback:', error);
    res.status(500).json({ message: 'Server error fetching feedback' });
  }
});

// Admin: Update feedback status
router.patch('/:id/status', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { status } = req.body;
    const feedback = await Feedback.findByIdAndUpdate(req.params.id, { status }, { new: true });
    
    if (!feedback) {
      return res.status(404).json({ message: 'Feedback not found' });
    }
    
    res.json(feedback);
  } catch (error) {
    console.error('Error updating feedback:', error);
    res.status(500).json({ message: 'Server error updating feedback' });
  }
});

module.exports = router;
