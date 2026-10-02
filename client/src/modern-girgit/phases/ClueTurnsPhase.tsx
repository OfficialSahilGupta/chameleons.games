import { useState, useMemo, useEffect, useRef } from 'react';
import { getAvatarUrl } from '../../utils/avatar';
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
}

export default function ClueTurnsPhase({
  state,
  reveal,
  currentUserId,
  timeLeft,
  hasSubmittedClue,
  onSubmitClue,
  timerSeconds,
}: Props) {
  const [input, setInput] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const currentTurnId = state.currentClueTurnUserId;
  const isMyTurn = currentTurnId === currentUserId;

  const currentPlayer = state.players.find((p) => p.id === currentTurnId);
  const avatarSrc =
    getAvatarUrl(currentPlayer?.avatarUrl) ||
    `https://api.dicebear.com/7.x/avataaars/svg?seed=${currentPlayer?.username ?? 'unknown'}`;

  const doneCount = state.clues.length;
  const totalCount = state.clueOrder.length;
  
  // Validation
  const validateAndSubmit = () => {
    const trimmed = input.trim();
    if (trimmed.length === 0) return;
    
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
  }, [state.clues.length]);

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
    
    rounds.push({
      roundNumber: state.currentRoundNumber,
      clues: state.clues || [],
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
    <div className="flex flex-col h-full gap-4 overflow-hidden relative">
      {/* 5-second warning pulse overlay */}
      {isUrgent && isMyTurn && (
        <div className="absolute inset-0 pointer-events-none rounded-2xl bg-red-500/5 animate-[pulse_1s_ease-in-out_infinite] z-0 ring-4 ring-red-500/30" />
      )}

      {/* ── EYEBROW HEADER ── */}
      <div className="flex items-center justify-between shrink-0 relative z-10 px-2">
        <p className="text-[10px] text-emerald-400 font-black tracking-[0.4em] uppercase">
          ROUND {state.currentRoundNumber} OF {state.totalRounds} · CLUE {doneCount + 1} / {totalCount}
        </p>
      </div>

      {/* ── CLUE BOARD (Scrollable Area) ── */}
      <div className="flex-1 overflow-y-auto px-2 pb-4 space-y-8 relative z-10">
        {history.map((round, rIdx) => (
          <div key={`round-${round.roundNumber}`} className="space-y-4">
            {/* Round Divider */}
            {round.roundNumber < state.currentRoundNumber && (
               <div className="flex items-center gap-4 py-2">
                 <div className="flex-1 h-px bg-emerald-500/20" />
                 <span className="text-[9px] text-emerald-400/50 font-black tracking-widest uppercase">Round {round.roundNumber} History</span>
                 <div className="flex-1 h-px bg-emerald-500/20" />
               </div>
            )}
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {round.clues.map((clue: any, cIdx: number) => {
                const p = state.players.find(pl => pl.id === clue.userId);
                const isMe = clue.userId === currentUserId;
                const isEliminated = eliminatedUserIds.has(clue.userId);
                
                const ava = getAvatarUrl(p?.avatarUrl) || `https://api.dicebear.com/7.x/avataaars/svg?seed=${p?.username ?? cIdx}`;
                const isSystemClue = clue.text === '*time ran out*' || clue.text === '*offline*';
                
                return (
                  <div 
                    key={`clue-${rIdx}-${cIdx}`} 
                    className={`flex items-start gap-3 p-3 rounded-2xl border transition-all ${
                      isEliminated 
                        ? 'opacity-40 grayscale border-white/5 bg-white/[0.01]' 
                        : isMe 
                          ? 'border-emerald-500/30 bg-emerald-500/5' 
                          : 'border-white/10 bg-white/[0.03]'
                    }`}
                  >
                    <div className="relative shrink-0">
                      <img src={ava} className="w-10 h-10 rounded-full" alt="" />
                      {isEliminated && (
                        <div className="absolute -bottom-1 -right-1 bg-black rounded-full p-0.5 text-xs">👻</div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline justify-between mb-1">
                        <span className={`text-[10px] font-black tracking-widest uppercase ${isMe ? 'text-emerald-400' : 'text-white/60'}`}>
                          {isMe ? 'You' : p?.username || 'Unknown'}
                        </span>
                      </div>
                      <div className={`text-sm sm:text-base font-bold break-words ${isSystemClue ? 'italic text-white/30 text-xs' : 'text-white/90'}`}>
                        {isSystemClue ? (clue.text === '*time ran out*' ? 'No clue (Timeout)' : 'Offline') : clue.text}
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
      <div className="shrink-0 rounded-2xl bg-black/60 border border-emerald-500/30 p-4 relative z-10 flex flex-col sm:flex-row items-center gap-4 shadow-[0_-10px_40px_rgba(16,185,129,0.1)] backdrop-blur-md">
        
        {/* Active Player Info & Ring */}
        <div className="flex items-center gap-4 w-full sm:w-auto">
          <div className="relative">
            <GirgitCountdownRing seconds={timeLeft} totalSeconds={timerSeconds} size={56} strokeWidth={4} />
            <div className="absolute inset-0 flex items-center justify-center p-1">
              <img src={avatarSrc} className="w-full h-full rounded-full object-cover" alt="" />
            </div>
            {isUrgent && <div className="absolute inset-0 rounded-full ring-4 ring-red-500 animate-ping opacity-50 pointer-events-none" />}
          </div>
          <div className="flex-1 min-w-0 flex flex-col">
            <span className="text-[10px] text-emerald-400 font-black tracking-widest uppercase">
              {isMyTurn ? 'Your Turn' : 'Active Speaker'}
            </span>
            <span className="text-sm font-bold text-white truncate">
              {isMyTurn ? 'Type your clue' : currentPlayer?.username}
            </span>
          </div>
        </div>

        {/* Input or Status */}
        <div className="flex-1 w-full">
          {isMyTurn ? (
            hasSubmittedClue ? (
              <div className="flex items-center justify-center h-full px-4 py-3 rounded-xl bg-green-500/10 border border-green-500/25">
                <span className="text-xs text-green-400 font-black tracking-widest uppercase">✅ Clue Submitted</span>
              </div>
            ) : (
              <div className="flex flex-col gap-1 w-full">
                <div className="flex w-full gap-2">
                  <input
                    type="text"
                    value={input}
                    onChange={(e) => { setInput(e.target.value); setErrorMsg(''); }}
                    onKeyDown={(e) => { if (e.key === 'Enter' && canSubmit) validateAndSubmit(); }}
                    placeholder="Short word or phrase..."
                    maxLength={40}
                    autoFocus
                    className={`flex-1 px-4 py-3 rounded-xl bg-white/[0.05] border text-white font-bold text-sm focus:outline-none focus:shadow-[0_0_20px_rgba(16,185,129,0.3)] transition-all ${errorMsg ? 'border-red-500/50' : 'border-emerald-500/30 focus:border-emerald-400'}`}
                  />
                  <button
                    onClick={validateAndSubmit}
                    disabled={!canSubmit}
                    className="px-6 py-3 rounded-xl font-black text-xs tracking-widest uppercase transition-all disabled:opacity-40"
                    style={canSubmit ? {
                      background: 'linear-gradient(135deg, #10b981, #06b6d4)',
                      boxShadow: '0 0 20px rgba(16,185,129,0.4)',
                      color: 'white',
                    } : { background: 'rgba(255,255,255,0.05)', color: 'rgba(255,255,255,0.3)', border: '1px solid rgba(255,255,255,0.08)' }}
                  >
                    SEND
                  </button>
                </div>
                {errorMsg && (
                  <span className="text-[10px] text-red-400 font-bold tracking-wider px-2">{errorMsg}</span>
                )}
              </div>
            )
          ) : (
            <div className="flex items-center h-full px-4 py-3 rounded-xl bg-white/[0.02] border border-white/5">
              <span className="text-xs text-white/40 font-bold tracking-widest uppercase flex items-center gap-2 animate-pulse">
                Thinking<span className="flex space-x-1"><span className="w-1 h-1 bg-white/40 rounded-full"></span><span className="w-1 h-1 bg-white/40 rounded-full"></span><span className="w-1 h-1 bg-white/40 rounded-full"></span></span>
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
