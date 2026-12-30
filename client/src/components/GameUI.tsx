import { useState, useEffect, useRef } from 'react';
import { Socket } from 'socket.io-client';
import { playTick, playDing, playSting, playWin } from '../utils/soundFx';
import { getAvatarUrl, getDefaultAvatarUrl } from '../utils/avatar';
import AnimatedWordCard from './AnimatedWordCard';

interface GameUIProps {
  socket: Socket | null;
  code: string;
  user: any;
  room: any;
  onPlayerClick?: (userId: string, e: React.MouseEvent) => void;
}

function computeCompetitionRanks(sorted: any[]) {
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

function recapStatus(outcome: string) {
  switch (outcome) {
    case 'chameleon_caught':
      return { text: 'Caught', color: 'text-[#34d399] border-[#34d399]/35 bg-[#10b981]/12' };
    case 'chameleon_caught_but_guessed':
      return { text: 'Guessed', color: 'text-[#fbbf24] border-[#fbbf24]/35 bg-[#f59e0b]/12' };
    case 'tie_chameleon_escaped':
      return { text: 'Tie', color: 'text-[#cbd5e1] border-[#94a3b8]/35 bg-[#334155]/40' };
    case 'chameleon_escaped':
      return { text: 'Escaped', color: 'text-[#fb7185] border-[#fb7185]/35 bg-[#f43f5e]/12' };
    default:
      return { text: 'Done', color: 'text-[#cbd5e1] border-[#94a3b8]/30 bg-[#334155]/30' };
  }
}

export default function GameUI({ socket, code, user, room, onPlayerClick }: GameUIProps) {
  const [gameState, setGameState] = useState<any>(null);
  const [myRoleData, setMyRoleData] = useState<{
    category: string;
    word: string | null;
    isChameleon: boolean;
    boardWords?: string[];
  } | null>(null);
  const [clueInput, setClueInput] = useState('');
  const [guessInput, setGuessInput] = useState('');
  const [myVote, setMyVote] = useState<string | null>(null);
  const [hasSubmittedClue, setHasSubmittedClue] = useState(false);
  const [chameleonPeek, setChameleonPeek] = useState<{ fromUserId: string; text: string } | null>(null);
  const [timeLeft, setTimeLeft] = useState(0);
  const [clueFeed, setClueFeed] = useState<{ userId: string; username: string; text: string }[]>([]);
  const [submittedPlayers, setSubmittedPlayers] = useState<Set<string>>(new Set());
  const [playersOpen, setPlayersOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);

  const currentUserId = String((user as any)?._id || user?.id || '');
  const isHost = String(room.hostId?._id || room.hostId) === currentUserId;
  const isCoHost = room.coHosts?.some((id: any) => String(id._id || id) === currentUserId);
  const canControlGame = isHost || isCoHost;
  const isSpectator = Boolean(
    gameState?.players?.find((p: any) => String(p.id) === currentUserId)?.isSpectator
  );

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setPlayersOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPlayersOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  useEffect(() => {
    if (!socket) return;
    socket.emit('game:requestState', { code });

    const handleGameState = (state: any) => {
      if (!state) return;
      setGameState(state);

      if (state.endsAt) {
        setTimeLeft(Math.max(0, Math.floor((state.endsAt - Date.now()) / 1000)));
      } else {
        setTimeLeft(0);
      }

      if (state.phase === 'assigning_roles') {
        setClueInput('');
        setGuessInput('');
        setMyVote(null);
        setHasSubmittedClue(false);
        setChameleonPeek(null);
        setClueFeed([]);
        setSubmittedPlayers(new Set());
      } else if (state.phase === 'clue_writing') {
        const sub = new Set<string>(state.submittedClueIds || []);
        setSubmittedPlayers(sub);
        if (sub.has(currentUserId)) setHasSubmittedClue(true);
      } else if (state.phase === 'discussion') {
        setMyVote(null);
      } else if (state.phase === 'reveal') {
        if (state.isChameleonEliminated && !state.chameleonGuessCorrect) {
          playWin();
        } else {
          playSting();
        }
      } else if (state.phase === 'chameleon_guess') {
        playSting();
      }
    };

    const handleWordReveal = (data: any) => setMyRoleData(data);
    const handleCluePeek = (data: any) => setChameleonPeek(data);
    const handleClueFeed = (data: any) => {
      setClueFeed((prev) => (prev.some((c) => c.userId === data.userId) ? prev : [...prev, data]));
    };
    const handleClueSubmitted = (data: any) => {
      setSubmittedPlayers((prev) => new Set(prev).add(data.userId));
      playDing();
    };
    const handleVoteSubmitted = () => playDing();

    socket.on('game:state', handleGameState);
    socket.on('word:reveal', handleWordReveal);
    socket.on('clue:peek', handleCluePeek);
    socket.on('clue:feed', handleClueFeed);
    socket.on('clue:submitted', handleClueSubmitted);
    socket.on('vote:submitted', handleVoteSubmitted);

    return () => {
      socket.off('game:state', handleGameState);
      socket.off('word:reveal', handleWordReveal);
      socket.off('clue:peek', handleCluePeek);
      socket.off('clue:feed', handleClueFeed);
      socket.off('clue:submitted', handleClueSubmitted);
      socket.off('vote:submitted', handleVoteSubmitted);
    };
  }, [socket, code, currentUserId]);

  useEffect(() => {
    if (timeLeft <= 0) return;
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        const next = prev - 1;
        if (next > 0 && next <= 5) playTick();
        return Math.max(0, next);
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [timeLeft > 0]);

  if (!gameState) {
    return (
      <div
        data-theme="classic"
        className="flex flex-col items-center justify-center h-full gap-3 bg-[#060b12] text-[#f8fafc] rounded-2xl"
      >
        <div className="w-8 h-8 border-4 border-[#22c55e] border-t-transparent rounded-full animate-spin" />
        <p className="text-xs font-black tracking-[0.28em] uppercase text-[#94a3b8]">
          Loading Classic Chameleon...
        </p>
      </div>
    );
  }

  const players: any[] = gameState.players || [];
  const activePlayers = players.filter((p) => !p.isSpectator && !p.hasLeftRound);
  const onlineActive = activePlayers.filter((p) => p.isOnline !== false);
  const hostIdStr = String(room.hostId?._id || room.hostId || '');
  const sortedPlayersForMenu = [...players].sort((a, b) => {
    const aH = String(a.id) === hostIdStr ? 1 : 0;
    const bH = String(b.id) === hostIdStr ? 1 : 0;
    if (aH !== bH) return bH - aH;
    return (b.score || 0) - (a.score || 0);
  });

  const boardWords: string[] = myRoleData?.boardWords || gameState.boardWords || [];
  const isChameleon = Boolean(myRoleData?.isChameleon);
  const secretWord = myRoleData?.word || null;
  const totalRounds = gameState.totalRounds || gameState.settings?.roundCount || 3;
  const phase: string = gameState.phase;

  const readyIds: string[] = gameState.readyIds || [];
  const discussionReadyIds: string[] = gameState.discussionReadyIds || [];
  const isReady = readyIds.includes(currentUserId);
  const isDiscussionReady = discussionReadyIds.includes(currentUserId);

  const submitClue = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = clueInput.trim();
    if (!trimmed || hasSubmittedClue || isSpectator) return;
    socket?.emit('game:clue:submit', { code, text: trimmed });
    setHasSubmittedClue(true);
  };

  const submitVote = (votedForId: string) => {
    if (isSpectator) return;
    setMyVote(votedForId);
    socket?.emit('game:vote:submit', { code, votedForId });
  };

  const submitGuess = (wordToGuess: string) => {
    const trimmed = wordToGuess.trim();
    if (!trimmed) return;
    socket?.emit('game:chameleonGuess', { code, guess: trimmed });
  };

  const handleClueReaction = (clueUserId: string, reactionType: 'sus' | 'vague' | 'agree') => {
    socket?.emit('game:clue_reaction', { code, clueUserId, reactionType });
  };

  const formatTimer = (s: number) =>
    `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  const urgent = timeLeft > 0 && timeLeft <= 10;

  const renderTopBar = () => (
    <div className="relative z-30 flex items-center justify-between gap-2 px-3 sm:px-4 py-2.5 bg-[#0f172a]/90 border border-[#94a3b8]/20 rounded-xl shrink-0">
      <div className="flex items-center gap-2 min-w-0 flex-wrap">
        <span className="text-xs sm:text-sm font-black tracking-wider text-[#f8fafc] uppercase whitespace-nowrap">
          R{gameState.currentRoundNumber} / {totalRounds}
        </span>

        {gameState.category && (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#3b82f6]/15 border border-[#60a5fa]/40 text-[#93c5fd] text-[10px] sm:text-xs font-extrabold uppercase tracking-wider">
            <span className="w-1.5 h-1.5 rounded-full bg-[#60a5fa]" />
            {gameState.category}
          </span>
        )}

        {phase !== 'game_over' && myRoleData && !isSpectator && (
          isChameleon ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#f43f5e]/15 border border-[#fb7185]/45 text-[#fda4af] text-[10px] sm:text-xs font-extrabold uppercase tracking-wider">
              <span className="w-1.5 h-1.5 rounded-full bg-[#fb7185]" />
              Chameleon
            </span>
          ) : secretWord ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#10b981]/15 border border-[#34d399]/45 text-[#6ee7b7] text-[10px] sm:text-xs font-extrabold uppercase tracking-wider">
              <span className="w-1.5 h-1.5 rounded-full bg-[#34d399]" />
              Target: {secretWord}
            </span>
          ) : null
        )}
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {timeLeft > 0 && phase !== 'reveal' && phase !== 'game_over' && (
          <span
            className={`px-2.5 py-1 rounded-lg font-mono text-xs sm:text-sm font-extrabold tabular-nums border ${
              urgent
                ? 'bg-[#f43f5e]/20 border-[#fb7185]/50 text-[#fda4af] animate-pulse'
                : 'bg-[#1e293b]/80 border-[#94a3b8]/25 text-[#f8fafc]'
            }`}
          >
            {formatTimer(timeLeft)}
          </span>
        )}

        {/* Compact clickable player-count popover (no persistent right sidebar) */}
        <div className="relative" ref={popoverRef}>
          <button
            type="button"
            onClick={() => setPlayersOpen((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-extrabold transition-colors ${
              playersOpen
                ? 'bg-[#10b981]/15 border-[#34d399]/50 text-[#6ee7b7]'
                : 'bg-[#1e293b]/80 border-[#94a3b8]/25 text-[#e2e8f0] hover:border-[#34d399]/40'
            }`}
            aria-label="Players"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            <span>{players.length}</span>
          </button>

          {playersOpen && (
            <div className="absolute right-0 mt-2 w-64 max-h-80 overflow-y-auto rounded-xl bg-[#0f172a] border border-[#94a3b8]/25 shadow-2xl p-2 z-50">
              <div className="px-2 py-1.5 text-[10px] font-black uppercase tracking-widest text-[#94a3b8] border-b border-[#94a3b8]/15 mb-1">
                Players ({players.length})
              </div>
              <div className="flex flex-col gap-1">
                {sortedPlayersForMenu.map((p) => {
                  const isP_Host = String(p.id) === hostIdStr;
                  const submitted =
                    phase === 'clue_writing' && submittedPlayers.has(String(p.id));
                  const voted =
                    phase === 'voting' &&
                    (gameState.votes || []).some((v: any) => String(v.voterId) === String(p.id));
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={(e) => onPlayerClick?.(String(p.id), e)}
                      className="flex items-center gap-2.5 px-2 py-1.5 rounded-lg hover:bg-[#1e293b]/80 text-left transition-colors w-full"
                    >
                      <div className="relative shrink-0">
                        <img
                          src={getAvatarUrl(p.avatarUrl) || getDefaultAvatarUrl(p.username)}
                          alt=""
                          className={`w-7 h-7 rounded-full object-cover border ${
                            p.isOnline === false ? 'border-[#f43f5e]/50 opacity-50' : 'border-[#34d399]/50'
                          }`}
                        />
                        <span
                          className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border border-[#0f172a] ${
                            p.isOnline === false ? 'bg-[#f43f5e]' : 'bg-[#22c55e]'
                          }`}
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold text-[#f8fafc] truncate">
                            {p.username}
                          </span>
                          {isP_Host && (
                            <span className="text-[9px] font-black uppercase px-1 py-0.2 rounded bg-[#f59e0b]/20 text-[#fde68a]">
                              Host
                            </span>
                          )}
                          {(submitted || voted) && (
                            <span className="text-[9px] font-black uppercase px-1 rounded bg-[#22c55e]/20 text-[#86efac]">
                              Done
                            </span>
                          )}
                        </div>
                      </div>
                      <span className="text-xs font-extrabold text-[#cbd5e1] tabular-nums shrink-0">
                        {p.score || 0}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  const renderGrid = (interactive = false) => (
    <div className="w-full max-w-[440px] mx-auto aspect-square p-2.5 sm:p-3.5 rounded-2xl bg-[#0f172a]/90 border border-[#94a3b8]/25 grid grid-cols-3 gap-2 sm:gap-2.5">
      {boardWords.map((bw, idx) => (
        <AnimatedWordCard
          key={`${bw}-${idx}`}
          word={bw}
          isSecret={!isChameleon && bw === secretWord && phase !== 'chameleon_guess'}
          isInteractive={interactive}
          isSelected={interactive && guessInput.trim().toLowerCase() === bw.trim().toLowerCase()}
          onSelect={(w) => {
            setGuessInput(w);
            submitGuess(w);
          }}
        />
      ))}
    </div>
  );

  // ── GAME OVER (Match Champion Leaderboard + Rounds Recap) ──
  if (phase === 'game_over') {
    const sorted = [...players].sort((a, b) => (b.score || 0) - (a.score || 0));
    const ranks = computeCompetitionRanks(sorted);
    const maxScore = sorted[0]?.score || 0;
    const winners = maxScore > 0 ? sorted.filter((p) => (p.score || 0) === maxScore) : [];
    const isTieMatch = winners.length > 1;

    const history: any[] = gameState.history || [];
    let agentRoundWins = 0;
    let chamRoundWins = 0;
    const playerStats: Record<string, { chamWins: number; agentWins: number }> = {};
    players.forEach((p) => {
      playerStats[String(p.id)] = { chamWins: 0, agentWins: 0 };
    });
    history.forEach((h) => {
      const impIds: string[] = (h.impostorIds || []).map(String);
      const agentsWon = h.winner === 'agents' || h.outcome === 'chameleon_caught';
      if (agentsWon) agentRoundWins += 1;
      else chamRoundWins += 1;
      players.forEach((p) => {
        const pid = String(p.id);
        const st = playerStats[pid];
        if (!st) return;
        if (impIds.includes(pid)) {
          if (!agentsWon) st.chamWins += 1;
        } else if (agentsWon) {
          st.agentWins += 1;
        }
      });
    });

    return (
      <div
        data-theme="classic"
        className="w-full h-full flex flex-col gap-3 bg-[#060b12] text-[#f8fafc] rounded-2xl p-3 sm:p-5 overflow-y-auto"
      >
        {renderTopBar()}

        <div className="max-w-2xl w-full mx-auto flex flex-col gap-4 py-2">
          {/* Hero */}
          <div className="rounded-2xl bg-[#0f172a] border border-[#94a3b8]/20 p-6 text-center flex flex-col items-center gap-3">
            <span className="text-[11px] font-black uppercase tracking-[0.2em] text-[#94a3b8]">
              Classic · {history.length} {history.length === 1 ? 'Round' : 'Rounds'}
            </span>
            <h2 className="text-3xl sm:text-4xl font-black text-[#f8fafc]">
              {winners.length === 0 ? 'Game Over' : isTieMatch ? 'Tie for 1st Place' : 'Match Champion'}
            </h2>

            {winners.length > 0 && (
              <div className="flex flex-wrap items-center justify-center gap-2">
                {winners.map((w) => (
                  <span
                    key={w.id}
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#f59e0b]/15 border border-[#fbbf24]/45 text-[#fde68a] font-extrabold text-sm"
                  >
                    <img
                      src={getAvatarUrl(w.avatarUrl) || getDefaultAvatarUrl(w.username)}
                      alt=""
                      className="w-6 h-6 rounded-full object-cover"
                    />
                    {w.username}
                  </span>
                ))}
              </div>
            )}

            <p className="text-sm font-semibold text-[#cbd5e1]">
              {winners.length > 0 ? `${maxScore} pts${isTieMatch ? ' each' : ''}` : 'Match complete'}
              {'  ·  '}
              Agents {agentRoundWins} – {chamRoundWins} Chameleon
            </p>
          </div>

          {/* Standings */}
          <div className="rounded-2xl bg-[#0f172a] border border-[#94a3b8]/20 overflow-hidden">
            <div className="flex items-center justify-between px-4 py-2.5 bg-[#1e293b]/70 border-b border-[#94a3b8]/15 text-[11px] font-black uppercase tracking-widest text-[#cbd5e1]">
              <span>Standings</span>
              <span>{sorted.length} players</span>
            </div>
            <div className="divide-y divide-[#94a3b8]/12">
              {sorted.map((p, idx) => {
                const rank = ranks[idx];
                const isLeader = rank === 1 && maxScore > 0;
                const st = playerStats[String(p.id)] || { chamWins: 0, agentWins: 0 };
                const parts = [];
                if (st.chamWins > 0) parts.push(`${st.chamWins} Cham`);
                if (st.agentWins > 0) parts.push(`${st.agentWins} Agent`);
                const note = parts.length > 0 ? `${parts.join(' · ')} ${st.chamWins + st.agentWins === 1 ? 'win' : 'wins'}` : '0 wins';
                return (
                  <div
                    key={p.id}
                    className={`flex items-center gap-3 px-4 py-3 ${isLeader ? 'bg-[#10b981]/10' : ''}`}
                  >
                    <span
                      className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-black shrink-0 ${
                        rank === 1
                          ? 'bg-[#f59e0b] text-[#04130b]'
                          : rank === 2
                          ? 'bg-[#cbd5e1] text-[#0f172a]'
                          : rank === 3
                          ? 'bg-[#ea580c] text-[#ffffff]'
                          : 'bg-[#1e293b] text-[#cbd5e1]'
                      }`}
                    >
                      {rank}
                    </span>
                    <img
                      src={getAvatarUrl(p.avatarUrl) || getDefaultAvatarUrl(p.username)}
                      alt=""
                      className="w-8 h-8 rounded-full object-cover border border-[#94a3b8]/25 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="font-bold text-sm text-[#f8fafc] truncate">{p.username}</div>
                      <div className="text-[11px] font-semibold text-[#94a3b8]">{note}</div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="font-black text-base text-[#f8fafc] tabular-nums">{p.score || 0}</span>
                      <span className="text-[11px] font-bold text-[#94a3b8] ml-1">pts</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-center">
            {canControlGame ? (
              <button
                type="button"
                onClick={() => socket?.emit('room:playAgain', { code })}
                className="px-8 py-3 rounded-xl bg-[#22c55e] hover:bg-[#16a34a] active:bg-[#15803d] text-[#04140c] font-black uppercase tracking-wider text-sm transition-colors"
              >
                Play Again
              </button>
            ) : (
              <span className="text-xs font-bold uppercase tracking-widest text-[#94a3b8]">
                Waiting for Host to start a new game
              </span>
            )}
          </div>

          {/* Rounds Recap */}
          {history.length > 0 && (
            <div className="rounded-2xl bg-[#0f172a] border border-[#94a3b8]/20 overflow-hidden">
              <div className="flex items-center justify-between px-4 py-2.5 bg-[#1e293b]/70 border-b border-[#94a3b8]/15 text-[11px] font-black uppercase tracking-widest text-[#cbd5e1]">
                <span>Rounds</span>
                <span>{history.length} {history.length === 1 ? 'Round' : 'Rounds'}</span>
              </div>
              <div className="divide-y divide-[#94a3b8]/12">
                {history.map((h) => {
                  const st = recapStatus(h.outcome);
                  const impId = h.impostorIds?.[0];
                  const cham = players.find((p) => String(p.id) === String(impId));
                  const guessNote = h.chameleonGuess
                    ? h.chameleonGuess === '(timed out)'
                      ? 'Timed out'
                      : h.outcome === 'chameleon_caught'
                      ? `Missed ${h.chameleonGuess}`
                      : `Guessed ${h.chameleonGuess}`
                    : null;
                  return (
                    <div key={h.round} className="grid grid-cols-[36px_1fr_auto_auto] items-center gap-3 px-4 py-3 text-sm">
                      <span className="text-xs font-black px-1.5 py-1 rounded bg-[#1e293b] text-[#e2e8f0] text-center">
                        R{h.round}
                      </span>
                      <div className="min-w-0">
                        <div className="font-extrabold text-[#f8fafc] truncate">{h.secretWord || '—'}</div>
                        <div className="text-xs text-[#cbd5e1] truncate">
                          {[h.category, guessNote].filter(Boolean).join(' · ')}
                        </div>
                      </div>
                      <span className="text-xs font-bold text-[#fda4af] truncate max-w-[110px]">
                        {cham ? `Cham: ${cham.username}` : ''}
                      </span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase border ${st.color}`}>
                        {st.text}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ── MAIN ACTIVE STAGE ──
  return (
    <div
      data-theme="classic"
      className="w-full h-full flex flex-col gap-3 bg-[#060b12] text-[#f8fafc] rounded-2xl p-3 sm:p-4 overflow-y-auto"
    >
      {renderTopBar()}

      {/* 1. ROLE REVEAL */}
      {phase === 'assigning_roles' && (
        <div className="flex-1 flex flex-col items-center justify-center gap-5 py-4 max-w-xl mx-auto w-full">
          <div
            className={`w-full rounded-2xl border p-6 text-center ${
              isChameleon
                ? 'bg-[#f43f5e]/12 border-[#fb7185]/45'
                : 'bg-[#10b981]/12 border-[#34d399]/45'
            }`}
          >
            <p className="text-[11px] font-black uppercase tracking-[0.22em] text-[#cbd5e1] mb-2">
              Your Role · {gameState.category}
            </p>
            <h2
              className={`text-3xl sm:text-4xl font-black uppercase tracking-wider mb-2 ${
                isChameleon ? 'text-[#fda4af]' : 'text-[#6ee7b7]'
              }`}
            >
              {isSpectator ? 'Spectator' : isChameleon ? 'The Chameleon' : 'Secret Agent'}
            </h2>
            <p className="text-sm text-[#e2e8f0]">
              {isSpectator
                ? 'Watch the clues and enjoy the round.'
                : isChameleon
                ? 'You do NOT know the secret word. Blend in and watch for your 1 random Agent hint peek!'
                : `Secret word: ${secretWord || '—'}`}
            </p>
          </div>

          {renderGrid(false)}

          {!isSpectator && (
            <button
              type="button"
              disabled={isReady}
              onClick={() => socket?.emit('game:ready', { code })}
              className={`px-8 py-3 rounded-xl font-black uppercase tracking-wider text-sm transition-colors ${
                isReady
                  ? 'bg-[#1e293b] text-[#6ee7b7] border border-[#34d399]/40 cursor-default'
                  : 'bg-[#22c55e] hover:bg-[#16a34a] active:bg-[#15803d] text-[#04140c]'
              }`}
            >
              {isReady
                ? `Ready (${readyIds.length}/${onlineActive.length})`
                : `I'm Ready (${readyIds.length}/${onlineActive.length})`}
            </button>
          )}
        </div>
      )}

      {/* 2. SIMULTANEOUS CLUE WRITING */}
      {phase === 'clue_writing' && (
        <div className="flex-1 flex flex-col lg:flex-row items-center lg:items-start justify-center gap-5 py-2 max-w-5xl mx-auto w-full">
          <div className="w-full lg:flex-1 flex flex-col gap-3">
            {renderGrid(false)}
          </div>

          <div className="w-full lg:w-[380px] flex flex-col gap-3">
            {/* Chameleon private hint peek */}
            {isChameleon && chameleonPeek && (
              <div className="rounded-xl bg-[#f59e0b]/15 border border-[#fbbf24]/45 p-4">
                <div className="text-[10px] font-black uppercase tracking-widest text-[#fde68a] mb-1">
                  Private Hint Peek
                </div>
                <div className="text-lg font-black text-[#f8fafc]">
                  "{chameleonPeek.text}"
                </div>
                <div className="text-xs text-[#cbd5e1] mt-1">
                  From a random Agent — use it carefully!
                </div>
              </div>
            )}

            {/* Simultaneous Clue Submission Box */}
            <div className="rounded-2xl bg-[#0f172a] border border-[#94a3b8]/20 p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase tracking-widest text-[#e2e8f0]">
                  Drop Your Clue
                </span>
                <span className="text-xs font-bold text-[#94a3b8]">
                  {submittedPlayers.size}/{onlineActive.length} submitted
                </span>
              </div>

              {isSpectator ? (
                <p className="text-sm text-[#cbd5e1]">Waiting for players to submit clues...</p>
              ) : hasSubmittedClue ? (
                <div className="rounded-xl bg-[#10b981]/12 border border-[#34d399]/40 p-3 text-sm font-bold text-[#6ee7b7]">
                  Clue locked in. Waiting for everyone else...
                </div>
              ) : (
                <form onSubmit={submitClue} className="flex gap-2">
                  <input
                    type="text"
                    value={clueInput}
                    onChange={(e) => setClueInput(e.target.value)}
                    placeholder="Enter 1-word clue..."
                    maxLength={28}
                    autoFocus
                    className="flex-1 px-3 py-2.5 rounded-xl bg-[#060b12] border border-[#94a3b8]/25 text-[#f8fafc] placeholder:text-[#64748b] font-semibold focus:outline-none focus:border-[#22c55e]"
                  />
                  <button
                    type="submit"
                    disabled={!clueInput.trim()}
                    className="px-4 py-2.5 rounded-xl bg-[#22c55e] hover:bg-[#16a34a] active:bg-[#15803d] text-[#04140c] font-black uppercase tracking-wider text-xs disabled:opacity-40"
                  >
                    Submit
                  </button>
                </form>
              )}

              {/* Submission roster */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                {activePlayers.map((p) => {
                  const done = submittedPlayers.has(String(p.id));
                  return (
                    <span
                      key={p.id}
                      className={`px-2 py-1 rounded-full text-[11px] font-bold border ${
                        done
                          ? 'bg-[#10b981]/15 border-[#34d399]/45 text-[#6ee7b7]'
                          : 'bg-[#1e293b]/70 border-[#94a3b8]/20 text-[#94a3b8]'
                      }`}
                    >
                      {p.username} {done ? '✓' : ''}
                    </span>
                  );
                })}
              </div>
            </div>

            {/* Agents-only live clue feed */}
            {!isChameleon && clueFeed.length > 0 && (
              <div className="rounded-2xl bg-[#0f172a] border border-[#94a3b8]/20 p-4 flex flex-col gap-2">
                <div className="text-[10px] font-black uppercase tracking-widest text-[#6ee7b7]">
                  Agents Live Feed
                </div>
                {clueFeed.map((item) => (
                  <div
                    key={item.userId}
                    className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#1e293b]/70 border border-[#94a3b8]/15"
                  >
                    <span className="text-xs font-bold text-[#cbd5e1]">{item.username}</span>
                    <span className="text-sm font-extrabold text-[#f8fafc]">{item.text}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3. DISCUSSION (NO Call Vote Early — Ready to Vote Roster ONLY) */}
      {phase === 'discussion' && (
        <div className="flex-1 flex flex-col lg:flex-row items-center lg:items-start justify-center gap-5 py-2 max-w-5xl mx-auto w-full">
          <div className="w-full lg:w-[360px] shrink-0">{renderGrid(false)}</div>

          <div className="w-full lg:flex-1 flex flex-col gap-3">
            <div className="rounded-2xl bg-[#0f172a] border border-[#94a3b8]/20 p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs font-black uppercase tracking-widest text-[#e2e8f0]">
                  Submitted Clues
                </h3>
                <span className="text-xs font-semibold text-[#94a3b8]">
                  Discuss &amp; react
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {(gameState.clues || []).map((c: any) => {
                  const p = players.find((pl) => String(pl.id) === String(c.userId));
                  const reactions: any[] = c.reactions || [];
                  const reactionDefs: { type: 'sus' | 'vague' | 'agree'; label: string; activeCls: string }[] = [
                    { type: 'sus', label: 'Sus', activeCls: 'bg-[#f43f5e]/20 border-[#fb7185]/50 text-[#fda4af]' },
                    { type: 'vague', label: 'Vague', activeCls: 'bg-[#f59e0b]/20 border-[#fbbf24]/50 text-[#fde68a]' },
                    { type: 'agree', label: 'Agree', activeCls: 'bg-[#10b981]/20 border-[#34d399]/50 text-[#6ee7b7]' },
                  ];
                  return (
                    <div
                      key={c.userId}
                      className="rounded-xl bg-[#1e293b]/70 border border-[#94a3b8]/20 p-3 flex flex-col gap-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#cbd5e1] truncate">
                          {p?.username || c.username || 'Player'}
                        </span>
                        <span className={`text-sm font-black ${c.skipped ? 'text-[#94a3b8] italic' : 'text-[#f8fafc]'}`}>
                          {c.text}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {reactionDefs.map((rd) => {
                          const count = reactions.filter((r) => r.type === rd.type).length;
                          const mine = reactions.some(
                            (r) => String(r.userId) === currentUserId && r.type === rd.type
                          );
                          return (
                            <button
                              key={rd.type}
                              type="button"
                              onClick={() => handleClueReaction(String(c.userId), rd.type)}
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold border transition-colors ${
                                mine
                                  ? rd.activeCls
                                  : 'bg-[#0f172a] border-[#94a3b8]/20 text-[#94a3b8] hover:text-[#f8fafc]'
                              }`}
                            >
                              {rd.label}{count > 0 ? ` ${count}` : ''}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Ready to Vote Roster (replaces Call Vote Early) */}
            <div className="rounded-2xl bg-[#0f172a] border border-[#94a3b8]/20 p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div>
                  <div className="text-xs font-black uppercase tracking-widest text-[#e2e8f0]">
                    Ready to Vote
                  </div>
                  <div className="text-xs text-[#94a3b8] mt-0.5">
                    Voting starts when everyone is ready or the timer expires.
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-[#1e293b] border border-[#94a3b8]/25 text-xs font-black text-[#f8fafc]">
                  {discussionReadyIds.length} / {onlineActive.length} Ready
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {activePlayers.map((p) => {
                  const rdy = discussionReadyIds.includes(String(p.id));
                  return (
                    <span
                      key={p.id}
                      className={`px-2.5 py-1 rounded-full text-xs font-bold border ${
                        rdy
                          ? 'bg-[#10b981]/15 border-[#34d399]/45 text-[#6ee7b7]'
                          : 'bg-[#1e293b]/70 border-[#94a3b8]/20 text-[#94a3b8]'
                      }`}
                    >
                      {p.username} {rdy ? '· Ready' : ''}
                    </span>
                  );
                })}
              </div>

              {!isSpectator && (
                <button
                  type="button"
                  disabled={isDiscussionReady}
                  onClick={() => socket?.emit('game:discussion_ready', { code })}
                  className={`w-full py-3 rounded-xl font-black uppercase tracking-wider text-xs transition-colors ${
                    isDiscussionReady
                      ? 'bg-[#1e293b] text-[#6ee7b7] border border-[#34d399]/40 cursor-default'
                      : 'bg-[#22c55e] hover:bg-[#16a34a] active:bg-[#15803d] text-[#04140c]'
                  }`}
                >
                  {isDiscussionReady ? 'Waiting for Others...' : 'Ready to Vote'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 4. VOTING (No Skip in Classic) */}
      {phase === 'voting' && (
        <div className="flex-1 flex flex-col items-center justify-center gap-4 py-4 max-w-2xl mx-auto w-full">
          <div className="text-center">
            <h2 className="text-2xl sm:text-3xl font-black text-[#f8fafc] uppercase tracking-wider">
              Who is the Chameleon?
            </h2>
            <p className="text-xs font-bold text-[#94a3b8] mt-1">
              {(gameState.votes || []).length} / {onlineActive.length} voted
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 w-full">
            {activePlayers.map((p) => {
              const pid = String(p.id);
              const selected = myVote === pid;
              const clueObj = (gameState.clues || []).find((c: any) => String(c.userId) === pid);
              return (
                <button
                  key={pid}
                  type="button"
                  disabled={isSpectator}
                  onClick={() => submitVote(pid)}
                  className={`flex flex-col items-center gap-2 p-4 rounded-2xl border transition-all ${
                    selected
                      ? 'bg-[#f43f5e]/20 border-[#fb7185] text-[#f8fafc]'
                      : 'bg-[#0f172a] border-[#94a3b8]/25 hover:border-[#fb7185]/60 text-[#f8fafc]'
                  }`}
                >
                  <img
                    src={getAvatarUrl(p.avatarUrl) || getDefaultAvatarUrl(p.username)}
                    alt=""
                    className="w-12 h-12 rounded-full object-cover border border-[#94a3b8]/30"
                  />
                  <span className="font-bold text-sm truncate max-w-full">{p.username}</span>
                  {clueObj && (
                    <span className="text-[11px] font-semibold text-[#cbd5e1] truncate max-w-full">
                      "{clueObj.text}"
                    </span>
                  )}
                  {selected && (
                    <span className="text-[10px] font-black uppercase tracking-wider text-[#fda4af]">
                      Voted
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 5. CHAMELEON GUESS (30s — Type OR Tap 3×3 Quick-Pick Chip) */}
      {phase === 'chameleon_guess' && (
        <div className="flex-1 flex flex-col items-center justify-center gap-5 py-4 max-w-xl mx-auto w-full">
          <div className="w-full rounded-2xl bg-[#f43f5e]/12 border border-[#fb7185]/45 p-5 text-center">
            <p className="text-[11px] font-black uppercase tracking-[0.2em] text-[#fda4af] mb-1">
              Chameleon Caught!
            </p>
            <h2 className="text-2xl sm:text-3xl font-black text-[#f8fafc]">
              {isChameleon ? 'Final Chance: Guess the Word!' : "Waiting for Chameleon's Guess"}
            </h2>
            <p className="text-sm text-[#e2e8f0] mt-1">
              {isChameleon
                ? 'Type the secret word or tap a tile on the 3×3 grid below.'
                : 'If they miss, every Agent scores +50 pts. If they nail it, Chameleon steals +100 pts!'}
            </p>
          </div>

          {isChameleon && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitGuess(guessInput);
              }}
              className="w-full flex gap-2"
            >
              <input
                type="text"
                value={guessInput}
                onChange={(e) => setGuessInput(e.target.value)}
                placeholder="Type secret word..."
                maxLength={40}
                autoFocus
                className="flex-1 px-4 py-3 rounded-xl bg-[#0f172a] border border-[#fb7185]/50 text-[#f8fafc] placeholder:text-[#64748b] font-bold focus:outline-none focus:border-[#fb7185]"
              />
              <button
                type="submit"
                disabled={!guessInput.trim()}
                className="px-6 py-3 rounded-xl bg-[#e11d48] hover:bg-[#be123c] text-white font-black uppercase tracking-wider text-xs disabled:opacity-40"
              >
                Guess
              </button>
            </form>
          )}

          {renderGrid(isChameleon)}
        </div>
      )}

      {/* 6. ROUND REVEAL */}
      {phase === 'reveal' && (
        <div className="flex-1 flex flex-col items-center justify-center gap-5 py-4 max-w-xl mx-auto w-full">
          <div className="w-full rounded-2xl bg-[#0f172a] border border-[#94a3b8]/25 p-6 text-center flex flex-col gap-3">
            <span
              className={`inline-block mx-auto px-3 py-1 rounded-full text-xs font-black uppercase tracking-widest border ${
                recapStatus(gameState.outcome).color
              }`}
            >
              {gameState.outcome === 'chameleon_caught'
                ? 'Agents Win Round (+50 each)'
                : gameState.outcome === 'chameleon_caught_but_guessed'
                ? 'Chameleon Stole Round (+100)'
                : gameState.outcome === 'tie_chameleon_escaped'
                ? 'Tie — Chameleon Escaped (+100)'
                : 'Chameleon Escaped (+100)'}
            </span>

            <h2 className="text-2xl sm:text-3xl font-black text-[#f8fafc]">
              Secret Word: <span className="text-[#6ee7b7]">{gameState.secretWord}</span>
            </h2>

            <p className="text-sm text-[#cbd5e1]">
              The Chameleon was{' '}
              <strong className="text-[#fda4af]">
                {players.find((p) => String(p.id) === String(gameState.chameleonId))?.username || 'Unknown'}
              </strong>
              {gameState.chameleonGuess ? ` · Guess: "${gameState.chameleonGuess}"` : ''}
            </p>
          </div>

          <div className="w-full rounded-2xl bg-[#0f172a] border border-[#94a3b8]/20 p-4">
            <div className="text-[10px] font-black uppercase tracking-widest text-[#94a3b8] mb-2">
              Scores
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {players.map((p) => {
                const delta = gameState.scoreDeltas?.[String(p.id)] || 0;
                return (
                  <div
                    key={p.id}
                    className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#1e293b]/70 border border-[#94a3b8]/15"
                  >
                    <span className="text-xs font-bold text-[#f8fafc] truncate">{p.username}</span>
                    <span className="text-xs font-black text-[#e2e8f0] tabular-nums shrink-0 ml-2">
                      {p.score || 0}
                      {delta > 0 && <span className="text-[#34d399] ml-1">+{delta}</span>}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {canControlGame ? (
            <button
              type="button"
              onClick={() => socket?.emit('room:nextRound', { code })}
              className="px-8 py-3 rounded-xl bg-[#22c55e] hover:bg-[#16a34a] active:bg-[#15803d] text-[#04140c] font-black uppercase tracking-wider text-sm transition-colors"
            >
              {gameState.currentRoundNumber >= totalRounds ? 'View Final Results' : 'Next Round'}
            </button>
          ) : (
            <span className="text-xs font-bold uppercase tracking-widest text-[#94a3b8]">
              Waiting for Host to start the next round...
            </span>
          )}
        </div>
      )}
    </div>
  );
}
