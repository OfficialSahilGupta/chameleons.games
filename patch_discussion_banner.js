const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, 'client/src/modern-girgit/phases/DiscussionPhase.tsx');
let content = fs.readFileSync(file, 'utf8');

// Replace TOP COUNTDOWN BAR
const search = `      {/* ── TOP COUNTDOWN BAR ── */}
      <div className="shrink-0 flex items-center justify-between bg-black/40 border border-girgit-border rounded-xl px-4 py-2 mb-4">
        <div className="flex items-center gap-3">
          <GirgitCountdownRing seconds={timeLeft} totalSeconds={discussionSeconds} size={32} strokeWidth={3} />
          <div>
            <p className="text-[9px] text-girgit-accent font-black tracking-[0.4em] uppercase">
              Discussion
            </p>
            <p className="text-xs text-white/80 font-bold truncate">
              {isUrgent ? <span className="text-orange-400 animate-pulse">Voting soon!</span> : 'Debate and find the Girgit'}
            </p>
          </div>
        </div>
        
        {/* Mobile View Clues Toggle */}
        <button 
          className="lg:hidden px-3 py-1.5 rounded-lg border border-girgit-border bg-girgit-surface-2/50 text-girgit-text text-xs font-semibold"
          onClick={() => setShowMobileClueBoard(true)}
        >
          View Clues
        </button>
      </div>`;

const replace = `      {/* ── MOBILE ACTIONS ── */}
      <div className="lg:hidden shrink-0 flex items-center justify-end mb-4">
        <button 
          className="px-3 py-1.5 rounded-lg border border-girgit-border bg-girgit-surface-2/50 text-girgit-text text-xs font-semibold"
          onClick={() => setShowMobileClueBoard(true)}
        >
          View Clues
        </button>
      </div>`;

content = content.replace(search, replace);

// Remove unused import if needed, but it might be used elsewhere. Let's just remove it if it's there.
content = content.replace(/import GirgitCountdownRing from '\.\.\/components\/GirgitCountdownRing';\n/, '');

fs.writeFileSync(file, content);
console.log('DiscussionPhase banner patched.');
