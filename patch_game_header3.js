const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, 'client/src/modern-girgit/ModernGirgitGame.tsx');
let content = fs.readFileSync(file, 'utf8');

// Ensure import exists
if (!content.includes('import GirgitCountdownRing')) {
  content = content.replace(
    "import FloatingChat from '../components/FloatingChat';",
    "import FloatingChat from '../components/FloatingChat';\nimport GirgitCountdownRing from './components/GirgitCountdownRing';"
  );
}

const search = `      {/* ── PERSISTENT HEADER ── */}
      <div className="relative z-10 w-full flex items-center justify-between px-3 sm:px-6 py-3 bg-girgit-surface border border-girgit-border rounded-xl backdrop-blur-md">
          <div className="flex items-center gap-3">
            <span className="text-base font-bold tracking-wider text-girgit-text-muted uppercase">
              Round {gameState.currentRoundNumber}
            </span>
            {phase === 'DISCUSSION' && (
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
            )}
          </div>`;

const replace = `      {/* ── PERSISTENT HEADER ── */}
      <div className="relative z-10 w-full flex items-center justify-between px-3 sm:px-6 py-2 sm:py-3 bg-girgit-surface border border-girgit-border rounded-xl backdrop-blur-md shadow-lg">
          <div className="flex items-center gap-3 sm:gap-4">
            <span className="text-sm sm:text-base font-bold tracking-wider text-girgit-text-muted uppercase">
              Round {gameState.currentRoundNumber}
            </span>
            
            {phase === 'DISCUSSION' && (
              <>
                <div className="w-px h-6 bg-girgit-border hidden sm:block mx-1"></div>
                <div className="flex items-center gap-3 bg-girgit-surface-2 px-3 py-1.5 rounded-full border border-girgit-accent/50 shadow-[0_0_15px_var(--girgit-accent-glow)] relative overflow-hidden">
                  <div className="absolute inset-0 bg-girgit-accent/20 animate-pulse mix-blend-overlay"></div>
                  <GirgitCountdownRing seconds={timeLeft} totalSeconds={discussionSeconds} size={36} strokeWidth={4} />
                  <span className="text-xs sm:text-sm font-black text-girgit-accent tracking-[0.2em] uppercase drop-shadow-md z-10">Discussion</span>
                </div>
              </>
            )}
            
            {phase === 'VOTING' && (
              <>
                <div className="w-px h-6 bg-girgit-border hidden sm:block mx-1"></div>
                <div className="flex items-center gap-3 bg-girgit-surface-2 px-3 py-1.5 rounded-full border border-girgit-accent/50 shadow-[0_0_15px_var(--girgit-accent-glow)] relative overflow-hidden">
                  <div className="absolute inset-0 bg-girgit-accent/20 animate-pulse mix-blend-overlay"></div>
                  <GirgitCountdownRing seconds={timeLeft} totalSeconds={votingSeconds} size={36} strokeWidth={4} />
                  <span className="text-xs sm:text-sm font-black text-girgit-accent tracking-[0.2em] uppercase drop-shadow-md z-10">{gameState.isRevote ? 'Revote' : 'Voting'}</span>
                </div>
              </>
            )}
          </div>`;

content = content.replace(search, replace);
fs.writeFileSync(file, content);
console.log('ModernGirgitGame header patched.');
