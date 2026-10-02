const fs = require('fs');
let code = fs.readFileSync('client/src/modern-girgit/ModernGirgitGame.tsx', 'utf8');

code = code.replace(
  /    submitDiscussionReady,\n    callVote,/,
  `    submitDiscussionReady,
    submitGirgitGuess,
    callVote,`
);

code = code.replace(
  /        \{phase === 'ELIMINATION' && \([\s\S]*?\)\} \/\* TODO \*\//,
  `        {phase === 'ELIMINATION' && (
          <EliminationPhase
            state={gameState}
            reveal={myReveal}
            currentUserId={currentUserId}
            onNextRound={nextRound}
            canControlGame={canControlGame}
            submitGirgitGuess={submitGirgitGuess}
          />
        )}`
);

fs.writeFileSync('client/src/modern-girgit/ModernGirgitGame.tsx', code);
