/**
 * GameOverPhase.tsx — Final results screen after all rounds complete.
 * Shows podium-style leaderboard with confetti for the winner.
 */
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
        particleCount: amIWinner ? 120 : 60,
        spread: 80,
        origin: { y: 0.5, x: 0.5 },
        colors,
        scalar: 1.2,
      });
    };
    burst();
    const t = setTimeout(burst, 600);
    return () => clearTimeout(t);
  }, [amIWinner, winner]);

  const medalColor = (rank: number) => {
    if (rank === 0) return { border: '#fbbf24', bg: 'rgba(251,191,36,0.15)', text: '#fde68a' };
    if (rank === 1) return { border: 'var(--girgit-text-muted)', bg: 'rgba(148,163,184,0.1)', text: 'var(--girgit-text)' };
    if (rank === 2) return { border: '#d97706', bg: 'rgba(217,119,6,0.12)', text: '#fcd34d' };
    return { border: 'var(--girgit-accent-glow, rgba(188,166,255,0.35))', bg: 'var(--girgit-accent-glow, rgba(188,166,255,0.35))', text: 'rgba(255,255,255,0.5)' };
  };

  const medals = ['🥇', '🥈', '🥉'];

  return (
    <div className="flex flex-col h-full gap-6 overflow-hidden items-center">
      {/* ── HERO ── */}
      <div className="shrink-0 text-center pt-4">
        <p className="text-[9px] text-girgit-accent font-black tracking-[0.4em] uppercase mb-2">
          Modern Edition · Final Results
        </p>
        <h2 className="text-3xl font-black text-white tracking-tight">
          Game{' '}
          <span
            className="text-transparent bg-clip-text"
            style={{ backgroundImage: 'linear-gradient(90deg, var(--girgit-accent), var(--girgit-muted))' }}
          >
            Over
          </span>
        </h2>
        {winner && (
          <p className="text-sm text-white/40 mt-2">
            {amIWinner
              ? '🎉 You won! Incredible performance!'
              : `🏆 ${winner.username} takes the top spot!`}
          </p>
        )}
      </div>

      {/* ── PODIUM (top 3) ── */}
      {sorted.length >= 1 && (
        <div className="shrink-0 flex items-end justify-center gap-3 w-full max-w-sm">
          {/* 2nd place */}
          {sorted[1] && (
            <div className="flex flex-col items-center gap-2 w-1/3">
              <img
                src={getAvatarUrl(sorted[1].avatarUrl) || `https://api.dicebear.com/7.x/avataaars/svg?seed=${sorted[1].username}`}
                alt={sorted[1].username}
                className="w-10 h-10 rounded-full border-2"
                style={{ borderColor: 'var(--girgit-text-muted)' }}
              />
              <span className="text-[10px] font-black text-white/60 truncate max-w-full px-1">{sorted[1].username}</span>
              <div
                className="w-full rounded-t-xl flex flex-col items-center py-3 border-t border-x"
                style={{ height: '60px', background: medalColor(1).bg, borderColor: medalColor(1).border }}
              >
                <span className="text-2xl">🥈</span>
              </div>
            </div>
          )}
          {/* 1st place */}
          <div className="flex flex-col items-center gap-2 w-1/3">
            <div className="relative">
              <img
                src={getAvatarUrl(winner?.avatarUrl) || `https://api.dicebear.com/7.x/avataaars/svg?seed=${winner?.username}`}
                alt={winner?.username}
                className="w-14 h-14 rounded-full border-2"
                style={{ borderColor: '#fbbf24', boxShadow: '0 0 20px rgba(251,191,36,0.4)' }}
              />
              <span className="absolute -top-3 left-1/2 -translate-x-1/2 text-xl">👑</span>
            </div>
            <span className="text-xs font-black text-white truncate max-w-full px-1">{winner?.username}</span>
            <div
              className="w-full rounded-t-xl flex flex-col items-center py-3 border-t border-x"
              style={{ height: '80px', background: medalColor(0).bg, borderColor: medalColor(0).border }}
            >
              <span className="text-3xl">🥇</span>
              <span className="text-[10px] font-black mt-1" style={{ color: medalColor(0).text }}>
                {winner?.score} pts
              </span>
            </div>
          </div>
          {/* 3rd place */}
          {sorted[2] && (
            <div className="flex flex-col items-center gap-2 w-1/3">
              <img
                src={getAvatarUrl(sorted[2].avatarUrl) || `https://api.dicebear.com/7.x/avataaars/svg?seed=${sorted[2].username}`}
                alt={sorted[2].username}
                className="w-10 h-10 rounded-full border-2"
                style={{ borderColor: '#d97706' }}
              />
              <span className="text-[10px] font-black text-white/60 truncate max-w-full px-1">{sorted[2].username}</span>
              <div
                className="w-full rounded-t-xl flex flex-col items-center py-3 border-t border-x"
                style={{ height: '44px', background: medalColor(2).bg, borderColor: medalColor(2).border }}
              >
                <span className="text-xl">🥉</span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── FULL LEADERBOARD ── */}
      <div className="flex-1 min-h-0 overflow-y-auto w-full max-w-sm">
        <p className="text-[9px] text-white/25 font-black tracking-[0.35em] uppercase mb-2">
          Full Standings
        </p>
        <div className="flex flex-col gap-1.5">
          {sorted.map((p, i) => {
            const isSelf = p.id === currentUserId;
            const isGirgit = state.girgitIds.includes(p.id);
            const colors = medalColor(i);
            const ava = getAvatarUrl(p.avatarUrl) || `https://api.dicebear.com/7.x/avataaars/svg?seed=${p.username}`;
            return (
              <div
                key={p.id}
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl border"
                style={{
                  background: isSelf ? 'var(--girgit-accent-glow, rgba(188,166,255,0.35))' : colors.bg,
                  borderColor: isSelf ? 'var(--girgit-accent-glow, rgba(188,166,255,0.35))' : colors.border,
                }}
              >
                <span className="text-sm shrink-0 w-5 text-center">{i < 3 ? medals[i] : `#${i + 1}`}</span>
                <img src={ava} alt="" className="w-6 h-6 rounded-full shrink-0" />
                <span className="flex-1 text-xs font-bold text-white/70 truncate">
                  {p.username}{isSelf && <span className="text-girgit-accent ml-1">(you)</span>}
                </span>
                <span className="text-[9px] font-black shrink-0">{isGirgit ? '🦎' : '🕵️'}</span>
                <span className="text-sm font-black font-mono shrink-0" style={{ color: colors.text }}>
                  {p.score}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── CTA ── */}
      {canControlGame && (
        <div className="shrink-0 w-full max-w-sm pb-2">
          <button
            onClick={onPlayAgain}
            className="w-full py-3.5 rounded-2xl font-black text-sm tracking-widest uppercase transition-all hover:scale-[1.02] active:scale-[0.98]"
            style={{
              background: 'linear-gradient(135deg, var(--girgit-muted, #594D99), var(--girgit-accent, #BCA6FF))',
              boxShadow: '0 0 30px var(--girgit-accent-glow, rgba(188,166,255,0.35))',
              color: 'white',
            }}
          >
            🔄 Play Again
          </button>
        </div>
      )}
    </div>
  );
}
