import React, { useState, useEffect } from 'react';
import { getAvatarUrl } from '../../utils/avatar';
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
  const [guessInput, setGuessInput] = useState('');

  const eliminatedId = state.eliminatedId;
  const isGirgitEliminated = state.isGirgitEliminated;
  const eliminatedPlayer = state.players.find(p => p.id === eliminatedId);

  const isTie = !eliminatedId;
  
  // Am I the caught Girgit?
  const amICaughtGirgit = eliminatedId === currentUserId && isGirgitEliminated;
  
  // Game over check
  const isGameOver = state.winner !== undefined && state.winner !== null;

  useEffect(() => {
    const t1 = setTimeout(() => setFlipped(true), 2000);
    const t2 = setTimeout(() => setShowBreakdown(true), 5000);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  const handleGuessSubmit = () => {
    if (guessInput.trim()) {
      submitGirgitGuess(guessInput.trim());
    }
  };

  const tally = state.votes.reduce((acc, v) => {
    acc[v.votedForId] = (acc[v.votedForId] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const sortedTally = Object.entries(tally).sort((a, b) => b[1] - a[1]);

  if (isTie) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-6">
        <div className="text-6xl animate-bounce">🤝</div>
        <h2 className="text-3xl font-black text-white uppercase tracking-widest text-center">Tie Vote</h2>
        <p className="text-white/60 font-bold text-center">
          No one was eliminated this round.
        </p>
        
        {showBreakdown && (
          <div className="w-full max-w-sm mt-8 p-6 bg-black/40 border border-white/10 rounded-2xl animate-[fadeIn_0.5s_ease-out]">
            <h3 className="text-xs text-girgit-accent font-black uppercase tracking-widest mb-4">Vote Breakdown</h3>
            <div className="space-y-3">
              {sortedTally.map(([uid, count]) => {
                const p = state.players.find(pl => pl.id === uid);
                return (
                  <div key={uid} className="flex justify-between text-sm font-bold">
                    <span className="text-white/80">{p?.username}</span>
                    <span className="text-girgit-accent">{count} {count === 1 ? 'vote' : 'votes'}</span>
                  </div>
                );
              })}
            </div>
            
            {canControlGame && (
              <button 
                onClick={onNextRound}
                className="w-full mt-6 py-4 rounded-xl font-black text-xs tracking-widest uppercase transition-all bg-gradient-to-r from-girgit-muted to-girgit-accent text-white shadow-[0_0_20px_var(--girgit-accent-glow, rgba(188,166,255,0.35))]"
              >
                {isGameOver ? 'End Game' : 'Next Round'}
              </button>
            )}
          </div>
        )}
      </div>
    );
  }

  const ava = getAvatarUrl(eliminatedPlayer?.avatarUrl) || `https://api.dicebear.com/7.x/avataaars/svg?seed=${eliminatedPlayer?.username}`;

  return (
    <div className="flex flex-col items-center justify-center h-full relative px-4">
      {/* Background spotlight */}
      <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 rounded-full blur-[100px] transition-all duration-1000 ${
        flipped ? (isGirgitEliminated ? 'bg-pink-600/30' : 'bg-red-600/20') : 'bg-girgit-surface-2 opacity-10'
      }`} />

      {/* ── CARD REVEAL ── */}
      <div className="relative w-64 h-80 perspective-1000 mb-8 z-10">
        <div className={`w-full h-full transition-transform duration-700 preserve-3d ${flipped ? 'rotate-y-180' : ''}`}>
          
          {/* Card Back (Question mark) */}
          <div className="absolute inset-0 backface-hidden flex flex-col items-center justify-center rounded-3xl bg-black/80 border-2 border-girgit-border shadow-[0_0_15px_var(--girgit-accent-glow)]">
            <img src={ava} className="w-24 h-24 rounded-full mb-4 opacity-50 grayscale" alt="" />
            <h3 className="text-xl font-black tracking-widest text-white/50">{eliminatedPlayer?.username}</h3>
            <p className="text-xs font-bold text-white/30 uppercase tracking-[0.2em] mt-2">Revealing role...</p>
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
            
            <img src={ava} className="w-24 h-24 rounded-full mb-6 ring-4 ring-white/20 shadow-2xl relative z-10" alt="" />
            
            <h2 className="text-3xl font-black text-white uppercase tracking-widest relative z-10 drop-shadow-md text-center px-4 leading-none mb-2">
              {isGirgitEliminated ? 'GIRGIT' : 'AGENT'}
            </h2>
            <p className="text-xs text-white/60 font-bold uppercase tracking-[0.3em] relative z-10">
              {eliminatedPlayer?.username}
            </p>
          </div>
        </div>
      </div>

      {/* ── AFTERMATH INFO ── */}
      <div className={`w-full max-w-sm transition-all duration-700 text-center ${showBreakdown ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
        
        {/* If Girgit caught, give last chance guess */}
        {showBreakdown && amICaughtGirgit && !isGameOver && (
          <div className="mb-8 p-6 rounded-2xl bg-pink-950/40 border border-cyan-400/40 backdrop-blur-md">
            <h3 className="text-pink-400 font-black tracking-widest uppercase mb-2">Last Chance Guess!</h3>
            <p className="text-xs text-white/70 font-bold mb-4">
              You were caught! If you guess the secret word correctly now, the Girgits steal the win!
            </p>
            <div className="flex gap-2">
              <input 
                type="text"
                value={guessInput}
                onChange={e => setGuessInput(e.target.value)}
                placeholder="Secret word..."
                className="flex-1 bg-black/50 border border-cyan-400/30 rounded-xl px-4 text-white text-sm focus:outline-none focus:border-pink-400"
              />
              <button 
                onClick={handleGuessSubmit}
                disabled={!guessInput.trim()}
                className="px-4 py-2 bg-pink-600 hover:bg-cyan-400 disabled:opacity-50 text-white rounded-xl font-black text-xs uppercase tracking-widest transition-all"
              >
                Guess
              </button>
            </div>
            <button 
              onClick={() => submitGirgitGuess('__SKIP__')}
              className="mt-3 text-[10px] text-white/40 hover:text-white/80 uppercase tracking-widest font-bold"
            >
              Skip
            </button>
          </div>
        )}
        
        {/* If someone else is Girgit and they are guessing */}
        {showBreakdown && isGirgitEliminated && !amICaughtGirgit && !isGameOver && (
          <div className="mb-8 p-4 rounded-xl border border-cyan-400/30 bg-pink-900/10 text-pink-200 text-xs font-bold uppercase tracking-widest animate-pulse">
            Waiting for {eliminatedPlayer?.username}'s last chance guess...
          </div>
        )}

        {/* Breakdown */}
        {showBreakdown && (!isGirgitEliminated || isGameOver) && (
          <div className="p-6 bg-black/40 border border-white/10 rounded-2xl">
            <h3 className="text-xs text-girgit-accent font-black uppercase tracking-widest mb-4">Vote Breakdown</h3>
            <div className="space-y-3">
              {sortedTally.map(([uid, count]) => {
                const p = state.players.find(pl => pl.id === uid);
                return (
                  <div key={uid} className="flex justify-between text-sm font-bold">
                    <span className="text-white/80">{p?.username}</span>
                    <span className="text-girgit-accent">{count} {count === 1 ? 'vote' : 'votes'}</span>
                  </div>
                );
              })}
            </div>
            
            {canControlGame && (
              <button 
                onClick={onNextRound}
                className="w-full mt-6 py-4 rounded-xl font-black text-xs tracking-widest uppercase transition-all bg-gradient-to-r from-girgit-muted to-girgit-accent text-white shadow-[0_0_20px_var(--girgit-accent-glow, rgba(188,166,255,0.35))] hover:scale-[1.02]"
              >
                {isGameOver ? 'End Game' : 'Continue'}
              </button>
            )}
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
