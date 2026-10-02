const fs = require('fs');
let code = fs.readFileSync('server/routes/user.js', 'utf8');

const newRoute = `
// Set Avatar URL (for preset selection)
router.put('/avatar-url', authMiddleware, async (req, res) => {
  try {
    const { avatarUrl } = req.body;
    if (!avatarUrl || typeof avatarUrl !== 'string') {
      return res.status(400).json({ message: 'avatarUrl is required' });
    }
    
    // basic validation to ensure it's a dicebear url or something safe
    if (!avatarUrl.startsWith('https://api.dicebear.com/')) {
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
`;

code = code.replace('// Remove Avatar', newRoute);
fs.writeFileSync('server/routes/user.js', code);
console.log('patched backend');
