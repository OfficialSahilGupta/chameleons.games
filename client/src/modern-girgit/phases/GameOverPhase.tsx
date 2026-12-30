import type { GirgitPublicState } from '../../../shared/girgit';
import {
  IconCrown,
  IconFlame,
  IconGrid,
  IconRefresh,
  IconTarget,
  IconTrophy,
} from '../components/GirgitIcons';
import {
  GirgitEliminatedChip,
  GirgitProfileChip,
  computeCompetitionRanks,
  girgitRecapBadge,
} from '../components/GirgitSharedUI';

interface Props {
  state: GirgitPublicState;
  currentUserId: string;
  canControlGame: boolean;
  onPlayAgain: () => void;
}

export default function GameOverPhase({
  state,
  canControlGame,
  onPlayAgain,
}: Props) {
  const players = state.players || [];
  const girgitIds = (state.girgitIds || []).map(String);
  const elimSet = new Set((state.eliminatedIds || []).map(String));
  const sorted = [...players].sort((a, b) => (b.score || 0) - (a.score || 0));
  const ranks = computeCompetitionRanks(sorted);
  const maxScore = sorted[0]?.score || 0;
  const topScore = Math.max(1, maxScore);
  const winners = maxScore > 0 ? sorted.filter((p) => (p.score || 0) === maxScore) : [];
  const history = state.history || [];
  const roundsLabel = `${history.length || state.currentRoundNumber} ${(history.length || state.currentRoundNumber) === 1 ? 'Round' : 'Rounds'}`;
  const totalRounds = state.totalRounds ?? state.settings?.roundCount ?? 3;
  const impostorWin = state.winner === 'girgits';
  const isWordWin =
    state.outcome === 'girgit_instant_win' ||
    state.outcome === 'girgit_guessed_word' ||
    Boolean(state.winnerClueUserId);

  // ── Instant Win / Word Guessed Centered gw-card Spotlight ──
  if (isWordWin) {
    const isInstant = state.outcome === 'girgit_instant_win' || Boolean(state.winnerClueUserId);
    const guesserId = String(state.winnerClueUserId || state.eliminatedId || girgitIds[0] || '');
    const guesser = players.find((p) => String(p.id) === guesserId);
    const hasAllies = girgitIds.length > 1;

    return (
      <div className="mg-gw-shell">
        <div className="mg-gw-card">
          <div className="mg-gw-emblem">
            <IconTarget className="w-7 h-7" palette="crimson" />
          </div>
          <div className="mg-gw-eyebrow">
            {isInstant ? 'Modern Girgit · Instant Win' : 'Modern Girgit · Word Guessed'}
          </div>
          <h2 className="mg-gw-title">{hasAllies ? 'Girgits Win!' : 'Girgit Wins!'}</h2>
          <p className="mg-gw-sub">
            {isInstant
              ? 'Typed the exact secret word as a clue and ended the game instantly.'
              : 'Guessed the exact secret word to steal the victory.'}
          </p>

          {guesser && (
            <div className="mg-gw-guesser-row">
              <span className="mg-gw-guesser-chip">
                <GirgitProfileChip player={guesser} size="lg" />
              </span>
              <span className="text-[13.5px] font-bold text-[#fecdd3]">
                guessed the secret word
              </span>
            </div>
          )}

          <div className="mg-gw-words-grid">
            <div className="mg-gw-word-box secret">
              <span className="mg-gw-word-label">Secret Word</span>
              <strong className="mg-gw-word-value">{state.secretWord || '—'}</strong>
            </div>
            <div className="mg-gw-word-box decoy">
              <span className="mg-gw-word-label">Decoy Word</span>
              <strong className="mg-gw-word-value">{state.girgitWord || '—'}</strong>
            </div>
          </div>

          {hasAllies && (
            <div className="mg-gw-allies-row">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#fda4af]">
                Girgit Team
              </span>
              {girgitIds.map((id) => {
                const ally = players.find((p) => String(p.id) === id);
                if (!ally) return null;
                return (
                  <span key={id} className="mg-gw-ally-chip">
                    <GirgitProfileChip player={ally} size="sm" />
                  </span>
                );
              })}
            </div>
          )}

          <div className="mg-gw-foot">
            +100 pts to {hasAllies ? 'all Girgits' : 'Girgit'} · Round {state.currentRoundNumber} of {totalRounds}
            {state.category ? ` · ${state.category}` : ''}
          </div>
        </div>

        {/* Standings Card */}
        <div className="mg-lb-card">
          <div className="mg-lb-head">
            <span>Standings</span>
            <span>{sorted.length} players</span>
          </div>
          {sorted.map((p, idx) => {
            const rank = ranks[idx];
            const isG = girgitIds.includes(String(p.id));
            const isOut = elimSet.has(String(p.id));
            const pct = (p.score || 0) > 0 ? Math.max(8, Math.round(((p.score || 0) / topScore) * 100)) : 0;
            return (
              <div key={p.id} className={`mg-lb-row rank-${rank}${isG ? ' win-row' : ''}`}>
                <span className="mg-lb-rank">{rank}</span>
                <div className="flex items-center gap-2 min-w-0">
                  {isOut ? (
                    <GirgitEliminatedChip player={p} size="sm" />
                  ) : (
                    <GirgitProfileChip player={p} size={isG ? 'lg' : 'sm'} />
                  )}
                  {isG && <span className="mg-role-tag">Girgit</span>}
                  {isOut && <span className="mg-out-badge">Out</span>}
                </div>
                <div className="mg-lb-bar-track">
                  <div className="mg-lb-bar-fill" style={{ width: `${pct}%` }} />
                </div>
                <div className="mg-lb-score">
                  {p.score || 0}
                  <span>pts</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Play Again */}
        <div className="flex justify-center py-1">
          {canControlGame ? (
            <button
              type="button"
              onClick={onPlayAgain}
              className="mg-btn mg-btn-primary"
              style={{ minWidth: 190, height: 46, padding: '0 26px', fontSize: 14 }}
            >
              <IconRefresh className="w-4 h-4" palette="white" />
              Play Again
            </button>
          ) : (
            <span className="mg-subtext">Waiting for Host to start a new game</span>
          )}
        </div>

        {/* Rounds Recap */}
        {history.length > 0 && (
          <div className="mg-lb-card">
            <div className="mg-lb-head">
              <span>Rounds</span>
              <span>{roundsLabel}</span>
            </div>
            {history.map((h: any) => {
              const badge = girgitRecapBadge(h.outcome);
              const impIds: string[] = (h.impostorIds || []).map(String);
              return (
                <div key={h.round} className="mg-recap-row">
                  <span className="mg-recap-round">R{h.round}</span>
                  <div className="min-w-0">
                    <div className="text-[15px] font-extrabold text-[#f8fafc] truncate">
                      {h.secretWord || '—'}
                    </div>
                    <div className="text-xs font-semibold text-[#a5b4fc] truncate">
                      {[h.category, h.decoyWord ? `Decoy ${h.decoyWord}` : ''].filter(Boolean).join(' · ')}
                    </div>
                  </div>
                  <div className="mg-recap-imp flex items-center gap-1.5 flex-wrap min-w-0">
                    <span className="text-[10.5px] font-extrabold uppercase text-[#fda4af]">Girgit</span>
                    {impIds.map((id) => {
                      const imp = players.find((p) => String(p.id) === id);
                      return imp ? <GirgitProfileChip key={id} player={imp} size="sm" avatar={false} /> : null;
                    })}
                  </div>
                  <span className={`mg-recap-pill ${badge.cls}`}>{badge.text}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // ── Standard Modern Girgit Game Over (exact free4talk/ layout) ──
  return (
    <>
      <div className={`mg-summary-header${impostorWin ? ' impostor-win' : ''}`}>
        <div className="mg-summary-left">
          <div className="mg-summary-badge">
            {impostorWin ? (
              <IconFlame className="w-6 h-6" palette="crimson" />
            ) : (
              <IconTrophy className="w-6 h-6" palette="gold" />
            )}
          </div>
          <div>
            <div className="mg-summary-kicker">Match Complete — {roundsLabel}</div>
            <h2 className="mg-summary-title">{impostorWin ? 'Girgits Win' : 'Agents Win'}</h2>
            <p className="mg-summary-sub">
              {winners.length > 1
                ? `Top score tied: ${maxScore} pts each`
                : `Top score: ${maxScore} pts`}
              {state.secretWord ? ` · Secret: ${state.secretWord}` : ''}
              {state.girgitWord ? ` · Decoy: ${state.girgitWord}` : ''}
            </p>
          </div>
        </div>

        <div>
          {canControlGame ? (
            <button type="button" onClick={onPlayAgain} className="mg-btn mg-btn-primary">
              <IconRefresh className="w-4 h-4" palette="white" />
              Play Again
            </button>
          ) : (
            <span className="mg-badge">Waiting for Host</span>
          )}
        </div>
      </div>

      {/* Final Standings with progress bars */}
      <div className="mg-lb-card">
        <div className="mg-lb-head">
          <span className="mg-card-title-left">
            <IconTrophy className="w-4 h-4" palette="gold" />
            Final Standings
          </span>
          <span>{sorted.length} Players</span>
        </div>
        {sorted.map((p, idx) => {
          const rank = ranks[idx];
          const isLeader = rank === 1 && maxScore > 0;
          const isG = girgitIds.includes(String(p.id));
          const isOut = elimSet.has(String(p.id));
          const barPct = (p.score || 0) > 0 ? Math.max(8, Math.round(((p.score || 0) / topScore) * 100)) : 0;

          return (
            <div key={p.id} className={`mg-lb-row rank-${rank}`}>
              <span className="mg-lb-rank">{rank}</span>
              <div className="flex items-center gap-2 min-w-0 flex-wrap">
                {isOut ? (
                  <GirgitEliminatedChip player={p} size="sm" />
                ) : (
                  <GirgitProfileChip player={p} size={isLeader ? 'lg' : 'sm'} />
                )}
                {isLeader && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-[#f59e0b]/16 border border-[#fbbf24]/35 text-[#fde68a]">
                    <IconCrown className="w-3 h-3" palette="gold" />
                    1st
                  </span>
                )}
                {isG && <span className="mg-role-tag">Girgit</span>}
                {isOut && <span className="mg-out-badge">Out</span>}
              </div>
              <div className="mg-lb-bar-track">
                <div className="mg-lb-bar-fill" style={{ width: `${barPct}%` }} />
              </div>
              <div className="mg-lb-score">
                {p.score || 0}
                <span>pts</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Match Recap */}
      {history.length > 0 && (
        <div className="mg-lb-card">
          <div className="mg-lb-head">
            <span className="mg-card-title-left">
              <IconGrid className="w-4 h-4" palette="blue" />
              Match Recap
            </span>
            <span>Round by round</span>
          </div>
          {history.map((h: any) => {
            const badge = girgitRecapBadge(h.outcome);
            const impIds: string[] = (h.impostorIds || []).map(String);
            return (
              <div key={h.round} className="mg-recap-row">
                <span className="mg-recap-round">R{h.round}</span>
                <div className="min-w-0">
                  <div className="text-[15px] font-extrabold text-[#f8fafc] truncate">
                    {h.secretWord || '—'}
                  </div>
                  <div className="text-xs font-semibold text-[#cbd5e1] truncate">
                    {h.category || ''}
                    {h.decoyWord && <span className="text-[#a5b4fc]"> • Decoy: {h.decoyWord}</span>}
                  </div>
                </div>
                <div className="mg-recap-imp flex items-center gap-1.5 flex-wrap min-w-0">
                  <span className="text-[10.5px] font-extrabold uppercase text-[#fda4af]">Girgit</span>
                  {impIds.map((id) => {
                    const imp = players.find((p) => String(p.id) === id);
                    return imp ? <GirgitProfileChip key={id} player={imp} size="sm" avatar={false} /> : null;
                  })}
                </div>
                <span className={`mg-recap-pill ${badge.cls}`}>{badge.text}</span>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
