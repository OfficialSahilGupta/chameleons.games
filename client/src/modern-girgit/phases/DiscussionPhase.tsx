import type { GirgitPublicState } from '../../../shared/girgit';
import { IconCheck, IconUsers } from '../components/GirgitIcons';
import {
  GirgitClueList,
  GirgitEliminatedChip,
  GirgitPastCluesCard,
  GirgitProfileChip,
} from '../components/GirgitSharedUI';

interface Props {
  state: GirgitPublicState;
  currentUserId: string;
  submitClueReaction: (clueUserId: string, reactionType: string) => void;
  submitDiscussionReady: () => void;
}

export default function DiscussionPhase({
  state,
  currentUserId,
  submitClueReaction,
  submitDiscussionReady,
}: Props) {
  const players = state.players || [];
  const elimSet = new Set((state.eliminatedIds || []).map(String));
  const readyIds = (state.readyPlayers || []).map(String);
  const amReady = readyIds.includes(String(currentUserId));
  const isElim = elimSet.has(String(currentUserId));
  const aliveOnline = players.filter(
    (p) => !p.isSpectator && !elimSet.has(String(p.id)) && p.isOnline !== false
  );
  const elimList = players.filter((p) => elimSet.has(String(p.id)));
  const readyCount = aliveOnline.filter((p) => readyIds.includes(String(p.id))).length;
  const totalAlive = aliveOnline.length;

  return (
    <>
      <div className="mg-card">
        <div className="mg-card-title">
          <span className="mg-card-title-left">
            <IconUsers className="w-4 h-4" palette="blue" />
            Discussion Phase
          </span>
          <span className="mg-badge info">Debate clues</span>
        </div>

        <GirgitClueList
          state={state}
          currentUserId={currentUserId}
          onReactClue={submitClueReaction}
        />

        {/* Ready-to-Vote Roster (exact free4talk/ layout — no Call Vote Early) */}
        <div className="mg-vote-ready-panel">
          <div className="mg-vote-ready-head">
            <div className="flex items-center gap-2">
              {!isElim ? (
                <button
                  type="button"
                  disabled={amReady}
                  onClick={submitDiscussionReady}
                  className={`mg-btn ${amReady ? 'mg-btn-ready-done' : 'mg-btn-primary'}`}
                >
                  <IconCheck className="w-4 h-4" palette={amReady ? 'indigo' : 'white'} />
                  {amReady ? 'Ready (Waiting for others)' : 'Ready to Vote'}
                </button>
              ) : (
                <span className="mg-subtext">Waiting for alive players to vote...</span>
              )}
            </div>
            <span className={`mg-badge${readyCount > 0 ? ' accent' : ''}`}>
              {totalAlive > 0 ? `${readyCount} / ${totalAlive} Ready` : '0 Ready'}
            </span>
          </div>

          <div className="mg-vote-ready-list">
            {aliveOnline.map((p) => {
              const isReady = readyIds.includes(String(p.id));
              return (
                <div
                  key={p.id}
                  className={`mg-vote-ready-chip${isReady ? ' ready' : ''}`}
                >
                  <GirgitProfileChip player={p} size="sm" />
                  {isReady ? (
                    <IconCheck className="w-3.5 h-3.5" palette="indigo" />
                  ) : (
                    <span className="mg-wait-dot" title="Still discussing" />
                  )}
                </div>
              );
            })}

            {elimList.map((p) => (
              <div key={p.id} className="mg-vote-ready-chip out" title="Eliminated">
                <GirgitEliminatedChip player={p} size="sm" />
                <span className="mg-out-badge">Out</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <GirgitPastCluesCard state={state} />
    </>
  );
}
