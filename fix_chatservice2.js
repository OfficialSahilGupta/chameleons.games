const fs = require('fs');
let code = fs.readFileSync('server/services/ChatService.js', 'utf8');

code = code.replace(
  /this\.io\.to\(\`room:\$\{roomCode\}\`\)\.emit\('chat:message',/g,
  "this.io.to(`room:${roomCode}`).emit(type === 'ghost' ? 'ghost:message' : 'chat:message',"
);

code = code.replace(
  /this\.io\.to\(\`room:\$\{roomCode\}\`\)\.emit\('chat:reactionUpdated',/g,
  "this.io.to(`room:${roomCode}`).emit(msg.type === 'ghost' ? 'ghost:reactionUpdated' : 'chat:reactionUpdated',"
);

fs.writeFileSync('server/services/ChatService.js', code);
