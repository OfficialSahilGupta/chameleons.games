const fs = require('fs');

let code = fs.readFileSync('client/src/modern-girgit/ModernGirgitLobby.tsx', 'utf8');

// Fix isHost
code = code.replace(
  'const isHost = String(room.hostId._id || room.hostId) === String(currentUserId);',
  'const isHost = String(room.hostId._id || room.hostId) === String(currentUserId) || (room.coHosts && room.coHosts.some((h: any) => String(h._id || h) === String(currentUserId)));'
);

// Fix isPlayerHost
code = code.replace(
  'const isPlayerHost = String(p.userId._id) === String(room.hostId._id || room.hostId);',
  'const isPlayerHost = String(p.userId._id) === String(room.hostId._id || room.hostId) || (room.coHosts && room.coHosts.some((h: any) => String(h._id || h) === String(p.userId._id)));'
);

fs.writeFileSync('client/src/modern-girgit/ModernGirgitLobby.tsx', code);
console.log("Done");
