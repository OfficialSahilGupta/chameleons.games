import PageLayout from '../components/PageLayout';

export default function Leaderboards() {
  return (
    <PageLayout title="Global Leaderboards">
      <div className="bg-slate-900 border border-green-500/30 rounded-3xl shadow-[0_0_50px_rgba(34,197,94,0.1)] p-6 md:p-10 space-y-4">
        {[
          { rank: 1, name: 'Phantom', score: 1420, wins: 89, color: 'text-yellow-400', bg: 'bg-yellow-400/10' },
          { rank: 2, name: 'Cipher', score: 1380, wins: 76, color: 'text-gray-300', bg: 'bg-gray-300/10' },
          { rank: 3, name: 'Ghost', score: 1250, wins: 65, color: 'text-amber-600', bg: 'bg-amber-600/10' },
          { rank: 4, name: 'Ninja', score: 1100, wins: 54, color: 'text-gray-400', bg: 'bg-white/5' },
          { rank: 5, name: 'Specter', score: 980, wins: 41, color: 'text-gray-400', bg: 'bg-white/5' },
        ].map(player => (
          <div key={player.rank} className={`flex items-center justify-between p-5 md:p-6 rounded-2xl border border-white/5 ${player.bg}`}>
            <div className="flex items-center gap-6">
              <div className={`w-10 text-center font-black text-2xl md:text-3xl ${player.color}`}>
                #{player.rank}
              </div>
              <div className="font-bold text-xl md:text-2xl text-white">{player.name}</div>
            </div>
            <div className="flex items-center gap-8 text-base md:text-lg font-bold">
              <div className="flex flex-col items-end">
                <span className="text-gray-500 uppercase text-[10px] md:text-xs tracking-widest">Score</span>
                <span className="text-green-400">{player.score}</span>
              </div>
              <div className="flex flex-col items-end">
                <span className="text-gray-500 uppercase text-[10px] md:text-xs tracking-widest">Wins</span>
                <span className="text-white">{player.wins}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </PageLayout>
  );
}
