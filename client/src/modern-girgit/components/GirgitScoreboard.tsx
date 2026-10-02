/**
 * GirgitScoreboard.tsx — Live score sidebar for Modern Girgit.
 * Shows all players sorted by score, with delta animations on reveal.
 */
import { getAvatarUrl } from '../../utils/avatar';

interface Player {
  id: string;
  username: string;
  avatarUrl?: string;
  score: number;
  isOnline: boolean;
  isSpectator: boolean;
}

interface Props {
  players: Player[];
  girgitIds: string[];
  currentUserId: string;
  scoreDeltas: Record<string, number>;
  showDeltas: boolean;
  phase: string;
}

export default function GirgitScoreboard({
  players,
  girgitIds,
  currentUserId,
  scoreDeltas,
  showDeltas,
  phase,
}: Props) {
  const sorted = [...players].sort((a, b) => b.score - a.score);
  const revealed = ['ELIMINATION', 'GAME_OVER'].includes(phase);

  return (
    <div className="flex flex-col gap-1.5">
      <div className="text-[9px] text-girgit-accent/70 font-black tracking-[0.35em] uppercase mb-1">
        Scoreboard
      </div>
      {sorted.map((p, idx) => {
        const isSelf = p.id === currentUserId;
        const isGirgit = girgitIds.includes(p.id);
        const delta = scoreDeltas[p.id] ?? 0;
        const avatarSrc =
          getAvatarUrl(p.avatarUrl) ||
          `https://api.dicebear.com/7.x/avataaars/svg?seed=${p.username}`;

        return (
          <div
            key={p.id}
            className={`relative flex items-center gap-2 px-2.5 py-2 rounded-xl border transition-all duration-300 ${
              isSelf
                ? 'border-girgit-border bg-girgit-surface-2 opacity-10'
                : 'border-white/5 bg-white/[0.03]'
            } ${!p.isOnline ? 'opacity-50' : ''}`}
          >
            {/* Rank */}
            <span className="text-[10px] font-black text-white/30 w-4 shrink-0">
              #{idx + 1}
            </span>

            {/* Avatar */}
            <img
              src={avatarSrc}
              alt={p.username}
              className="w-6 h-6 rounded-full border border-white/10 shrink-0"
            />

            {/* Name */}
            <span
              className={`flex-1 text-xs font-bold truncate ${
                p.isOnline ? 'text-white/80' : 'text-white/30 line-through'
              }`}
            >
              {p.username}
              {isSelf && <span className="text-girgit-accent ml-1">(you)</span>}
            </span>

            {/* Role badge — only after reveal */}
            {revealed && (
              <span className="text-[8px] font-black shrink-0">
                {isGirgit ? '🦎' : '🕵️'}
              </span>
            )}

            {/* Score + delta */}
            <div className="flex flex-col items-end shrink-0 min-w-[2rem]">
              <span className="text-xs font-black text-girgit-text font-mono">
                {p.score}
              </span>
              {showDeltas && delta !== 0 && (
                <span
                  className={`text-[9px] font-black ${delta > 0 ? 'text-girgit-accent' : 'text-red-400'}`}
                  style={{ animation: 'fade-up 0.4s ease-out' }}
                >
                  {delta > 0 ? '+' : ''}
                  {delta}
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
