const fs = require('fs');
let code = fs.readFileSync('server/services/GirgitEngine.js', 'utf8');

code = code.replace(
  /const activeEligible = game\.players\.filter\(p => !p\.isSpectator\);/,
  `const eliminatedSet = new Set(game.pastRounds.map(r => r.eliminatedId).filter(Boolean));
    const activeEligible = game.players.filter(p => !p.isSpectator && !eliminatedSet.has(p.id));`
);

fs.writeFileSync('server/services/GirgitEngine.js', code);
