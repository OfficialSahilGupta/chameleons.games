import { getAvatarUrl, getDefaultAvatarUrl } from '../../utils/avatar';
import type { GirgitPublicState, GirgitWordReveal, GirgitClue } from '../../../shared/girgit';
import {
  IconEye,
  IconFlame,
  IconGhost,
  IconClock,
  IconReactSus,
  IconReactVague,
  IconReactAgree,
} from './GirgitIcons';

export function GirgitProfileChip({
  player,
  size = 'sm',
  avatar = true,
}: {
  player: any;
  size?: 'sm' | 'lg';
  avatar?: boolean;
}) {
  const name = player?.username || 'Player';
  return (
    <span className="mg-profile-chip">
      {avatar && (
        <img
          src={getAvatarUrl(player?.avatarUrl) || getDefaultAvatarUrl(name)}
          alt=""
          className={`mg-avatar${size === 'lg' ? ' lg' : ''}`}
        />
      )}
      <span className={`mg-chip-name${size === 'lg' ? ' lg' : ''}`}>{name}</span>
    </span>
  );
}

export function GirgitEliminatedChip({
  player,
  size = 'sm',
  avatar = true,
}: {
  player: any;
  size?: 'sm' | 'lg';
  avatar?: boolean;
}) {
  return (
    <span className="mg-elim-strike">
      <GirgitProfileChip player={player} size={size} avatar={avatar} />
    </span>
  );
}

