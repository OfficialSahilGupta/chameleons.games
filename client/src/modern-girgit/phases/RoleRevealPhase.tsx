import React, { useState, useEffect, useRef } from 'react';
import type { GirgitWordReveal, GirgitPublicState } from '../../../shared/girgit';

interface Props {
  state: GirgitPublicState | null;
  reveal: GirgitWordReveal | null;
  currentUserId: string;
  onReady: () => void;
  timeLeft: number;
}

export default function RoleRevealPhase({ state, reveal, currentUserId, onReady, timeLeft }: Props) {
  const [introVisible, setIntroVisible] = useState(true);
  const [isRevealed, setIsRevealed] = useState(false);
  const [hasConfirmed, setHasConfirmed] = useState(false);
  const holdTimerRef = useRef<NodeJS.Timeout | null>(null);

  const readyPlayersCount = state?.readyPlayers?.length || 0;
  const totalEligible = state?.players.filter(p => !p.isSpectator).length || 0;
  
  // Is the current player the girgit? (If they are blind, they might not know!)
  // The server handles the "blind" masking: if blind, reveal.isGirgit is false.
  // Wait, no. Let's check what the server does:
  // In GirgitEngine.js: `revealAsGirgit = isGirgit && !isBlind; isGirgit: revealAsGirgit`
  // So if blind, the client gets `isGirgit: false` and `girgitIds: []`.
  // Thus, the client doesn't even know it's the girgit. It just looks exactly like an agent.
  // This completely solves the blind mode leak.
  
  const isGirgit = reveal?.isGirgit ?? false;
  const word = reveal?.word || '???';
  
  // We want to enforce identical layout. So both Agent and Girgit get a "role badge" placeholder.
  const hasRoleBadge = isGirgit; // It will be absolutely positioned or have a fixed height

  useEffect(() => {
    const t = setTimeout(() => {
      setIntroVisible(false);
    }, 2500);
    return () => clearTimeout(t);
  }, []);

  const handlePointerDown = () => {
    if (hasConfirmed) return;
    setIsRevealed(true);
  };

  const handlePointerUp = () => {
    if (hasConfirmed) return;
    setIsRevealed(false);
  };

  const handleConfirm = () => {
    setHasConfirmed(true);
    setIsRevealed(true); // Keep it flipped once confirmed
    onReady();
  };

  return (
    <div className="flex flex-col items-center justify-center h-full w-full px-4 relative overflow-hidden select-none">
      
      {/* Dramatic Intro */}
      <div 
        className="absolute inset-0 flex items-center justify-center bg-girgit-bg z-50 transition-opacity duration-1000"
        style={{ opacity: introVisible ? 1 : 0, pointerEvents: introVisible ? 'auto' : 'none' }}
      >
        <h2 className="text-2xl sm:text-4xl font-black tracking-widest text-center text-white/90 uppercase drop-shadow-[0_0_15px_var(--girgit-accent-glow)]">
          The Girgits are among you...
        </h2>
      </div>

      {/* Main Container */}
      <div 
        className="flex flex-col items-center w-full max-w-sm transition-all duration-1000 delay-300"
        style={{ 
          opacity: introVisible ? 0 : 1, 
          transform: introVisible ? 'translateY(20px) scale(0.95)' : 'translateY(0) scale(1)' 
        }}
      >
        {/* Eyebrow */}
        <p className="text-[10px] text-girgit-accent font-black tracking-[0.4em] uppercase mb-8">
          Category: {state?.category || 'Unknown'}
        </p>

        {/* Flip Card Container (Must be IDENTICAL layout for everyone) */}
        <div 
          className="relative w-full aspect-[3/4] max-h-[400px] perspective-[1000px] mb-8 touch-none"
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
          onContextMenu={(e) => e.preventDefault()}
        >
          <div 
            className="w-full h-full relative transition-transform duration-500 preserve-3d"
            style={{ transform: isRevealed ? 'rotateY(180deg)' : 'rotateY(0deg)' }}
          >
            {/* FRONT (Unrevealed) */}
            <div 
              className="absolute inset-0 backface-hidden rounded-3xl border border-white/10 bg-gradient-to-b from-white/5 to-white/[0.02] flex flex-col items-center justify-center gap-4 shadow-xl"
              style={{ boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.1)' }}
            >
              <div className="w-16 h-16 rounded-full bg-girgit-surface-2 opacity-10 border border-girgit-border flex items-center justify-center animate-pulse">
                <svg className="w-6 h-6 text-girgit-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
              </div>
              <p className="text-xs text-white/50 font-bold uppercase tracking-widest">
                Hold to Reveal
              </p>
            </div>

            {/* BACK (Revealed) - IDENTICAL LAYOUT FOR BOTH */}
            <div 
              className="absolute inset-0 backface-hidden rounded-3xl border flex flex-col items-center justify-center gap-6 p-6 shadow-2xl"
              style={{ 
                transform: 'rotateY(180deg)',
                background: 'linear-gradient(135deg, rgba(20,20,30,1), rgba(10,10,15,1))',
                borderColor: 'rgba(255,255,255,0.1)',
                boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.05), 0 0 40px var(--girgit-accent-glow, rgba(188,166,255,0.35))'
              }}
            >
              {/* Top tag area - Fixed height to preserve identical layout geometry */}
              <div className="h-6 w-full flex items-center justify-center">
                {hasRoleBadge && (
                  <span className="px-3 py-1 rounded-full bg-girgit-surface-2 opacity-20 text-girgit-text text-[9px] font-black tracking-widest uppercase border border-girgit-border shadow-[0_0_15px_var(--girgit-accent-glow)]">
                    You are the Girgit
                  </span>
                )}
              </div>

              {/* Secret Word Display */}
              <div className="flex-1 flex flex-col items-center justify-center w-full">
                <p className="text-[10px] text-white/40 font-bold tracking-[0.3em] uppercase mb-4">
                  {isGirgit ? 'Your Word' : 'Secret Word'}
                </p>
                <h1 className="text-4xl sm:text-5xl font-black text-white tracking-tight break-words text-center leading-tight">
                  {word}
                </h1>
              </div>

              {/* Allies area - Fixed height */}
              <div className="h-10 w-full flex items-center justify-center">
                {isGirgit && reveal?.girgitIds && reveal.girgitIds.length > 1 && (
                  <p className="text-[10px] text-girgit-accent/60 font-bold uppercase tracking-widest text-center">
                    Allies: {reveal.girgitIds.length - 1}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Action Area */}
        <div className="flex flex-col items-center gap-4 w-full">
          <button
            onClick={handleConfirm}
            disabled={hasConfirmed}
            className={`w-full py-4 rounded-xl font-black text-xs tracking-widest uppercase transition-all duration-300 ${
              hasConfirmed
                ? 'bg-girgit-surface-2 opacity-15 text-girgit-accent border border-girgit-border'
                : 'bg-white/10 text-white border border-white/20 hover:bg-white/15 active:scale-[0.98]'
            }`}
          >
            {hasConfirmed ? 'Ready!' : 'Got it'}
          </button>
          
          <div className="flex items-center justify-between w-full px-2">
            <span className="text-[10px] text-white/30 font-bold tracking-widest uppercase">
              {readyPlayersCount} of {totalEligible} ready
            </span>
            <span className="text-[10px] text-white/30 font-bold tracking-widest uppercase tabular-nums">
              Auto-advancing in {timeLeft}s
            </span>
          </div>
        </div>
      </div>
      
      {/* Add CSS for 3D preserve */}
      <style>{`
        .preserve-3d { transform-style: preserve-3d; }
        .backface-hidden { backface-visibility: hidden; -webkit-backface-visibility: hidden; }
        .perspective-\\[1000px\\] { perspective: 1000px; -webkit-perspective: 1000px; }
      `}</style>
    </div>
  );
}
