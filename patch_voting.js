const fs = require('fs');
const file = 'client/src/modern-girgit/phases/VotingPhase.tsx';
let content = fs.readFileSync(file, 'utf8');

content = content.replace(/state\.clues\.find/g, '(state.clues || []).find');
content = content.replace(/state\.players\.find/g, '(state.players || []).find');
content = content.replace(/state\.players\.filter/g, '(state.players || []).filter');
content = content.replace(/state\.votes\.filter/g, '(state.votes || []).filter');
content = content.replace(/state\.votes\.length/g, '(state.votes || []).length');

fs.writeFileSync(file, content);
