import { useState, useEffect } from 'react';
import type { GirgitPublicState, GirgitWordReveal } from '../../../shared/girgit';
import ModernGirgitIllustration from '../components/ModernGirgitIllustration';
import ModernAgentIllustration from '../components/ModernAgentIllustration';
import { getAvatarUrl, getDefaultAvatarUrl } from '../../utils/avatar';

interface Props {
  state: GirgitPublicState;
  reveal: GirgitWordReveal | null;
  currentUserId: string;
  onReady: () => void;
  timeLeft: number;
}

export default function RoleRevealPhase({ state, reveal, currentUserId, onReady, timeLeft }: Props) {
  const [introVisible, setIntroVisible] = useState(true);
  const [hasConfirmed, setHasConfirmed] = useState(false);

  const readyPlayersCount = state?.readyPlayers?.length || 0;
  const totalEligible = state?.players.filter(p => !p?.isSpectator).length || 0;
  
  const isSpectator = state?.players.find(p => p?.id === currentUserId)?.isSpectator ?? false;
  const isGirgit = reveal?.isGirgit ?? false;
  const word = reveal?.word || '???';
  const allies = isGirgit && reveal?.girgitIds
    ? reveal.girgitIds
        .filter(id => id !== currentUserId)
        .map(id => state.players.find(p => p?.id === id))
        .filter(Boolean) as typeof state.players
    : [];
  const hasAllies = allies.length > 0;

  useEffect(() => {
    const t = setTimeout(() => {
      setIntroVisible(false);
    }, 2500);
    return () => clearTimeout(t);
  }, []);

  const handleConfirm = () => {
    setHasConfirmed(true);
    onReady();
  };

  return (
    <div className="flex flex-col items-center justify-center h-full w-full px-4 relative overflow-hidden select-none bg-girgit-bg">
      
      {/* Dramatic Intro */}
      <div 
        className="absolute inset-0 flex items-center justify-center z-50 transition-opacity duration-1000 bg-girgit-bg"
        style={{ opacity: introVisible ? 1 : 0, pointerEvents: introVisible ? 'auto' : 'none' }}
      >
        <h2 className="text-2xl sm:text-4xl font-black tracking-widest text-center text-white/90 uppercase drop-shadow-[0_0_15px_var(--girgit-accent-glow)]">
          The Girgits are among you...
        </h2>
      </div>

      {/* Main Container */}
      <div 
        className={`flex flex-col items-center justify-between w-full h-full py-8 transition-all duration-1000 delay-300 ${hasAllies ? 'max-w-3xl' : 'max-w-sm'}`}
        style={{ 
          opacity: introVisible ? 0 : 1, 
          transform: introVisible ? 'translateY(20px) scale(0.95)' : 'translateY(0) scale(1)' 
        }}
      >
        {/* Header Section */}
        <div className="flex flex-col items-center w-full shrink-0">
          <p className="text-[10px] text-girgit-accent font-black tracking-[0.4em] uppercase mb-2">
            Category: {state?.category || 'Unknown'}
          </p>
          <h1 className={`text-2xl sm:text-3xl font-black tracking-widest uppercase text-center drop-shadow-[0_0_15px_var(--girgit-accent-glow)] ${isSpectator ? 'text-white/50' : isGirgit ? 'text-girgit-accent' : 'text-white'}`}>
            {isSpectator ? 'You are Spectating' : isGirgit ? (hasAllies ? 'You are a Girgit' : 'You are the Girgit') : 'You are an Agent'}
          </h1>
        </div>

        {/* Dynamic Illustration Container (Only for non-allies mode to save vertical space) */}
        {!hasAllies && (
          <div className="flex-1 w-full max-h-[300px] flex items-center justify-center my-6 relative drop-shadow-[0_10px_20px_rgba(0,0,0,0.5)]">
            {isSpectator ? (
              <ModernAgentIllustration className="w-full h-full max-w-[280px] opacity-40 grayscale" />
            ) : isGirgit ? (
              <ModernGirgitIllustration className="w-full h-full max-w-[280px]" />
            ) : (
              <ModernAgentIllustration className="w-full h-full max-w-[280px]" />
            )}
          </div>
        )}
        
        {/* If allies, show illustration smaller */}
        {hasAllies && (
           <div className="w-full max-h-[120px] flex items-center justify-center mt-4 mb-2 drop-shadow-[0_10px_20px_rgba(0,0,0,0.5)]">
             <ModernGirgitIllustration className="w-full h-full max-w-[150px]" />
           </div>
        )}

        {/* Content Area - 2 Columns if allies */}
        <div className={`w-full flex ${hasAllies ? 'flex-col sm:flex-row gap-4' : 'flex-col'} items-center justify-center min-h-0 mb-6`}>
          
          {/* Secret Word Display */}
          {!isSpectator && (
            <div className={`flex flex-col items-center justify-center bg-girgit-surface-2/20 border border-girgit-border rounded-2xl p-6 backdrop-blur-md shadow-inner ${hasAllies ? 'flex-1 w-full min-h-[160px]' : 'w-full'}`}>
              <p className="text-[10px] text-white/40 font-bold tracking-[0.3em] uppercase mb-2">
                {isGirgit ? 'Your Word' : 'Secret Word'}
              </p>
              <h2 className={`font-black text-white tracking-tight break-words text-center leading-tight ${hasAllies ? 'text-2xl sm:text-4xl' : 'text-3xl sm:text-4xl'}`}>
                {word}
              </h2>
            </div>
          )}

          {/* Girgit Allies Panel */}
          {hasAllies && (
            <div className="flex-1 w-full min-h-[160px] flex flex-col items-center justify-center bg-girgit-surface-2/20 border border-girgit-border rounded-2xl p-6 backdrop-blur-md shadow-inner">
              <p className="text-[10px] text-girgit-accent/80 font-black uppercase tracking-widest text-center mb-4">
                Your Girgit Allies
              </p>
              <div className="flex flex-wrap items-center justify-center gap-4 w-full overflow-y-auto">
                {allies.map(ally => {
                  const ava = getAvatarUrl(ally.avatarUrl) || getDefaultAvatarUrl(ally.username);
                  return (
                    <div key={ally.id} className="flex flex-col items-center gap-2">
                      <div className="relative">
                        <img src={ava} className="w-12 h-12 sm:w-14 sm:h-14 rounded-full border-2 border-girgit-accent shadow-[0_0_15px_var(--girgit-accent-glow)] object-cover" alt="" />
                        <div className="absolute -bottom-1 -right-1 bg-girgit-accent rounded-full w-5 h-5 flex items-center justify-center shadow-lg">
                          <svg viewBox="0 0 24 24" fill="none" className="w-3 h-3 text-girgit-bg" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M12 2C8.5 2 5 4.5 4 8c-1 3.5 1 7 4 9v3l4-2 4 2v-3c3-2 5-5.5 4-9-1-3.5-4.5-6-8-6z"/>
                            <circle cx="12" cy="10" r="2" fill="currentColor"/>
                          </svg>
                        </div>
                      </div>
                      <span className="text-[10px] font-black text-white max-w-[80px] truncate text-center uppercase tracking-wider">{ally.username}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Action Area */}
        <div className="flex flex-col items-center gap-4 w-full shrink-0 max-w-sm">
          <button
            onClick={handleConfirm}
            disabled={hasConfirmed || isSpectator}
            className={`w-full py-4 rounded-xl font-black text-xs tracking-widest uppercase transition-all duration-300 ${
              isSpectator
                ? 'bg-transparent border border-white/10 text-white/30 cursor-not-allowed'
                : hasConfirmed
                  ? 'bg-girgit-surface-2 opacity-15 text-girgit-accent border border-girgit-border'
                  : 'bg-girgit-surface-2 text-white border border-girgit-accent hover:bg-girgit-accent hover:text-girgit-bg shadow-[0_0_15px_var(--girgit-accent-glow)] active:scale-[0.98]'
            }`}
          >
            {isSpectator ? 'Waiting for round to start...' : hasConfirmed ? 'Ready!' : 'Got it'}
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
    </div>
  );
}
