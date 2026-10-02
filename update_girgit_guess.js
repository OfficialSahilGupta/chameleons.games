const fs = require('fs');
let code = fs.readFileSync('server/services/GirgitEngine.js', 'utf8');

code = code.replace(
  /  handleClueReaction\(roomCode, userId, clueUserId, reactionType\) \{/,
  `  handleGirgitGuess(roomCode, userId, guessedWord) {
    const game = GIRGIT_GAMES.get(roomCode);
    if (!game || game.phase !== 'ELIMINATION') return;
    
    // Only the caught Girgit can guess
    if (game.lastEliminatedId !== userId) return;
    
    // Check if correct
    const isCorrect = guessedWord.toLowerCase().trim() === game.secretWord.toLowerCase().trim();
    if (isCorrect) {
      game.winner = 'girgits';
      chatService.addSystemMessage(roomCode, \`🎯 The Girgit guessed the secret word correctly! Girgits win!\`);
      this.endGame(roomCode);
    } else {
      chatService.addSystemMessage(roomCode, \`❌ The Girgit guessed incorrectly!\`);
      this.nextRound(roomCode);
    }
  }

  handleClueReaction(roomCode, userId, clueUserId, reactionType) {`
);

fs.writeFileSync('server/services/GirgitEngine.js', code);
