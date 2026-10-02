const fs = require('fs');
let code = fs.readFileSync('server/services/GirgitEngine.js', 'utf8');

const startRoundFind = `    // 1. Pick category & words`;
const startRoundReplace = `    if (game.currentRoundNumber === 1) {
      // 1. Pick category & words`;

const endRoleFind = `    game.agentIds = agents.map(p => p.id);`;
const endRoleReplace = `    game.agentIds = agents.map(p => p.id);
    }`;

code = code.replace(startRoundFind, startRoundReplace);
code = code.replace(endRoleFind, endRoleReplace);

fs.writeFileSync('server/services/GirgitEngine.js', code);
