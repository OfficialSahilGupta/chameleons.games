interface LeaderboardsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function LeaderboardsModal({ isOpen, onClose }: LeaderboardsModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 fade-up">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-2xl bg-slate-900 border border-green-500/30 rounded-2xl shadow-[0_0_50px_rgba(34,197,94,0.15)] overflow-hidden flex flex-col max-h-[85vh]">
        <div className="p-6 border-b border-white/10 flex justify-between items-center bg-slate-950/50">
          <h2 className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-emerald-600 tracking-wide">
            GLOBAL LEADERBOARDS
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-6 space-y-4 no-scrollbar">
          {/* Mock Leaderboard Data */}
          {[
            { rank: 1, name: 'Phantom', score: 1420, wins: 89, color: 'text-yellow-400', bg: 'bg-yellow-400/10' },
            { rank: 2, name: 'Cipher', score: 1380, wins: 76, color: 'text-gray-300', bg: 'bg-gray-300/10' },
            { rank: 3, name: 'Ghost', score: 1250, wins: 65, color: 'text-amber-600', bg: 'bg-amber-600/10' },
            { rank: 4, name: 'Ninja', score: 1100, wins: 54, color: 'text-gray-400', bg: 'bg-white/5' },
            { rank: 5, name: 'Specter', score: 980, wins: 41, color: 'text-gray-400', bg: 'bg-white/5' },
          ].map(player => (
            <div key={player.rank} className={`flex items-center justify-between p-4 rounded-xl border border-white/5 ${player.bg}`}>
              <div className="flex items-center gap-4">
                <div className={`w-8 text-center font-black text-xl ${player.color}`}>
                  #{player.rank}
                </div>
                <div className="font-bold text-lg text-white">{player.name}</div>
              </div>
              <div className="flex items-center gap-6 text-sm font-bold">
                <div className="flex flex-col items-end">
                  <span className="text-gray-500 uppercase text-[10px] tracking-widest">Score</span>
                  <span className="text-green-400">{player.score}</span>
                </div>
                <div className="flex flex-col items-end">
                  <span className="text-gray-500 uppercase text-[10px] tracking-widest">Wins</span>
                  <span className="text-white">{player.wins}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
