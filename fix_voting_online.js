const fs = require('fs');
let code = fs.readFileSync('server/services/GirgitEngine.js', 'utf8');

code = code.replace(
  /const online = game\.players\.filter\(p => p\.isOnline !== false && !p\.isSpectator\);/,
  `const eliminatedSet = new Set(game.pastRounds.map(r => r.eliminatedId).filter(Boolean));
    const online = game.players.filter(p => p.isOnline !== false && !p.isSpectator && !eliminatedSet.has(p.id));`
);

fs.writeFileSync('server/services/GirgitEngine.js', code);
