import { useState, useMemo, useEffect, useRef } from 'react';
import { getAvatarUrl, getDefaultAvatarUrl } from '../../utils/avatar';
import GirgitCountdownRing from '../components/GirgitCountdownRing';
import type { GirgitPublicState, GirgitWordReveal } from '../../../shared/girgit';

interface Props {
  state: GirgitPublicState;
  reveal: GirgitWordReveal | null;
  currentUserId: string;
  timeLeft: number;
  hasSubmittedClue: boolean;
  onSubmitClue: (text: string) => void;
  timerSeconds: number;
  totalRounds: number;
}

export default function ClueTurnsPhase({
  state,
  reveal,
  currentUserId,
  timeLeft,
  hasSubmittedClue,
  onSubmitClue,
  timerSeconds,
  totalRounds,
}: Props) {
  const [input, setInput] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const currentTurnId = state.currentClueTurnUserId;
  const isMyTurn = currentTurnId === currentUserId;

  const currentPlayer = (state.players || []).find((p) => p.id === currentTurnId);
  const avatarSrc =
    getAvatarUrl(currentPlayer?.avatarUrl) ||
    getDefaultAvatarUrl(currentPlayer?.username ?? 'unknown');

  const doneCount = (state.clues || []).length;
  const totalCount = state.clueOrder.length;
  
  // Validation
  const validateAndSubmit = () => {
    const trimmed = input.trim();
    if (trimmed.length === 0) return;
    
    // Check for multiple words
    if (trimmed.split(/\s+/).length > 1) {
      setErrorMsg("Your clue must be exactly one word!");
      return;
    }

    // Check if it's the exact secret word (case insensitive)
    if (reveal?.word && trimmed.toLowerCase() === reveal.word.toLowerCase()) {
      setErrorMsg("You cannot use the exact secret word!");
      return;
    }
    
    onSubmitClue(trimmed);
    setInput('');
    setErrorMsg('');
  };

  const canSubmit = isMyTurn && !hasSubmittedClue && input.trim().length > 0;

  // Auto-scroll the clue board
  const boardEndRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (boardEndRef.current) {
      boardEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [(state.clues || []).length]);

  // Aggregate past rounds + current round
  const history = useMemo(() => {
    const rounds: { roundNumber: number; clues: any[]; eliminatedId?: string | null }[] = [];
    
    if (state.pastRounds) {
      state.pastRounds.forEach((pr: any) => {
        rounds.push({
          roundNumber: pr.roundNumber,
          clues: pr.clues || [],
          eliminatedId: pr.eliminatedId
        });
      });
    }
    
    // Build the current round board
    const currentRoundClues = state.clueOrder.map((userId: string) => {
      const submittedClue = state.clues?.find((c: any) => c?.userId === userId);
      if (submittedClue) return submittedClue;
      return { userId, text: null }; // null means not submitted yet
    });

    rounds.push({
      roundNumber: state.currentRoundNumber,
      clues: currentRoundClues,
      eliminatedId: null
    });
    
    return rounds;
  }, [state.pastRounds, state.clues, state.currentRoundNumber]);
  
  const eliminatedUserIds = useMemo(() => {
    const set = new Set<string>();
    state.pastRounds?.forEach((pr: any) => {
      if (pr.eliminatedId) set.add(pr.eliminatedId);
    });
    return set;
  }, [state.pastRounds]);

  const isUrgent = timeLeft <= 5 && timeLeft > 0;

  return (
    <div className="flex flex-col h-full gap-2 sm:gap-4 overflow-hidden relative min-h-0">
      {/* 5-second warning pulse overlay */}
      {isUrgent && isMyTurn && (
        <div className="absolute inset-0 pointer-events-none rounded-2xl bg-red-500/5 animate-[pulse_1s_ease-in-out_infinite] z-0 ring-4 ring-red-500/30" />
      )}

      {/* ── EYEBROW HEADER ── */}
      <div className="flex items-center justify-between shrink-0 relative z-10 px-2 mt-1 sm:mt-0">
        <p className="text-[10px] sm:text-xs font-semibold text-girgit-accent/90 uppercase tracking-wider truncate mr-2">
          ROUND {state.currentRoundNumber} OF {totalRounds} · CLUE {doneCount + 1} / {totalCount}
        </p>
      </div>

      {/* ── CLUE BOARD (Scrollable Area) ── */}
      <div className="flex-1 overflow-y-auto px-2 sm:px-4 lg:px-6 pb-2 sm:pb-6 space-y-4 sm:space-y-8 relative z-10 girgit-scroll">
        {history.map((round, rIdx) => (
          <div key={`round-${round.roundNumber}`} className="space-y-3 sm:space-y-4">
            {/* Round Divider */}
            <div className="flex items-center gap-2 sm:gap-4 py-1 sm:py-2 mt-1 sm:mt-2">
              <div className={`flex-1 h-px ${round.roundNumber === state.currentRoundNumber ? 'bg-white/40' : 'bg-girgit-surface-2 opacity-20'}`} />
              <span className={`text-[10px] sm:text-xs font-semibold uppercase tracking-wide whitespace-nowrap ${
                round.roundNumber === state.currentRoundNumber 
                  ? 'text-white px-2.5 sm:px-3 py-1 rounded-full bg-white/10 border border-white/20 shadow-[0_0_15px_rgba(255,255,255,0.2)]' 
                  : 'text-girgit-accent/80'
              }`}>
                {round.roundNumber === state.currentRoundNumber ? `Current Round · ${round.roundNumber}` : `Round ${round.roundNumber} History`}
              </span>
              <div className={`flex-1 h-px ${round.roundNumber === state.currentRoundNumber ? 'bg-white/40' : 'bg-girgit-surface-2 opacity-20'}`} />
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
              {round.clues.map((clue: any, cIdx: number) => {
                if (!clue) return null;
                const p = (state.players || []).find(pl => pl?.id === clue.userId);
                const isMe = clue.userId === currentUserId;
                const isEliminated = eliminatedUserIds.has(clue.userId);
                
                const ava = getAvatarUrl(p?.avatarUrl) || getDefaultAvatarUrl(p?.username ?? cIdx);
                const isSystemClue = clue.text === '*time ran out*' || clue.text === '*offline*';
                
                const isOtherGirgit = reveal?.isGirgit && reveal.girgitIds?.includes(clue.userId);
                
                const isCurrentTurn = state.currentClueTurnUserId === clue.userId && round.roundNumber === state.currentRoundNumber;
                
                return (
                  <div 
                    key={`clue-${rIdx}-${cIdx}`} 
                    className={`flex items-start gap-3 sm:gap-4 p-3 sm:p-4 rounded-2xl sm:rounded-3xl border transition-all shadow-md relative overflow-hidden ${
                      isEliminated 
                        ? 'opacity-40 grayscale border-white/5 bg-white/[0.01]' 
                        : isCurrentTurn
                          ? 'border-white bg-white/10 shadow-[0_0_30px_rgba(255,255,255,0.15)] ring-2 ring-white/50 z-10'
                          : clue.text === null
                            ? 'border-white/5 bg-white/[0.01] opacity-60'
                            : isMe 
                              ? 'border-girgit-accent bg-girgit-surface-2/40 hover:shadow-lg' 
                              : isOtherGirgit
                                ? 'border-girgit-accent/30 bg-girgit-accent/5 hover:shadow-lg'
                                : 'border-white/10 bg-white/[0.03] hover:shadow-lg'
                    }`}
                  >
                    {isCurrentTurn && (
                      <div className="absolute inset-0 bg-white/5 animate-pulse" />
                    )}
                    <div className="relative shrink-0 z-10">
                      <img src={ava} className={`w-10 h-10 sm:w-12 sm:h-12 rounded-full object-cover ${isOtherGirgit ? 'ring-2 ring-girgit-accent/50' : ''} ${isCurrentTurn ? 'ring-2 ring-white shadow-[0_0_15px_rgba(255,255,255,0.5)]' : ''}`} alt="" />
                      {isEliminated && (
                        <div className="absolute -bottom-1 -right-1 bg-black/80 rounded-full p-1 sm:p-1.5 border border-white/20 shadow-md">
                          <svg viewBox="0 0 512 512" fill="currentColor" className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 text-white/70">
                            <path d="M416 208c0-45.9-14.9-88.3-40-122.7C343.8 41.7 296 16 242.6 16 131 16 40 107 40 218.6c0 51.5 19.3 98.4 51 133.7l-42 61.2c-4 5.9-4.2 13.5-.5 19.5 3.6 6 10 9.7 17 9.7h46.6c4.6 31 31.6 55.3 64.1 55.3h160c32.5 0 59.5-24.3 64.1-55.3H448c7 0 13.4-3.7 17-9.7 3.6-6 3.5-13.6-.5-19.5l-42-61.2C454.2 316.9 472 264.4 472 208H416zM176 256c-26.5 0-48-21.5-48-48s21.5-48 48-48 48 21.5 48 48-21.5 48-48 48zm160 0c-26.5 0-48-21.5-48-48s21.5-48 48-48 48 21.5 48 48-21.5 48-48 48z"/>
                          </svg>
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0 flex flex-col justify-center z-10">
                      <div className="flex items-center gap-1.5 sm:gap-2 mb-1 sm:mb-1.5">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className={`text-xs sm:text-sm font-bold tracking-wide truncate ${isMe ? 'text-girgit-accent' : isOtherGirgit ? 'text-girgit-accent' : isCurrentTurn ? 'text-white' : 'text-white/60'}`}>
                            {isMe ? 'You' : p?.username || 'Unknown'}
                          </span>
                          {isOtherGirgit && !isMe && (
                            <span className="px-1.5 py-0.5 rounded-md bg-girgit-accent/20 border border-girgit-accent/30 text-[8px] sm:text-[9px] font-black uppercase tracking-widest text-girgit-accent shrink-0">
                              Girgit
                            </span>
                          )}
                        </div>
                      </div>
                      <div className={`text-sm sm:text-base lg:text-lg font-black break-words leading-tight ${isSystemClue || (clue.text === null && !isCurrentTurn) ? 'text-white/30 text-xs sm:text-sm' : 'text-white'}`}>
                        {isSystemClue 
                          ? <span className="italic">{clue.text === '*time ran out*' ? 'No clue (Timeout)' : 'Offline'}</span>
                          : clue.text === null
                            ? (isCurrentTurn ? (
                                <div className="flex items-center gap-2 mt-0.5">
                                  <span className="flex items-center justify-center bg-white text-black px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-md sm:rounded-lg text-[10px] sm:text-xs font-black uppercase tracking-widest shadow-[0_0_10px_rgba(255,255,255,0.4)]">
                                    <svg className="w-2.5 h-2.5 sm:w-3 sm:h-3 mr-1.5 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                                    Writing
                                  </span>
                                </div>
                              ) : (
                                <span className="flex items-center gap-1.5 text-[10px] sm:text-xs font-bold uppercase tracking-widest italic opacity-60">
                                  <svg className="w-3 h-3 sm:w-3.5 sm:h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                                  Waiting Turn
                                </span>
                              ))
                            : clue.text}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
        <div ref={boardEndRef} className="h-4" />
      </div>

      {/* ── ACTIVE TURN BAR ── */}
      <div className="shrink-0 rounded-2xl bg-black/60 border border-girgit-border p-3 sm:p-4 relative z-10 flex flex-col sm:flex-row items-center gap-3 sm:gap-4 shadow-[0_0_15px_var(--girgit-accent-glow)] backdrop-blur-md">
        
        {/* Active Player Info & Ring */}
        <div className="flex items-center gap-3 sm:gap-4 w-full sm:w-auto">
          <div className="relative shrink-0">
            {/* Using a wrapper to handle responsive size since size prop doesn't take tailwind breakpoints directly */}
            <div className="sm:hidden">
              <GirgitCountdownRing seconds={timeLeft} totalSeconds={timerSeconds} size={48} strokeWidth={3} />
            </div>
            <div className="hidden sm:block">
              <GirgitCountdownRing seconds={timeLeft} totalSeconds={timerSeconds} size={56} strokeWidth={4} />
            </div>
            <div className="absolute inset-0 flex items-center justify-center p-1">
              <img src={avatarSrc} className="w-[calc(100%-8px)] h-[calc(100%-8px)] rounded-full object-cover" alt="" />
            </div>
            {isUrgent && <div className="absolute inset-0 rounded-full ring-4 ring-red-500 animate-ping opacity-50 pointer-events-none" />}
          </div>
          <div className="flex-1 min-w-0 flex flex-col">
            <span className="text-[9px] sm:text-[10px] text-girgit-accent font-black tracking-widest uppercase">
              {isMyTurn ? 'Your Turn' : 'Active Speaker'}
            </span>
            <span className="text-xs sm:text-sm font-bold text-white truncate">
              {isMyTurn ? 'Type your clue' : currentPlayer?.username}
            </span>
          </div>
        </div>

        {/* Input or Status */}
        <div className="flex-1 w-full">
          {isMyTurn ? (
            hasSubmittedClue ? (
              <div className="flex items-center justify-center h-full px-3 sm:px-4 py-2.5 sm:py-3 rounded-xl bg-girgit-surface-2/30 border border-girgit-border">
                <span className="flex items-center gap-1.5 sm:gap-2 text-[10px] sm:text-xs text-girgit-accent font-black tracking-widest uppercase">
                  <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4 drop-shadow-[0_0_8px_rgba(188,166,255,0.5)]" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z" clipRule="evenodd" />
                  </svg>
                  Clue Submitted
                </span>
              </div>
            ) : (
              <div className="flex flex-col gap-1 w-full">
                <div className="flex w-full gap-2">
                  <input
                    type="text"
                    value={input}
                    onChange={(e) => { setInput(e.target.value); setErrorMsg(''); }}
                    onKeyDown={(e) => { if (e.key === 'Enter' && canSubmit) validateAndSubmit(); }}
                    placeholder="One single word..."
                    maxLength={40}
                    autoFocus
                    className={`flex-1 px-3 sm:px-4 py-2.5 sm:py-3 rounded-xl bg-white/[0.05] border text-white font-bold text-xs sm:text-sm focus:outline-none focus:shadow-[0_0_15px_var(--girgit-accent-glow)] transition-all ${errorMsg ? 'border-red-500/50' : 'border-girgit-border focus:border-girgit-accent'}`}
                  />
                  <button
                    onClick={validateAndSubmit}
                    disabled={!canSubmit}
                    className="px-4 sm:px-6 py-2.5 sm:py-3 rounded-xl font-black text-[10px] sm:text-xs tracking-widest uppercase transition-all disabled:opacity-40 shrink-0"
                    style={canSubmit ? {
                      background: 'linear-gradient(135deg, var(--girgit-muted, #594D99), var(--girgit-accent, #BCA6FF))',
                      boxShadow: '0 0 20px var(--girgit-accent-glow, rgba(188,166,255,0.35))',
                      color: 'white',
                    } : { background: 'rgba(255,255,255,0.05)', color: 'rgba(255,255,255,0.3)', border: '1px solid rgba(255,255,255,0.08)' }}
                  >
                    SEND
                  </button>
                </div>
                {errorMsg && (
                  <span className="text-[9px] sm:text-[10px] text-red-400 font-bold tracking-wider px-1 sm:px-2">{errorMsg}</span>
                )}
              </div>
            )
          ) : (
            <div className="flex items-center h-full px-3 sm:px-4 py-2.5 sm:py-3 rounded-xl bg-white/[0.02] border border-white/5">
              <span className="text-[10px] sm:text-xs text-white/40 font-bold tracking-widest uppercase flex items-center gap-2 animate-pulse">
                Thinking<span className="flex space-x-1"><span className="w-1 h-1 bg-white/40 rounded-full"></span><span className="w-1 h-1 bg-white/40 rounded-full"></span><span className="w-1 h-1 bg-white/40 rounded-full"></span></span>
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
