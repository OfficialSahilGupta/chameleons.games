import { useState } from 'react';
import type { GirgitPublicState } from '../../../shared/girgit';
import {
  IconChat,
  IconCheck,
  IconClock,
  IconGhost,
  IconSend,
} from '../components/GirgitIcons';
import {
  GirgitClueList,
  GirgitEliminatedChip,
  GirgitPastCluesCard,
  GirgitProfileChip,
} from '../components/GirgitSharedUI';

interface Props {
  state: GirgitPublicState;
  currentUserId: string;
  timeLeft: number;
  hasSubmittedClue: boolean;
  onSubmitClue: (text: string) => void;
  onReactClue: (clueUserId: string, reactionType: string) => void;
}

export default function ClueTurnsPhase({
  state,
  currentUserId,
  timeLeft,
  hasSubmittedClue,
  onSubmitClue,
  onReactClue,
}: Props) {
  const [draftClue, setDraftClue] = useState('');
  const players = state.players || [];
  const elimSet = new Set((state.eliminatedIds || []).map(String));
  const isElim = elimSet.has(String(currentUserId));
  const clues = state.clues || [];
  const submittedIds = clues.map((c) => String(c.userId));
  const myClue = clues.find((c) => String(c.userId) === String(currentUserId));
  const already = hasSubmittedClue || submittedIds.includes(String(currentUserId));
  const currentTurnId = String(state.currentClueTurnUserId || '');
  const isMyTurn = !isElim && !already && currentTurnId === String(currentUserId);
  const currentPlayer = players.find((p) => String(p.id) === currentTurnId);
  const clueOrder = (state.clueOrder || []).map(String);
  const elimList = players.filter((p) => elimSet.has(String(p.id)));
  const totalSec = Math.max(1, Number(state.settings?.timerSeconds) || 30);
  const pct = Math.max(0, Math.min(100, (timeLeft / totalSec) * 100));
  const urgent = timeLeft > 0 && timeLeft <= 10;
  const warn = !urgent && timeLeft > 10 && timeLeft <= Math.min(20, totalSec * 0.4);
  const formatTimer = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  const submitNow = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const val = draftClue.trim();
    if (!val || !isMyTurn) return;
    setDraftClue('');
    onSubmitClue(val);
  };

  return (
    <>
      {/* Turn Spotlight Arena */}
      <div className={`mg-turn-arena${isMyTurn ? ' my-turn' : already ? ' done' : ''}`}>
        <div className="mg-turn-head">
          <div className="mg-turn-head-left">
            <div className="mg-turn-emblem">
              {isMyTurn ? (
                <IconSend className="w-6 h-6" palette="girgit" />
              ) : already ? (
                <IconCheck className="w-6 h-6" palette="emerald" />
              ) : (
                <IconClock className="w-6 h-6" palette="blue" />
              )}
            </div>
            <div>
              <div className="mg-turn-eyebrow">
                <span className="mg-turn-eyebrow-dot" />
                Sequential Clue Turn
              </div>
              <div className="mg-turn-headline">
                {isMyTurn ? (
                  'Your turn — drop a clue'
                ) : currentTurnId ? (
                  <>
                    <span>Waiting for</span>
                    <GirgitProfileChip player={currentPlayer} size="lg" />
                  </>
                ) : already ? (
                  'Clue locked in'
                ) : (
                  'Waiting for remaining clues'
                )}
              </div>
            </div>
          </div>

          <div className={`mg-turn-timer${urgent ? ' urgent' : ''}`}>
            <IconClock className="w-4 h-4" palette={urgent ? 'crimson' : 'girgit'} />
            <span>{formatTimer(timeLeft)}</span>
          </div>
        </div>

        <div className="mg-progress-track">
          <div
            className={`mg-progress-fill${urgent ? ' urgent' : warn ? ' warn' : ''}`}
            style={{ width: `${pct.toFixed(1)}%` }}
          />
        </div>

        {isMyTurn ? (
          <form className="mg-clue-form" onSubmit={submitNow}>
            <input
              type="text"
              className="mg-clue-input"
              maxLength={28}
              autoComplete="off"
              autoFocus
              placeholder="Type one word or short clue..."
              value={draftClue}
              onChange={(e) => setDraftClue(e.target.value)}
            />
            <button
              type="submit"
              className="mg-btn mg-btn-primary"
              style={{ padding: '12px 20px', fontSize: '13.5px' }}
              disabled={!draftClue.trim()}
            >
              <IconSend className="w-4 h-4" palette="white" />
              Submit Clue
            </button>
          </form>
        ) : already ? (
          <div className="mg-locked-bar">
            <span className="mg-card-title-left">
              <IconCheck className="w-4 h-4" palette="emerald" />
              Clue locked in
            </span>
            {myClue && <span className="mg-locked-word">{myClue.text}</span>}
          </div>
        ) : isElim ? (
          <p className="mg-subtext">You are spectating this round.</p>
        ) : (
          <p className="mg-subtext">Listen closely and plan your hint while they decide.</p>
        )}

        {/* Turn Order Rail (eliminated players stay visible with strikethrough + OUT badge) */}
        <div className="mg-queue-wrap">
          <div className="mg-queue-label">
            <span>Turn Order</span>
            <span>
              {submittedIds.length} / {clueOrder.length} done
            </span>
          </div>
          <div className="mg-queue">
            {clueOrder.map((uid, idx) => {
              const p = players.find((pl) => String(pl.id) === uid);
              const isDone = submittedIds.includes(uid);
              const isCurrent = uid === currentTurnId;
              return (
                <div
                  key={uid}
                  className={`mg-turn-step${isCurrent ? ' current' : isDone ? ' done' : ''}`}
                >
                  <span className="mg-turn-num">
                    {isDone && !isCurrent ? (
                      <IconCheck className="w-3 h-3" palette="emerald" />
                    ) : (
                      idx + 1
                    )}
                  </span>
                  <GirgitProfileChip player={p} size="sm" avatar={false} />
                  {isCurrent && <span className="mg-now-tag">Now</span>}
                </div>
              );
            })}

            {elimList.map((p) => (
              <div
                key={p.id}
                className="mg-turn-step out"
                title="Eliminated — skipped this round"
              >
                <span className="mg-turn-num">
                  <IconGhost className="w-3 h-3" palette="muted" />
                </span>
                <GirgitEliminatedChip player={p} size="sm" avatar={false} />
                <span className="mg-out-badge">Out</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Live Clues Card (with reactions) */}
      <div className="mg-card">
        <div className="mg-card-title">
          <span className="mg-card-title-left">
            <IconChat className="w-4 h-4" palette="blue" />
            Round {state.currentRoundNumber} Clues (Live)
          </span>
          <span className="mg-badge">
            {submittedIds.length}/{clueOrder.length}
          </span>
        </div>
        <GirgitClueList state={state} currentUserId={currentUserId} onReactClue={onReactClue} />
      </div>

      <GirgitPastCluesCard state={state} />
    </>
  );
}
