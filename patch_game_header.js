const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, 'client/src/modern-girgit/ModernGirgitGame.tsx');
let content = fs.readFileSync(file, 'utf8');

const search = `            {phase === 'DISCUSSION' && (
              <>
                <div className="w-px h-5 bg-girgit-border hidden sm:block mx-1"></div>
                <div className="flex items-center gap-2 bg-girgit-surface-2 px-2 py-1 rounded-lg border border-girgit-border">
                  <GirgitCountdownRing seconds={timeLeft} totalSeconds={discussionSeconds} size={20} strokeWidth={2.5} />
                  <span className="text-[10px] font-black text-girgit-accent tracking-[0.2em] uppercase">Discussion</span>
                </div>
              </>
            )}
            {phase === 'VOTING' && (
              <>
                <div className="w-px h-5 bg-girgit-border hidden sm:block mx-1"></div>
                <div className="flex items-center gap-2 bg-girgit-surface-2 px-2 py-1 rounded-lg border border-girgit-border">
                  <GirgitCountdownRing seconds={timeLeft} totalSeconds={votingSeconds} size={20} strokeWidth={2.5} />
                  <span className="text-[10px] font-black text-girgit-accent tracking-[0.2em] uppercase">{gameState.isRevote ? 'Revote' : 'Voting'}</span>
                </div>
              </>
            )}`;

const replace = `            {phase === 'DISCUSSION' && (
              <>
                <div className="w-px h-5 bg-girgit-border hidden sm:block mx-1"></div>
                <div className="flex items-center gap-2 px-2 py-1">
                  <span className="text-[10px] font-black text-girgit-accent tracking-[0.2em] uppercase">Discussion</span>
                </div>
              </>
            )}
            {phase === 'VOTING' && (
              <>
                <div className="w-px h-5 bg-girgit-border hidden sm:block mx-1"></div>
                <div className="flex items-center gap-2 px-2 py-1">
                  <span className="text-[10px] font-black text-girgit-accent tracking-[0.2em] uppercase">{gameState.isRevote ? 'Revote' : 'Voting'}</span>
                </div>
              </>
            )}`;

content = content.replace(search, replace);

fs.writeFileSync(file, content);
console.log('ModernGirgitGame header patched.');
