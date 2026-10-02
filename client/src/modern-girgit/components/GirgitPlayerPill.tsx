/**
 * GirgitPlayerPill.tsx — Compact avatar + name pill used across all Girgit phases.
 * Shows online status, role badge (if revealed), and score.
 */
import { getAvatarUrl } from '../../utils/avatar';

interface Props {
  player: {
    id: string;
    username: string;
    avatarUrl?: string;
    score: number;
    isOnline: boolean;
    isSpectator: boolean;
  };
  /** If revealed, show role badge */
  role?: 'agent' | 'girgit' | null;
  isSelf?: boolean;
  /** Score delta (+N / -N) shown briefly after reveal */
  scoreDelta?: number;
  showDelta?: boolean;
  isEliminated?: boolean;
  /** Click handler (e.g. host actions) */
  onClick?: () => void;
}

export default function GirgitPlayerPill({
  player,
  role = null,
  isSelf = false,
  scoreDelta = 0,
  showDelta = false,
  isEliminated = false,
  onClick,
}: Props) {
  const avatarSrc =
    getAvatarUrl(player.avatarUrl) ||
    `https://api.dicebear.com/7.x/avataaars/svg?seed=${player.username}`;

  return (
    <div
      className={`relative flex items-center gap-2.5 px-3 py-2 rounded-2xl border transition-all duration-200 motion-safe:transition-all ${
        isEliminated
          ? 'border-red-500/30 bg-red-500/10 opacity-60'
          : isSelf
          ? 'border-girgit-border bg-girgit-surface-2 opacity-10 shadow-[0_0_15px_var(--girgit-accent-glow)]'
          : 'border-white/8 bg-white/[0.04] hover:border-girgit-border hover:bg-girgit-surface-2 opacity-8'
      } ${onClick ? 'cursor-pointer' : ''}`}
      onClick={onClick}
    >
      {/* Avatar */}
      <div className="relative shrink-0">
        <img
          src={avatarSrc}
          alt={player.username}
          className={`w-8 h-8 rounded-full border ${
            player.isOnline ? 'border-girgit-border' : 'border-red-500/30 grayscale opacity-50'
          }`}
        />
        <span
          className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-[black] ${
            player.isOnline ? 'bg-girgit-accent' : 'bg-red-500'
          }`}
        />
      </div>

      {/* Name + badges */}
      <div className="flex flex-col min-w-0">
        <div className="flex items-center gap-1.5">
          <span
            className={`text-xs font-bold truncate ${
              player.isOnline ? 'text-white' : 'text-white/40 line-through'
            }`}
          >
            {player.username}
          </span>
          {isSelf && (
            <span className="text-[9px] text-girgit-text font-black tracking-widest uppercase shrink-0">
              (You)
            </span>
          )}
        </div>

        {/* Role badge (only if revealed) */}
        {role && (
          <span
            className={`text-[9px] font-black tracking-widest uppercase mt-0.5 px-1.5 py-0.5 rounded-full inline-block ${
              role === 'girgit' 
                ? 'bg-girgit-accent text-girgit-on-accent' 
                : 'border border-girgit-accent text-girgit-accent'
            }`}
          >
            {role === 'girgit' ? '🦎 Girgit' : '🕵️ Agent'}
          </span>
        )}
      </div>

      {/* Score */}
      <div className="ml-auto shrink-0 flex flex-col items-end">
        <span className="text-xs font-black text-girgit-text font-mono">{player.score}</span>
        {showDelta && scoreDelta !== 0 && (
          <span
            className={`text-[10px] font-black ${scoreDelta > 0 ? 'text-girgit-accent' : 'text-red-400'}`}
            style={{ animation: 'fade-up 0.4s ease-out both' }}
          >
            {scoreDelta > 0 ? '+' : ''}
            {scoreDelta}
          </span>
        )}
      </div>
    </div>
  );
}
