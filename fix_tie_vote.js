const fs = require('fs');
let code = fs.readFileSync('server/services/GirgitEngine.js', 'utf8');

code = code.replace(
  /    if \(isTie || !eliminatedId\) \{[\s\S]*?return;\n    \}/,
  `    if (isTie || !eliminatedId) {
      if (game.settings.tieVote === 'revote' && !game.isRevote) {
        game.isRevote = true;
        game.votes = [];
        chatService.addSystemMessage(roomCode, \`⚖️ The vote was a tie! 15 second revote starting now!\`);
        const duration = 15000;
        const endsAt = Date.now() + duration;
        game.deadlineTs = endsAt;
        this.broadcastState(roomCode, game, { endsAt, deadlineTs: endsAt });
        game.timerTimeout = setTimeout(() => this.endVoting(roomCode), duration);
        return;
      } else {
        game.isRevote = false;
        chatService.addSystemMessage(roomCode, \`🤝 The vote ended in a tie! No one is eliminated this round.\`);
        this.endRound(roomCode, null);
        return;
      }
    }`
);

fs.writeFileSync('server/services/GirgitEngine.js', code);
