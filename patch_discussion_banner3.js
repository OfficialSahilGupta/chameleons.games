const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, 'client/src/modern-girgit/phases/DiscussionPhase.tsx');
let content = fs.readFileSync(file, 'utf8');

const search = `      {/* ── HIGHLIGHTED TIMER & ACTIONS ── */}
      <div className="shrink-0 relative overflow-hidden rounded-2xl border border-girgit-accent/30 bg-gradient-to-r from-girgit-surface-2 to-girgit-surface p-4 mb-4 shadow-[0_0_20px_var(--girgit-accent-glow)]">
        {/* Glow backdrop */}
        <div className="absolute inset-0 bg-girgit-accent/10 animate-pulse mix-blend-overlay"></div>
        
        <div className="relative z-10 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="relative shadow-[0_0_15px_var(--girgit-accent-glow)] rounded-full">
              <GirgitCountdownRing seconds={timeLeft} totalSeconds={discussionSeconds} size={64} strokeWidth={4} />
            </div>
            <div>
              <p className="text-xs sm:text-sm text-girgit-accent font-black tracking-[0.3em] uppercase drop-shadow-md">
                Discussion
              </p>
              <p className="text-sm sm:text-base text-white font-bold mt-0.5 drop-shadow-md">
                {isUrgent ? <span className="text-orange-400 animate-pulse font-black">Voting starts soon! Wrap it up!</span> : 'Debate and find the Girgit'}
              </p>
            </div>
          </div>
          
          {/* Mobile View Clues Toggle */}
          <button 
            className="lg:hidden shrink-0 px-4 py-2 rounded-xl border-2 border-girgit-accent bg-girgit-bg shadow-md text-girgit-text text-sm font-black tracking-widest uppercase transition-transform active:scale-95"
            onClick={() => setShowMobileClueBoard(true)}
          >
            View Clues
          </button>
        </div>
      </div>`;

const replace = `      {/* ── MOBILE ACTIONS ── */}
      <div className="lg:hidden shrink-0 flex items-center justify-end mb-4">
        <button 
          className="px-3 py-1.5 rounded-xl border-2 border-girgit-accent bg-girgit-surface-2 shadow-[0_0_10px_var(--girgit-accent-glow)] text-girgit-text text-xs font-black tracking-widest uppercase"
          onClick={() => setShowMobileClueBoard(true)}
        >
          View Clues
        </button>
      </div>`;

content = content.replace(search, replace);

// Remove unused import
content = content.replace(/import GirgitCountdownRing from '\.\.\/components\/GirgitCountdownRing';\n/, '');

fs.writeFileSync(file, content);
console.log('DiscussionPhase banner patched.');
