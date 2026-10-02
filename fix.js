const fs = require('fs');
let code = fs.readFileSync('client/src/modern-girgit/ModernGirgitGame.tsx', 'utf8');
const search = '<GirgitScoreboard';
const start = code.indexOf(search);
if (start !== -1) {
  code = code.substring(0, start) + `<GirgitScoreboard
          players={gameState.players}
          girgitIds={gameState.girgitIds}
          currentUserId={currentUserId}
          scoreDeltas={scoreDeltas}
          showDeltas={showDeltas}
          phase={phase}
        />
      </div>
    </div>
  );
}
`;
  fs.writeFileSync('client/src/modern-girgit/ModernGirgitGame.tsx', code);
}
