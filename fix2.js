const fs = require('fs');
let code = fs.readFileSync('client/src/modern-girgit/ModernGirgitGame.tsx', 'utf8');
const lines = code.split('\n');
const start = lines.findIndex(l => l.includes('<GirgitScoreboard'));
const keepLines = lines.slice(0, start);
const newEnding = `
        <GirgitScoreboard
          players={gameState.players}
          girgitIds={gameState.girgitIds}
          currentUserId={currentUserId}
          scoreDeltas={scoreDeltas}
          showDeltas={showDeltas}
          phase={phase}
        />
      </div>
    </div>
  </div>
  );
}
`;
fs.writeFileSync('client/src/modern-girgit/ModernGirgitGame.tsx', keepLines.join('\n') + newEnding);
