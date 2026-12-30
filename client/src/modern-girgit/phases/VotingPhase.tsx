import type { GirgitPublicState } from '../../../shared/girgit';
import { IconAlert } from '../components/GirgitIcons';
import {
  GirgitClueList,
  GirgitEliminatedChip,
  GirgitProfileChip,
} from '../components/GirgitSharedUI';

interface Props {
  state: GirgitPublicState;
  currentUserId: string;
  myVote: string | null;
  onVote: (targetId: string) => void;
  onReactClue: (clueUserId: string, reactionType: string) => void;
}

export default function VotingPhase({
  state,
  currentUserId,
  myVote,
  onVote,
  onReactClue,
}: Props) {
  const players = (state.players || []).filter((p) => !p.isSpectator);
  const elimSet = new Set((state.eliminatedIds || []).map(String));
  const isElim = elimSet.has(String(currentUserId));
  const alive = players.filter((p) => !elimSet.has(String(p.id)));
  const elimList = players.filter((p) => elimSet.has(String(p.id)));
  const votes = state.votes || [];
  const onlineAliveCount = alive.filter((p) => p.isOnline !== false).length;

  return (
    <>
      <div className="mg-card">
        <div className="mg-card-title">
          <span className="mg-card-title-left">
            <IconAlert className="w-4 h-4" palette="crimson" />
            {state.isRevote ? 'Sudden-Death Revote (15s)' : 'Vote Out the Impostor'}
          </span>
          <span className="mg-badge danger">
            {votes.length}/{onlineAliveCount} voted
          </span>
        </div>

        <div className="mg-vote-grid">
          {alive.map((p) => {
            const pid = String(p.id);
            const selected = myVote === pid;
            const votesFor = votes.filter((v) => String(v.votedForId) === pid).length;
            return (
              <button
                key={pid}
                type="button"
                className={`mg-vote-btn${selected ? ' selected' : ''}`}
                disabled={isElim}
                onClick={() => onVote(pid)}
              >
                <GirgitProfileChip player={p} size="sm" />
                <span className={`mg-badge${selected ? ' danger' : ''}`}>
                  {votesFor > 0
                    ? `${votesFor} vote${votesFor > 1 ? 's' : ''}`
                    : selected
                    ? 'Picked'
                    : 'Vote'}
                </span>
              </button>
            );
          })}

          {elimList.map((p) => (
            <button
              key={p.id}
              type="button"
              className="mg-vote-btn out"
              disabled
              title="Already eliminated"
            >
              <GirgitEliminatedChip player={p} size="sm" />
              <span className="mg-out-badge">Out</span>
            </button>
          ))}
        </div>

        {!isElim && (
          <div className="flex items-center gap-2 mt-3">
            <button
              type="button"
              onClick={() => onVote('skip')}
              className={`mg-btn mg-btn-sm${myVote === 'skip' ? ' mg-btn-danger' : ''}`}
            >
              Skip Vote
            </button>
          </div>
        )}
      </div>

      <div className="mg-card">
        <div className="mg-card-title">Clues Recap</div>
        <GirgitClueList state={state} currentUserId={currentUserId} onReactClue={onReactClue} />
      </div>
    </>
  );
}
