/**
 * GirgitScoreboard.tsx — Live score sidebar for Modern Girgit.
 * Shows all players sorted by score, with delta animations on reveal.
 */
import { getAvatarUrl, getDefaultAvatarUrl } from '../../utils/avatar';

const RoleIcon = ({ isGirgit }: { isGirgit: boolean }) => (
  isGirgit ? (
    <svg className="w-3.5 h-3.5 text-girgit-accent opacity-80" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5} title="Girgit">
      <path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
    </svg>
  ) : (
    <svg className="w-3.5 h-3.5 text-white/40" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5} title="Agent">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
    </svg>
  )
);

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
  const activePlayers = players.filter(p => !p?.isSpectator);
  const spectators = players.filter(p => p?.isSpectator);
  
  const sorted = [...activePlayers].sort((a, b) => b.score - a.score);
  const revealed = ['ELIMINATION', 'GAME_OVER'].includes(phase);

  return (
    <div className="flex flex-col gap-1.5">
      <div className="text-[10px] text-girgit-accent/50 font-black tracking-[0.3em] uppercase mb-1">
        Scoreboard
      </div>
      {sorted.map((p, idx) => {
        const isSelf = p.id === currentUserId;
        const isGirgit = girgitIds.includes(p.id);
        const delta = scoreDeltas[p.id] ?? 0;
        const avatarSrc =
          getAvatarUrl(p?.avatarUrl) ||
          getDefaultAvatarUrl(p?.username);

        return (
          <div
            key={p.id}
            className={`relative flex items-center gap-2 px-3 py-2.5 rounded-xl border transition-all duration-300 ${
              isSelf
                ? 'border-girgit-accent/50 bg-girgit-surface-2'
                : 'border-white/5 bg-white/[0.03]'
            } ${!p.isOnline ? 'opacity-50' : ''}`}
          >
            {/* Rank */}
            <span className="text-xs font-bold text-white/40 w-5 shrink-0">
              #{idx + 1}
            </span>

            {/* Avatar */}
            <img
              src={avatarSrc}
              alt={p?.username}
              className="w-7 h-7 rounded-full border border-white/10 shrink-0"
            />

            {/* Name */}
            <span
              className={`flex-1 text-xs font-black tracking-wide truncate ${
                p.isOnline ? 'text-white/90' : 'text-white/30 line-through'
              }`}
            >
              {p?.username}
              {isSelf && <span className="text-girgit-accent ml-1.5 text-[9px] tracking-widest uppercase opacity-80">(you)</span>}
            </span>

            {/* Role badge — only after reveal */}
            {revealed && (
              <span className="shrink-0 pl-1 pr-0.5 flex items-center justify-center">
                <RoleIcon isGirgit={isGirgit} />
              </span>
            )}

            {/* Score + delta */}
            <div className="flex flex-col items-end shrink-0 min-w-[2rem]">
              <span className="text-sm font-bold text-white">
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

      {spectators.length > 0 && (
        <>
          <div className="text-[10px] text-white/30 font-black tracking-[0.3em] uppercase mt-3 mb-1">
            Spectators
          </div>
          {spectators.map((p) => {
            const isSelf = p.id === currentUserId;
            const avatarSrc =
              getAvatarUrl(p?.avatarUrl) ||
              getDefaultAvatarUrl(p?.username);

            return (
              <div
                key={p.id}
                className={`flex items-center gap-2 px-3 py-2 rounded-xl border border-dashed transition-all duration-300 ${
                  isSelf
                    ? 'border-white/20 bg-white/5'
                    : 'border-white/5 bg-transparent opacity-60'
                } ${!p.isOnline ? 'opacity-30' : ''}`}
              >
                <img
                  src={avatarSrc}
                  alt={p?.username}
                  className="w-5 h-5 rounded-full grayscale opacity-70 shrink-0 object-cover"
                />
                <span
                  className={`flex-1 text-xs font-bold tracking-wide truncate ${
                    p.isOnline ? 'text-white/60' : 'text-white/30 line-through'
                  }`}
                >
                  {p?.username}
                  {isSelf && <span className="text-white/50 ml-1.5 text-[9px] tracking-widest uppercase">(you)</span>}
                </span>
                <span className="text-[9px] font-black tracking-widest uppercase text-white/30">
                  Watching
                </span>
              </div>
            );
          })}
        </>
      )}
    </div>
  );
}
