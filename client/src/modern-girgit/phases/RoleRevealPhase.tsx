import type { GirgitPublicState, GirgitWordReveal } from '../../../shared/girgit';
import { IconCheck } from '../components/GirgitIcons';
import { GirgitPastCluesCard, GirgitRoleBanner } from '../components/GirgitSharedUI';

interface Props {
  state: GirgitPublicState;
  reveal: GirgitWordReveal | null;
  currentUserId: string;
  onReady: () => void;
  timeLeft: number;
}

export default function RoleRevealPhase({ state, reveal, currentUserId, onReady }: Props) {
  const players = state.players || [];
  const elimSet = new Set((state.eliminatedIds || []).map(String));
  const readyIds = (state.readyPlayers || []).map(String);
  const amReady = readyIds.includes(String(currentUserId));
  const isElim = elimSet.has(String(currentUserId));
  const aliveTotal = players.filter((p) => !p.isSpectator && !elimSet.has(String(p.id)) && p.isOnline !== false).length;
  const totalRounds = state.totalRounds ?? state.settings?.roundCount ?? 3;
  const turnSeconds = state.settings?.timerSeconds ?? 30;
  const readyLabel = aliveTotal > 0 ? `${readyIds.length} / ${aliveTotal} ready` : `${readyIds.length} ready`;

  return (
    <div className="mg-reveal-shell">
      <GirgitRoleBanner state={state} reveal={reveal} currentUserId={currentUserId} compact={false} />

      <div className="mg-card mg-study-card">
        <div className="mg-study-head">
          <div className="mg-section-heading">Study your card</div>
          <p className="mg-subtext">
            Everyone receives a word, but Girgits secretly hold a close decoy word.
          </p>
        </div>

        <div className="mg-study-actions">
          {!isElim && (
            <button
              type="button"
              className="mg-btn mg-btn-primary mg-study-btn"
              disabled={amReady}
              onClick={onReady}
            >
              <IconCheck className="w-4 h-4" palette="white" />
              {amReady ? 'Ready' : "I'm Ready"}
            </button>
          )}
        </div>

        <div className="mg-study-meta">
          <span className="mg-badge accent">{readyLabel}</span>
          <span className="mg-badge">{turnSeconds}s per turn</span>
          <span className="mg-badge">
            Round {state.currentRoundNumber} of {totalRounds}
          </span>
        </div>
      </div>

      <GirgitPastCluesCard state={state} />
    </div>
  );
}
