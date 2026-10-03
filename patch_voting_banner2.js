const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, 'client/src/modern-girgit/phases/VotingPhase.tsx');
let content = fs.readFileSync(file, 'utf8');

const search = `      {/* ── VOTING STATUS BAR ── */}
      <div className="shrink-0 flex items-center justify-between bg-black/40 border border-girgit-border rounded-xl px-4 py-2 mb-4">
        <div className="text-white/80 font-bold text-xs sm:text-sm">
          Whose clue was the vaguest?
        </div>
        <div className="text-right">
          <p className="text-[9px] text-girgit-accent font-black tracking-[0.4em] uppercase">Status</p>
          <p className="text-xs text-white font-bold">{votedCount} / {aliveVotersCount} Voted</p>
        </div>
      </div>`;

const replace = `      {/* ── HIGHLIGHTED TIMER & VOTING STATUS ── */}
      <div className="shrink-0 relative overflow-hidden rounded-2xl border border-girgit-accent/30 bg-gradient-to-r from-girgit-surface-2 to-girgit-surface p-4 mb-4 shadow-[0_0_20px_var(--girgit-accent-glow)] flex flex-col sm:flex-row items-center justify-between gap-4">
        {/* Glow backdrop */}
        <div className="absolute inset-0 bg-girgit-accent/10 animate-pulse mix-blend-overlay pointer-events-none"></div>
        
        <div className="relative z-10 flex items-center gap-4 w-full sm:w-auto">
          <div className="relative shadow-[0_0_15px_var(--girgit-accent-glow)] rounded-full shrink-0">
            <GirgitCountdownRing seconds={timeLeft} totalSeconds={votingSeconds} size={64} strokeWidth={4} />
          </div>
          <div>
            <p className="text-xs sm:text-sm text-girgit-accent font-black tracking-[0.3em] uppercase drop-shadow-md">
              {state.isRevote ? 'Tie Revote' : 'Voting'}
            </p>
            <p className="text-sm sm:text-base text-white font-bold mt-0.5 drop-shadow-md">
              Whose clue was the vaguest?
            </p>
          </div>
        </div>
        
        <div className="relative z-10 sm:text-right shrink-0 bg-black/40 px-4 py-2 rounded-xl border border-white/10 w-full sm:w-auto flex justify-between sm:block">
          <p className="text-[9px] sm:text-[10px] text-girgit-accent font-black tracking-[0.4em] uppercase">Status</p>
          <p className="text-sm sm:text-base text-white font-black">{votedCount} / {aliveVotersCount} Voted</p>
        </div>
      </div>`;

content = content.replace(search, replace);

if (!content.includes('import GirgitCountdownRing')) {
  content = content.replace(
    "import { getAvatarUrl, getDefaultAvatarUrl } from '../../utils/avatar';",
    "import { getAvatarUrl, getDefaultAvatarUrl } from '../../utils/avatar';\nimport GirgitCountdownRing from '../components/GirgitCountdownRing';"
  );
}

fs.writeFileSync(file, content);
console.log('VotingPhase banner patched.');
