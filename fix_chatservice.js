const fs = require('fs');
let code = fs.readFileSync('server/services/ChatService.js', 'utf8');

code = code.replace(
  /async getHistory\(roomCode\) \{[\s\S]*?return ChatMessage\.find\(\{ roomId: room\._id \}\)[\s\S]*?\.lean\(\);\n  \}/,
  `async getHistory(roomCode, isGhost = false) {
    const room = await Room.findOne({ code: roomCode });
    if (!room) return [];
    
    const query = { roomId: room._id };
    if (isGhost) {
      query.type = 'ghost';
    } else {
      query.type = { $ne: 'ghost' };
    }
    
    return ChatMessage.find(query)
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();
  }`
);
fs.writeFileSync('server/services/ChatService.js', code);
