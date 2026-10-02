const fs = require('fs');
let code = fs.readFileSync('server/services/GirgitEngine.js', 'utf8');

code = code.replace(
  /    if \(isCorrect\) \{[\s\S]*?this\.nextRound\(roomCode\);\n    \}/,
  `    if (isCorrect) {
      game.winner = 'girgits';
      chatService.addSystemMessage(roomCode, \`🎯 The Girgit guessed the secret word correctly! Girgits win!\`);
      this.endGame(roomCode);
    } else {
      if (guessedWord === '__SKIP__') {
        chatService.addSystemMessage(roomCode, \`🏃‍♂️ The Girgit couldn't figure out the word!\`);
      } else {
        chatService.addSystemMessage(roomCode, \`❌ The Girgit guessed incorrectly (\${guessedWord})!\`);
      }
      this.nextRound(roomCode);
    }`
);

fs.writeFileSync('server/services/GirgitEngine.js', code);
