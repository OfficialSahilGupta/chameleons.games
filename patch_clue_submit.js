const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, 'server/services/GirgitEngine.js');
let content = fs.readFileSync(file, 'utf8');

const search = `    game.clues.push({ userId, text, submittedAt: new Date() });
    
    this.io.to(\`room:\${roomCode}\`).emit('girgit:clue_submitted', { userId, text });
    
    if (game.timerTimeout) clearTimeout(game.timerTimeout);
    game.currentClueIndex++;
    this.broadcastState(roomCode, game);
    this._advanceClue(roomCode);`;

const replace = `    game.clues.push({ userId, text, submittedAt: new Date() });
    
    this.io.to(\`room:\${roomCode}\`).emit('girgit:clue_submitted', { userId, text });
    
    if (game.timerTimeout) clearTimeout(game.timerTimeout);
    game.currentClueIndex++;

    // NEW MECHANIC: If the Girgit submits the exact secret word as their clue, they immediately win!
    const isGirgit = game.girgitIds && game.girgitIds.includes(userId);
    const isSecretWordMatch = text.trim().toLowerCase() === game.secretWord.trim().toLowerCase();
    
    if (isGirgit && isSecretWordMatch) {
      game.winner = 'girgits';
      
      const chatService = require('./ChatService');
      chatService.addSystemMessage(roomCode, \`🎯 🤯 WOW! The Girgit guessed the exact secret word ("\${game.secretWord}") directly as their clue! The Girgits instantly win!\`);
      
      this.broadcastState(roomCode, game);
      this.endGame(roomCode);
      return;
    }

    this.broadcastState(roomCode, game);
    this._advanceClue(roomCode);`;

content = content.replace(search, replace);

fs.writeFileSync(file, content);
console.log('handleClueSubmit patched.');
