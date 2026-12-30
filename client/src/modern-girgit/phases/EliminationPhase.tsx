import type { GirgitPublicState, GirgitWordReveal } from '../../../shared/girgit';
import { IconAlert, IconArrowRight, IconClock, IconShield } from '../components/GirgitIcons';
import {
  GirgitPastCluesCard,
  GirgitProfileChip,
  GirgitRoleBanner,
  girgitOutcomeLabel,
} from '../components/GirgitSharedUI';

interface Props {
  state: GirgitPublicState;
  reveal: GirgitWordReveal | null;
  currentUserId: string;
  canControlGame: boolean;
  onNextRound: () => void;
}

export default function EliminationPhase({
  state,
  reveal,
  currentUserId,
  canControlGame,
  onNextRound,
}: Props) {
  const players = state.players || [];
  const elimSet = new Set((state.eliminatedIds || []).map(String));
  const onlinePlayers = players.filter((p) => !p.isSpectator && p.isOnline !== false);
  const aliveCount = onlinePlayers.filter((p) => !elimSet.has(String(p.id))).length;
  const totalRounds = state.totalRounds ?? state.settings?.roundCount ?? 3;
  const isBad = Boolean(state.eliminatedId && !state.isGirgitEliminated);
  const eliminatedPlayer = players.find((p) => String(p.id) === String(state.eliminatedId));

  return (
    <div className="mg-reveal-shell">
      <GirgitRoleBanner state={state} reveal={reveal} currentUserId={currentUserId} compact />

      <div className="mg-card mg-study-card">
        <div className={`mg-elim-emblem${state.isGirgitEliminated ? ' good' : isBad ? ' bad' : ''}`}>
          {state.isGirgitEliminated ? (
            <IconShield className="w-6 h-6" palette="emerald" />
          ) : isBad ? (
            <IconAlert className="w-6 h-6" palette="crimson" />
          ) : (
            <IconClock className="w-6 h-6" palette="blue" />
          )}
        </div>

        <div className="mg-study-head">
          <div className="mg-section-heading">{girgitOutcomeLabel(state)}</div>
          <p className="mg-subtext">
            The same category, secret word, and decoy word carry into the next round.
          </p>
        </div>

        {state.eliminatedId && eliminatedPlayer && (
          <div className="mg-elim-voted-row">
            <span className="mg-subtext">Voted out:</span>
            <span className="mg-elim-voted-chip">
              <GirgitProfileChip player={eliminatedPlayer} size="sm" />
            </span>
          </div>
        )}

        <div className="mg-study-actions">
          {canControlGame ? (
            <button
              type="button"
              onClick={onNextRound}
              className="mg-btn mg-btn-primary mg-study-btn"
            >
              <IconArrowRight className="w-4 h-4" palette="white" />
              Next Round
            </button>
          ) : (
            <span className="mg-subtext">Waiting for the Host to start the next round...</span>
          )}
        </div>

        <div className="mg-study-meta">
          <span className="mg-badge accent">Same word continues</span>
          <span className="mg-badge">
            {aliveCount} / {onlinePlayers.length} alive
          </span>
          <span className="mg-badge">
            Round {state.currentRoundNumber} of {totalRounds}
          </span>
        </div>
      </div>

      <GirgitPastCluesCard state={state} />
    </div>
  );
}
