const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const authMiddleware = require('../middleware/auth');
const User = require('../models/User');

const fs = require('fs');

const uploadDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir);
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

    user.avatarUrl = `/api/uploads/${req.file.filename}`;
    await user.save();
    
    res.json({ message: 'Avatar updated', avatarUrl: user.avatarUrl });
  } catch (error) {
    console.error('Avatar upload error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});


// Set Avatar URL (for preset selection)
router.put('/avatar-url', authMiddleware, async (req, res) => {
  try {
    const { avatarUrl } = req.body;
    if (!avatarUrl || typeof avatarUrl !== 'string') {
      return res.status(400).json({ message: 'avatarUrl is required' });
    }
    
    // basic validation to ensure it's a dicebear url or something safe
    if (!avatarUrl.startsWith('https://api.dicebear.com/') && !avatarUrl.startsWith('/avatars/')) {
      return res.status(400).json({ message: 'Invalid avatar URL' });
    }
    
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    
    user.avatarUrl = avatarUrl;
    await user.save();
    
    res.json({ message: 'Avatar updated', avatarUrl: user.avatarUrl });
  } catch (error) {
    console.error('Avatar URL update error:', error);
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
    
    if (req.session) {
      req.session.user = { id: user._id, username: user.username, isGuest: user.isGuest };
    }

    res.json({ message: 'Username updated', token, user });
  } catch (error) {
    console.error('Username update error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get Leaderboard
// Query params: ?role=chameleon|agent  &rounds=3|5|10|15
router.get('/leaderboard', async (req, res) => {
  try {
    const { role, rounds } = req.query;

    let sortField = 'leaderboard.totalScore';
    if (role === 'chameleon') sortField = 'leaderboard.asChameleon.score';
    else if (role === 'agent') sortField = 'leaderboard.asAgent.score';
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

// --- Friends Functionality ---

// Get friends and requests
router.get('/friends', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
      .populate('friends', 'username avatarUrl')
      .populate('friendRequests', 'username avatarUrl');
    
    if (!user) return res.status(404).json({ message: 'User not found' });
    
    res.json({
      friends: user.friends,
      friendRequests: user.friendRequests
    });
  } catch (error) {
    console.error('Friends fetch error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Send Friend Request
router.post('/friends/request', authMiddleware, async (req, res) => {
  try {
    const { targetUsername } = req.body;
    
    if (req.user.isGuest) return res.status(400).json({ message: 'Guests cannot send friend requests' });
    if (!targetUsername) return res.status(400).json({ message: 'Target username is required' });
    
    const targetUser = await User.findOne({ username: new RegExp(`^${targetUsername}$`, 'i'), isGuest: { $ne: true } });
    if (!targetUser) return res.status(404).json({ message: 'User not found' });
    if (targetUser._id.toString() === req.user.id) return res.status(400).json({ message: 'Cannot send request to yourself' });
    
    const senderUser = await User.findById(req.user.id);
    
    if (targetUser.friends.includes(req.user.id)) return res.status(400).json({ message: 'Already friends' });
    if (targetUser.friendRequests.includes(req.user.id)) return res.status(400).json({ message: 'Request already sent' });
    if (senderUser.friendRequests.includes(targetUser._id)) return res.status(400).json({ message: 'They already sent you a request. Check your requests.' });

    targetUser.friendRequests.push(req.user.id);
    await targetUser.save();
    
    res.json({ message: 'Friend request sent' });
  } catch (error) {
    console.error('Friend request error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Accept Friend Request
router.post('/friends/accept', authMiddleware, async (req, res) => {
  try {
    const { senderId } = req.body;
    
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    
    if (!user.friendRequests.includes(senderId)) {
      return res.status(400).json({ message: 'No request found from this user' });
    }
    
    const sender = await User.findById(senderId);
    if (!sender) return res.status(404).json({ message: 'Sender not found' });
    
    // Add to each other's friends list
    if (!user.friends.includes(senderId)) user.friends.push(senderId);
    if (!sender.friends.includes(user._id)) sender.friends.push(user._id);
    
    // Remove from requests
    user.friendRequests = user.friendRequests.filter(id => id.toString() !== senderId);
    
    await user.save();
    await sender.save();
    
    res.json({ message: 'Friend request accepted' });
  } catch (error) {
    console.error('Accept friend error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Reject Friend Request
router.post('/friends/reject', authMiddleware, async (req, res) => {
  try {
    const { senderId } = req.body;
    
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    
    user.friendRequests = user.friendRequests.filter(id => id.toString() !== senderId);
    await user.save();
    
    res.json({ message: 'Friend request rejected' });
  } catch (error) {
    console.error('Reject friend error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Remove Friend (Unfriend)
router.post('/friends/remove', authMiddleware, async (req, res) => {
  try {
    const { friendId } = req.body;
    if (!friendId) return res.status(400).json({ message: 'Friend ID is required' });

    const user = await User.findById(req.user.id);
    const friend = await User.findById(friendId);

    if (!user || !friend) return res.status(404).json({ message: 'User not found' });

    user.friends = user.friends.filter(id => id.toString() !== friendId);
    friend.friends = friend.friends.filter(id => id.toString() !== req.user.id);

    await user.save();
    await friend.save();

    res.json({ message: 'Friend removed' });
  } catch (error) {
    console.error('Unfriend error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;


