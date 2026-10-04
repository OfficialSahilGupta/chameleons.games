import React, { useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import { getAvatarUrl, getDefaultAvatarUrl } from '../../utils/avatar';
import type { GirgitPublicState } from '../../../shared/girgit';

interface Props {
  state: GirgitPublicState;
  currentUserId: string;
  canControlGame: boolean;
  onPlayAgain: () => void;
}

const KEYFRAMES = `
@keyframes go-burst { 0%{opacity:0;transform:scale(0.4)} 60%{opacity:1;transform:scale(1.08)} 100%{transform:scale(1)} }
@keyframes go-ray   { 0%{opacity:0;transform:rotate(var(--r)) scaleY(0)} 100%{opacity:1;transform:rotate(var(--r)) scaleY(1)} }
@keyframes go-ping  { 0%{transform:scale(1);opacity:0.65} 100%{transform:scale(2.6);opacity:0} }
@keyframes go-title { 0%{opacity:0;transform:translateY(-30px) scale(0.9)} 100%{opacity:1;transform:translateY(0) scale(1)} }
@keyframes go-sub   { 0%{opacity:0;transform:translateY(20px)} 100%{opacity:1;transform:translateY(0)} }
@keyframes go-card  { 0%{opacity:0;transform:translateY(24px)} 100%{opacity:1;transform:translateY(0)} }
@keyframes go-slide { 0%{opacity:0;transform:translateX(-20px)} 100%{opacity:1;transform:translateX(0)} }
@keyframes go-shine { 0%{left:-100%} 100%{left:200%} }
@keyframes go-float { 0%,100%{transform:translateY(0px)} 50%{transform:translateY(-8px)} }
`;

const AgentSVG = ({ className = '' }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
  </svg>
);
const TargetSVG = ({ className = '' }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <circle cx="12" cy="12" r="10" /><circle cx="12" cy="12" r="6" /><circle cx="12" cy="12" r="2" />
    <line x1="12" y1="2" x2="12" y2="6" strokeLinecap="round" />
    <line x1="12" y1="18" x2="12" y2="22" strokeLinecap="round" />
    <line x1="2" y1="12" x2="6" y2="12" strokeLinecap="round" />
    <line x1="18" y1="12" x2="22" y2="12" strokeLinecap="round" />
  </svg>
);
const RefreshSVG = ({ className = '' }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
  </svg>
);
const CrownSVG = ({ className = '' }: { className?: string }) => (
  <svg className={className} fill="currentColor" viewBox="0 0 24 24">
    <path d="M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5zm14 3c0 .6-.4 1-1 1H6c-.6 0-1-.4-1-1v-1h14v1z"/>
  </svg>
);

const RAYS = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330];

