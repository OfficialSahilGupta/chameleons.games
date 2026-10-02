const fs = require('fs');
let code = fs.readFileSync('server/services/GirgitEngine.js', 'utf8');

code = code.replace(
  /  nextRound\(roomCode\) \{[\s\S]*?this\.startRound\(roomCode\);\n    \}\n  \}/,
  `  nextRound(roomCode) {
    const game = GIRGIT_GAMES.get(roomCode);
    if (!game || game.phase !== 'ELIMINATION') return;

    // Determine win condition
    const eliminatedSet = new Set(game.pastRounds.map(r => r.eliminatedId).filter(Boolean));
    if (game.lastEliminatedId) eliminatedSet.add(game.lastEliminatedId);
    
    const alivePlayers = game.players.filter(p => !p.isSpectator && !eliminatedSet.has(p.id));
    const aliveGirgits = alivePlayers.filter(p => game.girgitIds.includes(p.id)).length;
    const aliveAgents = alivePlayers.length - aliveGirgits;

    if (aliveGirgits === 0) {
      game.winner = 'agents';
      this.endGame(roomCode);
    } else if (aliveGirgits >= aliveAgents) {
      game.winner = 'girgits';
      this.endGame(roomCode);
    } else if (game.currentRoundNumber >= game.settings.roundCount) {
      game.winner = 'girgits'; // Survived all rounds
      this.endGame(roomCode);
    } else {
      game.currentRoundNumber++;
      this.startRound(roomCode);
    }
  }`
);

fs.writeFileSync('server/services/GirgitEngine.js', code);
