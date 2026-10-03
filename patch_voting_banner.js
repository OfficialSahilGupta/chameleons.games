const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, 'client/src/modern-girgit/phases/VotingPhase.tsx');
let content = fs.readFileSync(file, 'utf8');

const search = `      {/* ── TOP COUNTDOWN BAR ── */}
      <div className="shrink-0 flex items-center justify-between bg-black/40 border border-girgit-border rounded-xl px-4 py-2 mb-4">
        <div className="flex items-center gap-3">
          <GirgitCountdownRing seconds={timeLeft} totalSeconds={votingSeconds} size={32} strokeWidth={3} />
          <div>
            <p className="text-[9px] text-girgit-accent font-black tracking-[0.4em] uppercase">
              {state.isRevote ? 'Tie Revote' : 'Voting'}
            </p>
            <p className="text-xs text-white/80 font-bold truncate">
              Whose clue was the vaguest?
            </p>
          </div>
        </div>
        
        <div className="text-right">
          <p className="text-[9px] text-girgit-accent font-black tracking-[0.4em] uppercase">Status</p>
          <p className="text-xs text-white font-bold">{votedCount} / {aliveVotersCount} Voted</p>
        </div>
      </div>`;

const replace = `      {/* ── VOTING STATUS BAR ── */}
      <div className="shrink-0 flex items-center justify-between bg-black/40 border border-girgit-border rounded-xl px-4 py-2 mb-4">
        <div className="text-white/80 font-bold text-xs sm:text-sm">
          Whose clue was the vaguest?
        </div>
        <div className="text-right">
          <p className="text-[9px] text-girgit-accent font-black tracking-[0.4em] uppercase">Status</p>
          <p className="text-xs text-white font-bold">{votedCount} / {aliveVotersCount} Voted</p>
        </div>
      </div>`;

content = content.replace(search, replace);

// Remove GirgitCountdownRing import
content = content.replace(/import GirgitCountdownRing from '\.\.\/components\/GirgitCountdownRing';\n/, '');

fs.writeFileSync(file, content);
console.log('VotingPhase banner patched.');
