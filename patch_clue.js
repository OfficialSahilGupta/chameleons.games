const fs = require('fs');
const file = 'client/src/modern-girgit/phases/ClueTurnsPhase.tsx';
let content = fs.readFileSync(file, 'utf8');

content = content.replace(/state\.clues\.length/g, '(state.clues || []).length');
content = content.replace(/state\.clues\.map/g, '(state.clues || []).map');
content = content.replace(/state\.players\.find/g, '(state.players || []).find');

fs.writeFileSync(file, content);
