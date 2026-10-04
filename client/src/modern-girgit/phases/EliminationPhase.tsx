import React, { useState, useEffect } from 'react';
import { getAvatarUrl, getDefaultAvatarUrl } from '../../utils/avatar';
import type { GirgitPublicState, GirgitWordReveal } from '../../../shared/girgit';

interface Props {
  state: GirgitPublicState;
  reveal: GirgitWordReveal | null;
  currentUserId: string;
  onNextRound: () => void;
  canControlGame: boolean;
  submitGirgitGuess: (word: string) => void;
}

export default function EliminationPhase({
  state,
  reveal,
  currentUserId,
  onNextRound,
  canControlGame,
  submitGirgitGuess,
}: Props) {
  const [flipped, setFlipped] = useState(false);
  const [showBreakdown, setShowBreakdown] = useState(false);
  const [guess, setGuess] = useState('');
  const [hasGuessed, setHasGuessed] = useState(false);

  const eliminatedId = state.eliminatedId;
  const isGirgitEliminated = state.isGirgitEliminated;
  const eliminatedPlayer = (state.players || []).find(p => p?.id === eliminatedId);

  const isTie = !eliminatedId;
  
  const isGameOver = state.winner !== undefined && state.winner !== null;

  useEffect(() => {
    const t1 = setTimeout(() => setFlipped(true), 2000);
    const t2 = setTimeout(() => setShowBreakdown(true), 5000);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  const eliminatedUserIds = new Set<string>();
  state.pastRounds?.forEach((pr: any) => {
    if (pr.eliminatedId) eliminatedUserIds.add(pr.eliminatedId);
  });

  const eligibleVoters = (state.players || []).filter(p => !p.isSpectator && !eliminatedUserIds.has(p.id));
  
  const breakdown: Record<string, typeof state.players> = {};
  const skippedVoters: typeof state.players = [];

  eligibleVoters.forEach(voter => {
    const vote = (state.votes || []).find(v => v.voterId === voter.id);
    if (!vote || vote.votedForId === 'skip') {
      skippedVoters.push(voter);
    } else {
      if (!breakdown[vote.votedForId]) breakdown[vote.votedForId] = [];
      breakdown[vote.votedForId].push(voter);
    }
  });

  const sortedBreakdown = Object.entries(breakdown).sort((a, b) => b[1].length - a[1].length);

  const BreakdownUI = () => (
    <div className="w-full flex flex-col gap-2">
      {sortedBreakdown.map(([targetId, voters]) => {
        const targetPlayer = (state.players || []).find(pl => pl?.id === targetId);
        return (
          <div key={targetId} className="flex flex-col sm:flex-row sm:items-center justify-between bg-black/20 rounded-xl p-2.5 sm:p-3 border border-white/5 gap-2">
            
            <div className="flex items-center gap-3 min-w-0 shrink-0">
              <span className="shrink-0 text-xs font-black px-2.5 py-0.5 bg-girgit-accent/20 text-girgit-accent rounded-md border border-girgit-accent/30">
                {voters.length}
              </span>
              <span className="font-black text-white/90 text-sm truncate">{targetPlayer?.username || 'Unknown'}</span>
            </div>

            <div className="flex flex-wrap gap-1.5 sm:justify-end">
              {voters.map(v => (
                <span key={v.id} className="text-[10px] font-bold px-2 py-0.5 bg-white/10 text-white/70 rounded border border-white/5">
                  {v.username}
                </span>
              ))}
            </div>
          </div>
        );
      })}
      
      {skippedVoters.length > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between bg-black/20 rounded-xl p-2.5 sm:p-3 border border-white/5 gap-2 opacity-60 mt-1">
           <div className="flex items-center gap-3 min-w-0 shrink-0">
             <span className="shrink-0 text-xs font-black px-2.5 py-0.5 bg-white/10 text-white/60 rounded-md border border-white/10">
               {skippedVoters.length}
             </span>
             <span className="font-black text-white/70 text-sm truncate">Skipped</span>
           </div>
           <div className="flex flex-wrap gap-1.5 sm:justify-end">
             {skippedVoters.map(v => (
               <span key={v.id} className="text-[10px] font-bold px-2 py-0.5 bg-white/10 text-white/50 rounded border border-white/5">
                 {v.username}
               </span>
             ))}
           </div>
        </div>
      )}
    </div>
  );

  if (isTie) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-6 px-4">
        <div className="text-6xl animate-bounce">🤝</div>
        <h2 className="text-4xl font-black text-white uppercase tracking-widest text-center">Tie Vote</h2>
        <p className="text-white/60 font-bold text-center text-lg">
          No one was eliminated this round.
        </p>
        
        {showBreakdown && (
          <div className="w-full max-w-md mt-4 p-8 bg-black/40 border border-white/10 rounded-3xl animate-[fadeIn_0.5s_ease-out]">
            <h3 className="text-sm text-girgit-accent font-black uppercase tracking-widest mb-5">Vote Breakdown</h3>
            <BreakdownUI />
            
            {canControlGame && (
              <button 
                onClick={onNextRound}
                className="w-full mt-8 py-4 rounded-xl font-black text-sm tracking-widest uppercase transition-all bg-gradient-to-r from-girgit-muted to-girgit-accent text-white shadow-[0_0_20px_var(--girgit-accent-glow, rgba(188,166,255,0.35))]"
              >
                {isGameOver ? 'End Game' : 'Next Round'}
              </button>
            )}
          </div>
        )}
      </div>
    );
  }

  const ava = getAvatarUrl(eliminatedPlayer?.avatarUrl) || getDefaultAvatarUrl(eliminatedPlayer?.username);

  return (
    <div className="flex flex-col lg:flex-row items-center lg:items-start justify-center h-full relative px-4 lg:px-10 pt-6 lg:pt-16 gap-6 lg:gap-12">
      {/* Background spotlight */}
      <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 rounded-full blur-[100px] transition-all duration-1000 ${
        flipped ? (isGirgitEliminated ? 'bg-pink-600/30' : 'bg-red-600/20') : 'bg-girgit-surface-2/50'
      }`} />

      {/* ── CARD REVEAL ── */}
      <div className="relative w-56 h-72 lg:w-64 lg:h-80 perspective-1000 z-10 shrink-0">
        <div className={`w-full h-full transition-transform duration-700 preserve-3d ${flipped ? 'rotate-y-180' : ''}`}>
          
          {/* Card Back (Question mark) */}
          <div className="absolute inset-0 backface-hidden flex flex-col items-center justify-center rounded-3xl bg-black/80 border-2 border-girgit-border shadow-[0_0_15px_var(--girgit-accent-glow)]">
            <img src={ava} className="w-20 h-20 lg:w-24 lg:h-24 rounded-full mb-4 opacity-50 grayscale" alt="" />
            <h3 className="text-lg lg:text-xl font-black tracking-widest text-white/50">{eliminatedPlayer?.username}</h3>
            <p className="text-[10px] lg:text-xs font-bold text-white/30 uppercase tracking-[0.2em] mt-2">Revealing role...</p>
          </div>

          {/* Card Front (Revealed Role) */}
          <div className="absolute inset-0 backface-hidden rotate-y-180 flex flex-col items-center justify-center rounded-3xl overflow-hidden shadow-[0_0_60px_var(--girgit-accent-glow, rgba(188,166,255,0.35))]"
            style={{
              background: isGirgitEliminated 
                ? 'linear-gradient(135deg, var(--girgit-surface, #1B1B59), var(--girgit-accent, #BCA6FF))' 
                : 'linear-gradient(135deg, var(--girgit-bg, #0F1340) 0%, #7f1d1d 100%)',
              border: isGirgitEliminated ? '2px solid var(--girgit-accent, #BCA6FF)' : '2px solid #ef4444'
            }}
          >
            <div className="absolute inset-0 bg-[url('/noise.png')] opacity-20 mix-blend-overlay"></div>
            
            <img src={ava} className="w-20 h-20 lg:w-24 lg:h-24 rounded-full mb-6 ring-4 ring-white/20 shadow-2xl relative z-10" alt="" />
            
            <h2 className="text-2xl lg:text-3xl font-black text-white uppercase tracking-widest relative z-10 drop-shadow-md text-center px-4 leading-none mb-2">
              {isGirgitEliminated ? 'GIRGIT' : 'AGENT'}
            </h2>
            <p className="text-[10px] lg:text-xs text-white/60 font-bold uppercase tracking-[0.3em] relative z-10">
              {eliminatedPlayer?.username}
            </p>
          </div>
        </div>
      </div>

      {/* ── AFTERMATH INFO ── */}
      <div className={`w-full max-w-md lg:max-w-lg transition-all duration-700 text-center flex-1 overflow-y-auto ${showBreakdown ? 'opacity-100 translate-y-0 lg:translate-x-0' : 'opacity-0 translate-y-4 lg:-translate-x-4 lg:translate-y-0'}`}>
        
        {/* Breakdown */}
        {showBreakdown && (
          <div className="p-5 lg:p-8 bg-black/40 border border-white/10 rounded-3xl mb-8">
            <h3 className="text-xs lg:text-sm text-girgit-accent font-black uppercase tracking-widest mb-4 lg:mb-5">Vote Breakdown</h3>
            <BreakdownUI />
            
            {isGirgitEliminated && !isGameOver && currentUserId === eliminatedId ? (
              <div className="mt-6 border-t border-white/10 pt-6">
                <h3 className="text-xs text-girgit-accent font-black uppercase tracking-widest mb-4">Last Chance: Guess the Word!</h3>
                <input 
                  type="text" 
                  value={guess} 
                  onChange={e => setGuess(e.target.value)} 
                  disabled={hasGuessed}
                  className="w-full px-4 py-3 rounded-xl bg-black/40 border border-girgit-border text-white text-center font-bold focus:outline-none focus:border-girgit-accent focus:shadow-[0_0_15px_var(--girgit-accent-glow)] mb-3"
                  placeholder="Secret Word..."
                />
                <div className="flex gap-2">
                  <button 
                    onClick={() => { setHasGuessed(true); submitGirgitGuess(guess); }}
                    disabled={hasGuessed || !guess.trim()}
                    className="flex-1 py-3 rounded-xl bg-girgit-accent text-white font-black text-xs uppercase disabled:opacity-50"
                  >
                    Guess
                  </button>
                  <button 
                    onClick={() => { setHasGuessed(true); submitGirgitGuess('__SKIP__'); }}
                    disabled={hasGuessed}
                    className="flex-1 py-3 rounded-xl bg-white/10 text-white/50 font-black text-xs uppercase hover:bg-white/20 disabled:opacity-50"
                  >
                    Skip
                  </button>
                </div>
              </div>
            ) : isGirgitEliminated && !isGameOver ? (
              <div className="mt-6 border-t border-white/10 pt-6 text-center">
                <p className="text-white/60 font-bold uppercase tracking-widest text-xs animate-pulse">
                  Waiting for Girgit's final guess...
                </p>
              </div>
            ) : canControlGame ? (
              <button 
                onClick={onNextRound}
                className="w-full mt-6 py-4 rounded-xl font-black text-xs tracking-widest uppercase transition-all bg-gradient-to-r from-girgit-muted to-girgit-accent text-white shadow-[0_0_20px_var(--girgit-accent-glow, rgba(188,166,255,0.35))] hover:scale-[1.02]"
              >
                {isGameOver ? 'End Game' : 'Continue'}
              </button>
            ) : null}
          </div>
        )}
      </div>
      
      <style>{`
        .perspective-1000 { perspective: 1000px; }
        .preserve-3d { transform-style: preserve-3d; }
        .backface-hidden { backface-visibility: hidden; }
        .rotate-y-180 { transform: rotateY(180deg); }
      `}</style>
    </div>
  );
}
