const fs = require('fs');
const file = 'client/src/modern-girgit/phases/DiscussionPhase.tsx';
let content = fs.readFileSync(file, 'utf8');

content = content.replace(/round\.clues\.map/g, '(round.clues || []).map');
content = content.replace(/state\.players\.find/g, '(state.players || []).find');
content = content.replace(/state\.players\.map/g, '(state.players || []).map');

fs.writeFileSync(file, content);