export function GirgitRoleBanner({
  state,
  reveal,
  currentUserId,
  compact = false,
}: {
  state: GirgitPublicState;
  reveal: GirgitWordReveal | null;
  currentUserId: string;
  compact?: boolean;
}) {
  if (!reveal) return null;
  const players = state.players || [];
  const elimSet = new Set((state.eliminatedIds || []).map(String));

  if (elimSet.has(String(currentUserId))) {
    return (
      <div className={`mg-role-banner${compact ? ' compact' : ''}`}>
        <div className="mg-role-left">
          <div className="mg-role-emblem">
            <IconGhost className={compact ? 'w-5 h-5' : 'w-7 h-7'} palette="violet" />
          </div>
          <div className={compact ? 'mg-role-inline' : ''}>
            <span className="mg-badge info">Ghost Spectator</span>
            <p className="mg-subtext">Eliminated — watching the match.</p>
          </div>
        </div>
      </div>
    );
  }

  const showImpostor = Boolean(reveal.isGirgit);
  const allyIds = (reveal.allyIds || reveal.girgitIds || [])
    .map(String)
    .filter((id) => id !== String(currentUserId));
  const otherAllies = showImpostor
    ? allyIds.map((id) => players.find((p) => String(p.id) === id)).filter(Boolean)
    : [];

  return (
    <div className={`mg-role-banner${showImpostor ? ' impostor' : ''}${compact ? ' compact' : ''}`}>
      <div className="mg-role-left">
        <div className="mg-role-emblem">
          {showImpostor ? (
            <IconFlame className={compact ? 'w-6 h-6' : 'w-8 h-8'} palette="crimson" />
          ) : (
            <IconEye className={compact ? 'w-6 h-6' : 'w-8 h-8'} palette="girgit" />
          )}
        </div>
        <div className={compact ? 'mg-role-inline' : ''}>
          <div className="mg-role-pill">
            {showImpostor ? 'THE GIRGIT' : 'SECRET AGENT'}
          </div>
          <div className="mg-role-word">{reveal.word || '—'}</div>
          {otherAllies.length > 0 && (
            <div className="mg-ally-strip">
              <span className="mg-subtext" style={{ fontSize: 11 }}>Allies:</span>
              {otherAllies.map((ally: any) => (
                <span key={ally.id} className="mg-ally-chip">
                  <IconFlame className="w-3 h-3" palette="girgit" />
                  <GirgitProfileChip player={ally} size="sm" avatar={false} />
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
      <div className="mg-role-meta">
        <span>{compact ? 'Category:' : 'Category'}</span>
        <div className="mg-role-meta-cat">{reveal.category || state.category || ''}</div>
      </div>
    </div>
  );
}

export function GirgitClueList({
  state,
  currentUserId,
  onReactClue,
}: {
  state: GirgitPublicState;
  currentUserId: string;
  onReactClue: (clueUserId: string, reactionType: string) => void;
}) {
  const list: GirgitClue[] = state.clues || [];
  if (list.length === 0) {
    return <div className="mg-empty-note">No clues submitted yet.</div>;
  }

  const players = state.players || [];
  const allowReactions = ['CLUE_TURNS', 'DISCUSSION', 'VOTING'].includes(state.phase);

  return (
    <div className="mg-clue-list">
      {list.map((clue) => {
        const player = players.find((p) => String(p.id) === String(clue.userId));
        const reactions = clue.reactions || [];
        return (
          <div key={clue.userId} className="mg-clue-item">
            <div className="flex items-center justify-between gap-2 min-w-0">
              <GirgitProfileChip player={player} size="sm" />
            </div>
            <div className="mg-clue-text">{clue.text}</div>
            {allowReactions && (
              <div className="mg-reactions">
                {[
                  { type: 'sus', label: 'Sus', pal: 'crimson' as const, Icon: IconReactSus },
                  { type: 'vague', label: 'Vague', pal: 'amber' as const, Icon: IconReactVague },
                  { type: 'agree', label: 'Agree', pal: 'emerald' as const, Icon: IconReactAgree },
                ].map(({ type, label, pal, Icon }) => {
                  const count = reactions.filter((r) => r.type === type).length;
                  const mine = reactions.some(
                    (r) => String(r.userId) === String(currentUserId) && r.type === type
                  );
                  return (
                    <button
                      key={type}
                      type="button"
                      title={label}
                      onClick={() => onReactClue(String(clue.userId), type)}
                      className={`mg-react-btn${mine ? ' active' : ''}`}
                    >
                      <Icon className="w-3.5 h-3.5" palette={mine ? pal : 'muted'} />
                      {count > 0 ? String(count) : null}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function GirgitPastCluesCard({ state }: { state: GirgitPublicState }) {
  const pastClues = state.pastClues || [];
  if (pastClues.length === 0) return null;

  const players = state.players || [];
  const elimSet = new Set((state.eliminatedIds || []).map(String));

  return (
    <div className="mg-card">
      <div className="mg-card-title">
        <span className="mg-card-title-left">
          <IconClock className="w-4 h-4" palette="indigo" />
          Previous Round Clues (Same Word)
        </span>
        <span className="mg-badge info">
          {pastClues.length} {pastClues.length === 1 ? 'Round' : 'Rounds'}
        </span>
      </div>
      <div className="mg-past-stack">
        {pastClues
          .slice()
          .reverse()
          .map((pr) => (
            <div key={pr.round} className="mg-past-group">
              <span className="mg-recap-round">R{pr.round}</span>
              <div className="mg-past-pills">
                {pr.clues.map((c) => {
                  const player = players.find((p) => String(p.id) === String(c.userId));
                  const isOut = elimSet.has(String(c.userId));
                  return (
                    <span
                      key={`${pr.round}-${c.userId}`}
                      className={`mg-past-chip${isOut ? ' out' : ''}`}
                    >
                      {isOut ? (
                        <GirgitEliminatedChip player={player} size="sm" avatar={false} />
                      ) : (
                        <GirgitProfileChip player={player} size="sm" avatar={false} />
                      )}
                      {isOut && <span className="mg-out-badge">Out</span>}
                      <span className="mg-past-word">{c.text}</span>
                    </span>
                  );
                })}
              </div>
            </div>
          ))}
      </div>
    </div>
  );
}

export function computeCompetitionRanks(sorted: any[]) {
  const ranks: number[] = [];
  for (let i = 0; i < sorted.length; i++) {
    if (i > 0 && (sorted[i].score || 0) === (sorted[i - 1].score || 0)) {
      ranks.push(ranks[i - 1]);
    } else {
      ranks.push(i + 1);
    }
  }
  return ranks;
}

export function girgitOutcomeLabel(state: GirgitPublicState) {
  switch (state.outcome) {
    case 'girgit_eliminated':
      return 'Girgit Eliminated!';
    case 'agent_eliminated':
      return 'Innocent Agent Eliminated';
    case 'tie_no_elimination':
      return 'Vote Tied — No Elimination';
    case 'girgit_instant_win':
      return 'Girgit Instant Win!';
    case 'girgit_guessed_word':
      return 'Girgit Guessed the Word!';
    default:
      return state.eliminatedId
        ? state.isGirgitEliminated
          ? 'Girgit Eliminated!'
          : 'Innocent Agent Eliminated'
        : 'Vote Tied — No Elimination';
  }
}

export function girgitRecapBadge(outcome: string) {
  switch (outcome) {
    case 'girgit_eliminated':
      return { cls: 'caught', text: 'Caught' };
    case 'girgit_guessed_word':
      return { cls: 'guessed', text: 'Guessed' };
    case 'girgit_instant_win':
      return { cls: 'escaped', text: 'Instant Win' };
    case 'tie_no_elimination':
      return { cls: 'tie', text: 'Tie' };
    default:
      return { cls: 'escaped', text: 'Escaped' };
  }
}
