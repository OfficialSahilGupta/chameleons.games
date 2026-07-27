const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const authMiddleware = require('../middleware/auth');
const User = require('../models/User');

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/');
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname);
    cb(null, uuidv4() + ext);
  }
});
const upload = multer({ storage: storage, limits: { fileSize: 5 * 1024 * 1024 } }); // 5MB limit

// Upload Avatar
router.post('/avatar', authMiddleware, upload.single('avatar'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }
    
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    user.avatarUrl = `/uploads/${req.file.filename}`;
    await user.save();
    
    res.json({ message: 'Avatar updated', avatarUrl: user.avatarUrl });
  } catch (error) {
    console.error('Avatar upload error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Remove Avatar
router.delete('/avatar', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    
    user.avatarUrl = null;
    await user.save();
    
    res.json({ message: 'Avatar removed' });
  } catch (error) {
    console.error('Avatar removal error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get Profile
router.get('/profile', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-passwordHash');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user);
  } catch (error) {
    console.error('Profile fetch error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Change Username
router.put('/username', authMiddleware, async (req, res) => {
  try {
    const { newUsername } = req.body;
    if (!newUsername || !/^[a-zA-Z0-9]+$/.test(newUsername) || newUsername.length > 15) {
      return res.status(400).json({ message: 'Invalid username' });
    }
    
    // Check if taken (only enforce uniqueness for registered users)
    if (!req.user.isGuest) {
      const existingUser = await User.findOne({ username: newUsername, isGuest: { $ne: true } });
      if (existingUser && existingUser._id.toString() !== req.user.id) {
        return res.status(400).json({ message: 'Username is already taken' });
      }
    }

    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    user.username = newUsername;
    if (user.isGuest) {
      user.avatarUrl = `https://api.dicebear.com/7.x/avataaars/svg?seed=${newUsername}`;
    }
    await user.save();

    const jwt = require('jsonwebtoken');
    const token = jwt.sign(
      { id: user._id, username: user.username, isGuest: user.isGuest },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({ message: 'Username updated', token, user });
  } catch (error) {
    console.error('Username update error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get Leaderboard
// Query params: ?role=chameleon|villager  &rounds=5|10|15|20
router.get('/leaderboard', async (req, res) => {
  try {
    const { role, rounds } = req.query;

    let sortField = 'leaderboard.totalScore';
    if (role === 'chameleon') sortField = 'leaderboard.asChameleon.score';
    else if (role === 'villager') sortField = 'leaderboard.asVillager.score';
    else if (rounds === '5') sortField = 'leaderboard.rounds5.score';
    else if (rounds === '10') sortField = 'leaderboard.rounds10.score';
    else if (rounds === '15') sortField = 'leaderboard.rounds15.score';
    else if (rounds === '20') sortField = 'leaderboard.rounds20.score';

    const users = await User.find({ isGuest: { $ne: true } })
      .select('username avatarUrl leaderboard')
      .sort({ [sortField]: -1 })
      .limit(50)
      .lean();

    res.json(users);
  } catch (error) {
    console.error('Leaderboard fetch error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;

