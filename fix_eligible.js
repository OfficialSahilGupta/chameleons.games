const fs = require('fs');
let code = fs.readFileSync('server/services/GirgitEngine.js', 'utf8');

code = code.replace(
  /    \/\/ 3\. Determine sequential clue order \(all non-spectators\)\n    game\.clueOrder = \[\.\.\.eligible\]\.sort\(\(\) => 0\.5 - Math\.random\(\)\)\.map\(p => p\.id\);/,
  `    // 3. Determine sequential clue order (all non-spectators)
    const activeEligible = game.players.filter(p => !p.isSpectator);
    game.clueOrder = [...activeEligible].sort(() => 0.5 - Math.random()).map(p => p.id);`
);

fs.writeFileSync('server/services/GirgitEngine.js', code);