export default function GameOverPhase({ state, currentUserId, canControlGame, onPlayAgain }: Props) {
  const girgitsWon     = state.winner === 'girgits';
  const isClueGuessWin = !!state.winnerClueUserId;
  const girgitPlayers  = (state.players || []).filter(p => state.girgitIds?.includes(p.id) && !p.isSpectator);
  const agentPlayers   = (state.players || []).filter(p => !state.girgitIds?.includes(p.id) && !p.isSpectator);
  const amIGirgit      = state.girgitIds?.includes(currentUserId);
  const iWon           = (girgitsWon && amIGirgit) || (!girgitsWon && !amIGirgit);

  // The winning Girgit (clue guess) or all Girgits get spotlighted
  const spotlightPlayers = girgitsWon ? girgitPlayers : [];

  const V = girgitsWon
    ? { c1: '#9333EA', c2: '#BCA6FF', c3: '#6D28D9', glow: 'rgba(188,166,255,0.6)', soft: 'rgba(147,51,234,0.18)', border: 'rgba(188,166,255,0.35)', name: 'Girgit' }
    : { c1: '#059669', c2: '#6EE7B7', c3: '#047857', glow: 'rgba(110,231,183,0.6)', soft: 'rgba(5,150,105,0.18)', border: 'rgba(110,231,183,0.35)', name: 'Agent' };

  const burstFired = useRef(false);
  useEffect(() => {
    if (burstFired.current) return;
    burstFired.current = true;
    const colors = girgitsWon
      ? ['#BCA6FF', '#9333EA', '#C4B5FD', '#6D28D9', '#ffffff', '#f0abfc']
      : ['#6EE7B7', '#059669', '#34D399', '#047857', '#ffffff', '#a7f3d0'];
    const fire = (x: number, delay: number, count: number) =>
      setTimeout(() => confetti({ particleCount: count, spread: 140, startVelocity: 55, origin: { x, y: 0.35 }, colors, scalar: 1.5, gravity: 0.9 }), delay);
    fire(0.2, 0, 120); fire(0.8, 200, 120); fire(0.5, 500, 200); fire(0.3, 900, 80); fire(0.7, 1100, 80);
  }, [girgitsWon]);

  // One spotlighted avatar (used for single or multiple girgits)
  const SpotlightAvatar = ({ p, delay, size = 'lg' }: { p: any; delay: number; size?: 'sm' | 'lg' }) => {
    const isMe = p.id === currentUserId;
    const isCluewinner = p.id === state.winnerClueUserId;
    const ava = getAvatarUrl(p?.avatarUrl) || getDefaultAvatarUrl(p?.username);
    const dim = size === 'lg' ? 'w-16 h-16 sm:w-20 sm:h-20 lg:w-24 lg:h-24' : 'w-12 h-12 sm:w-16 sm:h-16';
    
    // We'll use CSS classes for responsive sizes rather than hardcoded px
    return (
      <div
        className="flex flex-col items-center gap-2 sm:gap-3"
        style={{ animation: `go-burst 0.9s ${delay}s cubic-bezier(0.16,1,0.3,1) both` }}
      >
        <div className={`relative ${dim}`} style={{ animation: `go-float 3s ${delay + 0.5}s ease-in-out infinite` }}>
          {/* Ping rings */}
          <div className="absolute inset-0 rounded-full" style={{ animation: `go-ping 2.2s ${delay + 0.5}s ease-out infinite`, background: V.c1, opacity: 0 }} />
          <div className="absolute inset-0 rounded-full" style={{ animation: `go-ping 2.2s ${delay + 1.1}s ease-out infinite`, background: V.c1, opacity: 0 }} />
          {/* Crown */}
          <div
            className="absolute left-1/2 -translate-x-1/2 z-20"
            style={{
              top: size === 'lg' ? '-32%' : '-36%',
              color: isCluewinner ? '#FBBF24' : `${V.c2}cc`,
              filter: isCluewinner ? 'drop-shadow(0 0 14px rgba(251,191,36,0.9))' : `drop-shadow(0 0 8px ${V.glow})`,
              animation: `go-burst 0.7s ${delay + 0.4}s both`,
            }}
          >
            <CrownSVG className={size === 'lg' ? 'w-8 h-8 sm:w-10 sm:h-10' : 'w-6 h-6 sm:w-7 sm:h-7'} />
          </div>
          {/* Avatar */}
          <img
            src={ava}
            alt={p?.username}
            className={`absolute inset-0 w-full h-full rounded-full z-10 object-cover`}
            style={{
              border: `${size === 'lg' ? 4 : 3}px solid ${V.c2}`,
              boxShadow: `0 0 0 ${size === 'lg' ? 8 : 5}px ${V.soft}, 0 0 ${size === 'lg' ? 40 : 25}px ${V.glow}`,
            }}
          />
          {/* "You" badge */}
          {isMe && (
            <div
              className="absolute -bottom-2 sm:-bottom-3 left-1/2 -translate-x-1/2 z-20 px-1.5 sm:px-2 py-0.5 rounded-full text-[7px] sm:text-[8px] font-black uppercase tracking-widest whitespace-nowrap"
              style={{ background: V.c1, color: 'white', boxShadow: `0 0 10px ${V.glow}` }}
            >
              You
            </div>
          )}
        </div>
        <p className={`font-black tracking-wider text-center max-w-[80px] sm:max-w-none truncate ${size === 'lg' ? 'text-xs sm:text-base' : 'text-[10px] sm:text-sm'}`} style={{ color: V.c2 }}>{p?.username}</p>
      </div>
    );
  };

  const AgentRow = ({ p, delay }: { p: any; delay: number }) => {
    const isMe = p.id === currentUserId;
    const highlight = !girgitsWon;
    const ava = getAvatarUrl(p?.avatarUrl) || getDefaultAvatarUrl(p?.username);
    return (
      <div
        className="flex items-center gap-2 sm:gap-3 px-3 py-3 sm:px-4 sm:py-3.5 rounded-xl sm:rounded-2xl border"
        style={{
          background: highlight ? V.soft : 'rgba(255,255,255,0.02)',
          borderColor: highlight ? V.border : 'rgba(255,255,255,0.06)',
          boxShadow: highlight ? `0 0 18px ${V.soft}` : 'none',
          animation: `go-card 0.45s ${delay}s cubic-bezier(0.16,1,0.3,1) both`,
        }}
      >
        <div className="relative shrink-0">
          <img src={ava} alt={p?.username} className="w-8 h-8 sm:w-10 sm:h-10 rounded-full object-cover" style={{ border: `2px solid ${highlight ? V.border : 'rgba(255,255,255,0.08)'}` }} />
          <div className="absolute -bottom-1 -right-1 w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full flex items-center justify-center" style={{ background: '#047857', border: '2px solid #0a0818' }}>
            <AgentSVG className="w-2 h-2 sm:w-2.5 sm:h-2.5 text-emerald-200" />
          </div>
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="font-black text-xs sm:text-sm text-white truncate">{p?.username}</span>
            {isMe && <span className="text-[8px] sm:text-[9px] font-black px-1.5 py-0.5 rounded-full" style={{ background: 'rgba(255,255,255,0.08)', color: 'rgba(255,255,255,0.5)', border: '1px solid rgba(255,255,255,0.12)' }}>You</span>}
          </div>
          <p className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest mt-0.5 text-emerald-400/50">Agent</p>
        </div>
        {highlight && <CrownSVG className="w-3.5 h-3.5 shrink-0" style={{ color: '#FBBF24' } as React.CSSProperties} />}
      </div>
    );
  };

  return (
    <>
      <style>{KEYFRAMES}</style>

      {/* Fixed dramatic background */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-0" style={{ background: '#0a0818' }}>
        <div
          className="absolute rounded-full"
          style={{
            top: '-10%', left: '50%', transform: 'translateX(-50%)',
            width: '100%', maxWidth: '900px', height: '900px',
            background: `radial-gradient(circle, ${V.c1}55 0%, ${V.c3}22 40%, transparent 70%)`,
            animation: 'go-burst 1.2s cubic-bezier(0.16,1,0.3,1) forwards',
          }}
        />
        {RAYS.map((deg, i) => (
          <div key={deg} className="absolute" style={{
            top: '15%', left: '50%', width: 2, height: '55%',
            transformOrigin: 'top center',
            background: `linear-gradient(to bottom, ${V.c2}45, transparent)`,
            animation: `go-ray 1.4s ${i * 0.06}s cubic-bezier(0.16,1,0.3,1) both`,
            ['--r' as any]: `${deg}deg`,
          }} />
        ))}
        <div className="absolute bottom-0 left-0 right-0 h-2/3 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
        <div className="absolute inset-0" style={{ background: 'radial-gradient(ellipse at center, transparent 40%, rgba(0,0,0,0.65) 100%)' }} />
      </div>

      {/* Scrollable content */}
      <div className="relative z-10 h-full overflow-y-auto girgit-scroll">
        <div className="flex flex-col lg:flex-row min-h-full">

          {/* ═══════════════════════════════════
              LEFT / CENTER — Hero + Girgit Spotlight
          ═══════════════════════════════════ */}
          <div className="flex-1 flex flex-col items-center justify-start px-4 sm:px-8 py-6 sm:py-10 gap-5 sm:gap-7">

            {/* ── GIRGIT SPOTLIGHT (center stage) ── */}
            {girgitsWon && spotlightPlayers.length > 0 && (
              <div
                className="flex flex-wrap items-end justify-center gap-4 sm:gap-6 md:gap-8 mt-2 w-full"
                style={{ animation: 'go-sub 0.5s 0.2s both' }}
              >
                {spotlightPlayers.map((p, i) => (
                  <SpotlightAvatar
                    key={p.id}
                    p={p}
                    delay={0.2 + i * 0.15}
                    // First winner (clue guess) gets the large spotlight; others get smaller
                    size={isClueGuessWin ? (p.id === state.winnerClueUserId ? 'lg' : 'sm') : (spotlightPlayers.length === 1 ? 'lg' : 'sm')}
                  />
                ))}
              </div>
            )}

            {/* Win title */}
            <div className="text-center w-full" style={{ animation: 'go-title 0.8s 0.4s cubic-bezier(0.16,1,0.3,1) both' }}>
              <h1
                className="font-black tracking-tight leading-none"
                style={{
                  fontSize: 'clamp(2rem, 8vw, 5.5rem)',
                  backgroundImage: `linear-gradient(135deg, ${V.c1}, ${V.c2}, white, ${V.c2})`,
                  backgroundSize: '200% auto',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  filter: `drop-shadow(0 0 40px ${V.glow})`,
                }}
              >
                {V.name}s Win!
              </h1>
              <p className="text-[11px] sm:text-base font-bold mt-2" style={{ color: iWon ? V.c2 : 'rgba(255,255,255,0.3)', animation: 'go-sub 0.5s 0.75s both' }}>
                {iWon ? 'You are on the winning side!' : 'Better luck next time...'}
              </p>
            </div>

            {/* Victory method card */}
            {isClueGuessWin && state.winnerClueUserId ? (
              <div
                className="relative overflow-hidden w-full max-w-md rounded-2xl border px-4 py-4 sm:px-6 sm:py-5 flex items-start gap-3 sm:gap-4"
                style={{
                  borderColor: V.border,
                  background: `linear-gradient(135deg, ${V.c3}28, ${V.soft})`,
                  boxShadow: `0 0 40px ${V.soft}, inset 0 1px 0 rgba(255,255,255,0.08)`,
                  animation: 'go-slide 0.7s 0.9s cubic-bezier(0.16,1,0.3,1) both',
                }}
              >
                <div className="absolute top-0 bottom-0 w-20 pointer-events-none" style={{ background: 'linear-gradient(90deg,transparent,rgba(255,255,255,0.07),transparent)', animation: 'go-shine 2.5s 1.5s ease-in-out infinite' }} />
                <TargetSVG className="w-7 h-7 sm:w-9 sm:h-9 shrink-0 mt-0.5" style={{ color: V.c2 } as React.CSSProperties} />
                <div className="min-w-0">
                  <p className="text-[8px] sm:text-[9px] font-black tracking-[0.4em] uppercase mb-1 sm:mb-1.5" style={{ color: `${V.c2}80` }}>Victory Method · Instant Guess</p>
                  <p className="text-xs sm:text-sm md:text-base font-bold text-white/90 leading-snug break-words">
                    <span className="font-black" style={{ color: V.c2 }}>
                      {(state.players || []).find(p => p.id === state.winnerClueUserId)?.username}
                    </span>{' '}wrote the exact secret word as their clue!
                  </p>
                  {state.secretWord && (
                    <p className="text-[10px] sm:text-xs text-white/40 font-semibold mt-2">
                      The word was: <span className="font-black text-xs sm:text-sm" style={{ color: V.c2 }}>"{state.secretWord}"</span>
                    </p>
                  )}
                </div>
              </div>
            ) : state.secretWord ? (
              <p className="text-xs sm:text-sm font-semibold text-white/30" style={{ animation: 'go-sub 0.5s 1s both' }}>
                Secret word: <span className="font-black" style={{ color: V.c2 }}>"{state.secretWord}"</span>
              </p>
            ) : null}

            {/* Play Again */}
            {canControlGame && (
              <button
                onClick={onPlayAgain}
                className="relative overflow-hidden flex items-center gap-2 sm:gap-3 px-6 py-3.5 sm:px-10 sm:py-4 rounded-xl sm:rounded-2xl font-black text-xs sm:text-sm tracking-[0.3em] uppercase text-white transition-transform hover:scale-[1.04] active:scale-[0.97] mt-2 sm:mt-4 w-full sm:w-auto justify-center"
                style={{
                  background: `linear-gradient(135deg, ${V.c3}, ${V.c1}, ${V.c2})`,
                  boxShadow: `0 0 50px ${V.glow}, 0 4px 20px rgba(0,0,0,0.5)`,
                  animation: 'go-sub 0.6s 1.5s both',
                }}
              >
                <div className="absolute top-0 bottom-0 w-24 pointer-events-none" style={{ background: 'linear-gradient(90deg,transparent,rgba(255,255,255,0.15),transparent)', animation: 'go-shine 2s 2s ease-in-out infinite' }} />
                <RefreshSVG className="w-4 h-4 sm:w-5 sm:h-5" />
                Play Again
              </button>
            )}
          </div>

          {/* ═══════════════════════════════════
              RIGHT / BOTTOM — Agent Team Panel
          ═══════════════════════════════════ */}
          <div
            className="w-full lg:w-72 xl:w-80 shrink-0 flex flex-col gap-3 px-4 py-6 sm:px-5 sm:py-8 lg:py-10 border-t lg:border-t-0 lg:border-l overflow-visible lg:overflow-y-auto girgit-scroll relative z-20"
            style={{ borderColor: 'rgba(255,255,255,0.07)', background: 'rgba(0,0,0,0.25)', backdropFilter: 'blur(12px)' }}
          >
            {/* Agent Team header */}
            <div className="flex items-center gap-2 sm:gap-2.5 shrink-0 mb-1 sm:mb-2" style={{ animation: 'go-sub 0.5s 1.1s both' }}>
              <AgentSVG className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-400" />
              <span className="text-[9px] sm:text-[10px] font-black tracking-[0.3em] uppercase text-emerald-400 flex-1">Agent Team</span>
              {!girgitsWon && (
                <span className="text-[8px] sm:text-[9px] font-black uppercase tracking-widest px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full"
                  style={{ background: 'rgba(5,150,105,0.3)', border: '1px solid rgba(110,231,183,0.4)', color: '#6EE7B7' }}>
                  Winners
                </span>
              )}
            </div>

            <div className="flex flex-col gap-2 sm:gap-2.5 pb-8 lg:pb-0">
              {agentPlayers.length > 0
                ? agentPlayers.map((p, i) => <AgentRow key={p.id} p={p} delay={1.2 + i * 0.08} />)
                : <p className="text-[10px] sm:text-xs text-white/15 italic text-center py-6 sm:py-8">No Agents</p>}
            </div>
          </div>

        </div>
      </div>
    </>
  );
}
