import { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { getAvatarUrl } from '../../utils/avatar';
import type { GirgitPublicState } from '../../../shared/girgit';

interface Props {
  state: GirgitPublicState;
  currentUserId: string;
  canControlGame: boolean;
  onPlayAgain: () => void;
}

const MedalIcon = ({ color }: { color: string }) => (
  <svg className="w-full h-full drop-shadow-md" style={{ color }} fill="currentColor" viewBox="0 0 24 24">
    <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" />
  </svg>
);

const RoleIcon = ({ isGirgit }: { isGirgit: boolean }) => (
  isGirgit ? (
    <svg className="w-4 h-4 text-girgit-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
    </svg>
  ) : (
    <svg className="w-4 h-4 text-white/50" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
    </svg>
  )
);

export default function GameOverPhase({
  state,
  currentUserId,
  canControlGame,
  onPlayAgain,
}: Props) {
  const sorted = [...state.players]
    .filter((p) => !p.isSpectator)
    .sort((a, b) => b.score - a.score);

  const winner = sorted[0];
  const amIWinner = winner?.id === currentUserId;

  useEffect(() => {
    if (!winner) return;
    const colors = amIWinner
      ? ['var(--girgit-accent)', "var(--girgit-accent)", "var(--girgit-accent)", "var(--girgit-accent)", '#fbbf24']
      : ['var(--girgit-accent)', "var(--girgit-accent)", "var(--girgit-accent)"];

    const burst = () => {
      confetti({
        particleCount: amIWinner ? 150 : 80,
        spread: 100,
        origin: { y: 0.4, x: 0.5 },
        colors,
        scalar: 1.2,
      });
    };
    burst();
    const t = setTimeout(burst, 600);
    return () => clearTimeout(t);
  }, [amIWinner, winner]);

  const medalColor = (rank: number) => {
    if (rank === 0) return { border: '#fbbf24', bg: 'linear-gradient(180deg, rgba(251,191,36,0.3) 0%, rgba(251,191,36,0.05) 100%)', text: '#fbbf24', fill: '#fbbf24', inset: 'inset 0 2px 15px rgba(251,191,36,0.5)' };
    if (rank === 1) return { border: '#94a3b8', bg: 'linear-gradient(180deg, rgba(148,163,184,0.2) 0%, rgba(148,163,184,0.05) 100%)', text: '#cbd5e1', fill: '#94a3b8', inset: 'inset 0 2px 15px rgba(148,163,184,0.3)' };
    if (rank === 2) return { border: '#d97706', bg: 'linear-gradient(180deg, rgba(217,119,6,0.25) 0%, rgba(217,119,6,0.05) 100%)', text: '#d97706', fill: '#d97706', inset: 'inset 0 2px 15px rgba(217,119,6,0.4)' };
    return { border: 'var(--girgit-accent-glow, rgba(188,166,255,0.35))', bg: 'var(--girgit-accent-glow, rgba(188,166,255,0.35))', text: 'rgba(255,255,255,0.5)', fill: 'transparent', inset: 'none' };
  };

  const remainingPlayers = sorted.slice(3);

  return (
    <div className="flex flex-col h-full overflow-hidden relative">
      {/* ── BACKGROUND AMBIANCE ── */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden flex items-center justify-center opacity-40 mix-blend-screen z-0">
         <div className="absolute w-[800px] h-[800px] bg-girgit-accent rounded-full blur-[150px] opacity-20 animate-pulse duration-[4s]"></div>
         <div className="absolute top-1/4 -left-1/4 w-[600px] h-[600px] bg-yellow-400 rounded-full blur-[150px] opacity-10"></div>
         <div className="absolute bottom-0 w-full h-1/3 bg-gradient-to-t from-black/50 to-transparent"></div>
      </div>

      {/* ── HERO ── */}
      <div className="shrink-0 text-center pt-8 pb-6 relative z-10">
        <p className="text-[10px] text-girgit-accent font-black tracking-[0.4em] uppercase mb-3 drop-shadow-md">
          Modern Edition · Final Results
        </p>
        <h2 className="text-4xl lg:text-5xl font-black text-white tracking-tight drop-shadow-[0_0_20px_rgba(255,255,255,0.2)]">
          Game{' '}
          <span
            className="text-transparent bg-clip-text"
            style={{ backgroundImage: 'linear-gradient(90deg, var(--girgit-accent), var(--girgit-muted))', filter: 'drop-shadow(0 0 10px var(--girgit-accent-glow))' }}
          >
            Over
          </span>
        </h2>
        {winner && (
          <p className="text-base text-white/40 mt-4 flex items-center justify-center gap-2">
            {amIWinner ? (
              <>
                <svg className="w-6 h-6 text-yellow-400 drop-shadow-[0_0_10px_rgba(251,191,36,0.6)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
                </svg>
                <span className="font-bold text-white/80 tracking-wide">You won! Incredible performance!</span>
              </>
            ) : (
              <>
                <div className="w-5 h-5 drop-shadow-[0_0_8px_rgba(251,191,36,0.5)]"><MedalIcon color="#fbbf24" /></div>
                <span className="font-bold text-white/70 tracking-wide"><span className="text-white">{winner.username}</span> takes the top spot!</span>
              </>
            )}
          </p>
        )}
      </div>

      {/* ── 2 COLUMN LAYOUT ── */}
      <div className="flex-1 min-h-0 w-full max-w-5xl mx-auto px-4 lg:px-12 flex flex-col lg:flex-row items-center justify-center gap-12 lg:gap-24 pb-8 relative z-10">
        
        {/* LEFT COLUMN: PODIUM */}
        <div className="w-full max-w-md lg:w-1/2 flex flex-col items-center justify-end shrink-0 h-64 lg:h-80">
          {sorted.length >= 1 && (
            <div className="flex items-end justify-center w-full gap-4">
              {/* 2nd place */}
              {sorted[1] && (
                <div className="flex flex-col items-center gap-3 w-1/3 animate-[fade-up_0.6s_ease-out_0.2s_both]">
                  <img
                    src={getAvatarUrl(sorted[1].avatarUrl) || `https://api.dicebear.com/7.x/avataaars/svg?seed=${sorted[1].username}`}
                    alt={sorted[1].username}
                    className="w-14 h-14 lg:w-16 lg:h-16 rounded-full border-4 shadow-lg ring-4 ring-black/20"
                    style={{ borderColor: 'var(--girgit-text-muted)' }}
                  />
                  <span className="text-xs font-black text-white/80 truncate max-w-full px-1 tracking-wider drop-shadow-md">{sorted[1].username}</span>
                  <div
                    className="w-full rounded-t-2xl flex flex-col items-center justify-center border-t-2 border-x-2 backdrop-blur-md"
                    style={{ height: '100px', background: medalColor(1).bg, borderColor: medalColor(1).border, boxShadow: medalColor(1).inset }}
                  >
                    <div className="w-8 h-8 drop-shadow-[0_0_10px_rgba(255,255,255,0.3)]"><MedalIcon color={medalColor(1).fill} /></div>
                    <span className="text-[10px] font-black mt-2 tracking-widest drop-shadow-md" style={{ color: medalColor(1).text }}>
                      {sorted[1].score} pts
                    </span>
                  </div>
                </div>
              )}
              {/* 1st place */}
              <div className="flex flex-col items-center gap-3 w-1/3 z-20 animate-[fade-up_0.6s_ease-out_0s_both]">
                <div className="relative">
                  <div className="absolute inset-0 rounded-full animate-ping opacity-30" style={{ background: '#fbbf24' }}></div>
                  <img
                    src={getAvatarUrl(winner?.avatarUrl) || `https://api.dicebear.com/7.x/avataaars/svg?seed=${winner?.username}`}
                    alt={winner?.username}
                    className="w-20 h-20 lg:w-24 lg:h-24 rounded-full border-4 relative z-10"
                    style={{ borderColor: '#fbbf24', boxShadow: '0 0 40px rgba(251,191,36,0.6)' }}
                  />
                  <div className="absolute -top-6 left-1/2 -translate-x-1/2 w-8 h-8 text-yellow-400 drop-shadow-[0_0_20px_rgba(251,191,36,1)] z-20">
                    <svg fill="currentColor" viewBox="0 0 24 24"><path d="M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5zm14 3c0 .6-.4 1-1 1H6c-.6 0-1-.4-1-1v-1h14v1z"/></svg>
                  </div>
                </div>
                <span className="text-sm font-black text-white truncate max-w-full px-1 tracking-wider drop-shadow-lg">{winner?.username}</span>
                <div
                  className="w-full rounded-t-2xl flex flex-col items-center pt-6 border-t-2 border-x-2 backdrop-blur-md"
                  style={{ height: '140px', background: medalColor(0).bg, borderColor: medalColor(0).border, boxShadow: `0 -10px 40px rgba(251,191,36,0.15), ${medalColor(0).inset}` }}
                >
                  <div className="w-10 h-10 drop-shadow-[0_0_20px_rgba(251,191,36,0.8)]"><MedalIcon color={medalColor(0).fill} /></div>
                  <span className="text-xs font-black mt-2 tracking-widest drop-shadow-md" style={{ color: medalColor(0).text }}>
                    {winner?.score} pts
                  </span>
                </div>
              </div>
              {/* 3rd place */}
              {sorted[2] && (
                <div className="flex flex-col items-center gap-3 w-1/3 animate-[fade-up_0.6s_ease-out_0.4s_both]">
                  <img
                    src={getAvatarUrl(sorted[2].avatarUrl) || `https://api.dicebear.com/7.x/avataaars/svg?seed=${sorted[2].username}`}
                    alt={sorted[2].username}
                    className="w-12 h-12 lg:w-14 lg:h-14 rounded-full border-4 shadow-lg ring-4 ring-black/20"
                    style={{ borderColor: '#d97706' }}
                  />
                  <span className="text-xs font-black text-white/80 truncate max-w-full px-1 tracking-wider drop-shadow-md">{sorted[2].username}</span>
                  <div
                    className="w-full rounded-t-2xl flex flex-col items-center justify-center border-t-2 border-x-2 backdrop-blur-md"
                    style={{ height: '70px', background: medalColor(2).bg, borderColor: medalColor(2).border, boxShadow: medalColor(2).inset }}
                  >
                    <div className="w-7 h-7 drop-shadow-[0_0_10px_rgba(217,119,6,0.4)]"><MedalIcon color={medalColor(2).fill} /></div>
                    <span className="text-[10px] font-black mt-2 tracking-widest drop-shadow-md" style={{ color: medalColor(2).text }}>
                      {sorted[2].score} pts
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: REMAINING PLAYERS */}
        <div className="w-full max-w-md lg:w-1/2 flex flex-col min-h-0 h-full max-h-[400px] bg-black/30 backdrop-blur-2xl border border-white/10 rounded-3xl p-5 lg:p-7 shadow-[0_0_40px_rgba(0,0,0,0.5)] relative z-10 animate-[fade-in_1s_ease-out_0.8s_both]">
          <div className="flex items-center gap-3 mb-5 shrink-0 justify-center lg:justify-start">
             <div className="w-8 h-[2px] bg-girgit-accent/50 rounded-full"></div>
             <p className="text-[10px] text-white/50 font-black tracking-[0.35em] uppercase">
               Remaining Standings
             </p>
             <div className="w-8 h-[2px] bg-girgit-accent/50 rounded-full"></div>
          </div>
          
          <div className="flex-1 overflow-y-auto pr-2 space-y-3 custom-scrollbar">
            {remainingPlayers.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-white/20 italic font-bold tracking-widest text-sm border-2 border-dashed border-white/5 rounded-2xl p-6">
                No other players
              </div>
            ) : (
              remainingPlayers.map((p, i) => {
                const globalRank = i + 3; // Since they are sorted.slice(3), their rank is i + 3 (0-indexed array, so rank is index + 1)
                const isSelf = p.id === currentUserId;
                const isGirgit = state.girgitIds.includes(p.id);
                const colors = medalColor(globalRank);
                const ava = getAvatarUrl(p.avatarUrl) || `https://api.dicebear.com/7.x/avataaars/svg?seed=${p.username}`;
                return (
                  <div
                    key={p.id}
                    className="flex items-center gap-4 px-5 py-3.5 rounded-2xl border transition-all hover:scale-[1.01] hover:bg-white/5 group"
                    style={{
                      background: isSelf ? 'var(--girgit-surface-2)' : 'rgba(255,255,255,0.02)',
                      borderColor: isSelf ? 'var(--girgit-accent)' : 'rgba(255,255,255,0.05)',
                      boxShadow: isSelf ? '0 0 20px var(--girgit-accent-glow, rgba(188,166,255,0.15))' : 'none'
                    }}
                  >
                    <span className="shrink-0 flex items-center justify-center w-6">
                      <span className="text-sm font-black text-white/30 tracking-widest group-hover:text-white/50 transition-colors">#{globalRank + 1}</span>
                    </span>
                    <img src={ava} alt="" className="w-10 h-10 rounded-full shrink-0 ring-2 ring-white/10 group-hover:ring-white/20 transition-all" />
                    <span className="flex-1 text-sm font-black text-white/90 truncate tracking-wider drop-shadow-md">
                      {p.username}{isSelf && <span className="text-girgit-accent ml-2 text-[10px] tracking-widest uppercase opacity-80">(you)</span>}
                    </span>
                    <span className="shrink-0 opacity-80 w-5 h-5 flex items-center justify-center" title={isGirgit ? "Girgit" : "Agent"}>
                      <RoleIcon isGirgit={isGirgit} />
                    </span>
                    <span className="text-base font-black font-mono shrink-0 ml-4 tracking-widest" style={{ color: isSelf ? 'var(--girgit-accent)' : colors.text }}>
                      {p.score}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* ── CTA ── */}
      {canControlGame && (
        <div className="shrink-0 w-full max-w-md mx-auto px-4 pb-6 z-10">
          <button
            onClick={onPlayAgain}
            className="w-full flex items-center justify-center gap-3 py-4 rounded-2xl font-black text-base tracking-[0.2em] uppercase transition-all hover:scale-[1.02] active:scale-[0.98]"
            style={{
              background: 'linear-gradient(135deg, var(--girgit-muted, #594D99), var(--girgit-accent, #BCA6FF))',
              boxShadow: '0 0 40px var(--girgit-accent-glow, rgba(188,166,255,0.4))',
              color: 'white',
            }}
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Play Again
          </button>
        </div>
      )}
    </div>
  );
}
