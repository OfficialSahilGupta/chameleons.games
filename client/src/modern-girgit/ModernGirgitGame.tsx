/**
 * ModernGirgitGame.tsx — Root game UI for Modern Girgit mode.
 *
 * Delegates rendering to the correct phase component based on `gameState.phase`.
 * Sits inside the existing Room page wherever GameUI would normally render,
 * gated by `room.settings.gameMode === 'girgit'`.
 *
 * Reuses FloatingChat (unchanged) with emerald accent tint via className override.
 */
import React, { useState, useEffect } from 'react';
import { Socket } from 'socket.io-client';
import { useGirgitGame } from './useGirgitGame';
import RoleRevealPhase from './phases/RoleRevealPhase';
import ClueTurnsPhase from './phases/ClueTurnsPhase';
import DiscussionPhase from './phases/DiscussionPhase';
import VotingPhase from './phases/VotingPhase';
import EliminationPhase from './phases/EliminationPhase';
import GameOverPhase from './phases/GameOverPhase';
import GirgitScoreboard from './components/GirgitScoreboard';
import GamePlayersMenu from './components/GamePlayersMenu';
import UserMenu from '../components/UserMenu';
import { getAvatarUrl, getDefaultAvatarUrl } from '../utils/avatar';
import FloatingChat from '../components/FloatingChat';
import GirgitCountdownRing from './components/GirgitCountdownRing';

/* ── MyWordChip: Responsive role + word display in the header ── */
function MyWordChip({ word, isGirgit, allies }: { word?: string, isGirgit?: boolean, allies?: { username: string, avatarUrl: string | null }[] }) {
  if (!word) return null;

  const hasAllies = allies && allies.length > 0;

  return (
    <div className={`flex items-center gap-1.5 sm:gap-3 px-2 sm:px-4 py-1.5 sm:py-2.5 rounded-xl sm:rounded-2xl border backdrop-blur-md shadow-md max-w-full min-w-0 ${
      isGirgit
        ? 'bg-girgit-surface-2/40 border-girgit-accent shadow-[0_0_12px_var(--girgit-accent-glow)]'
        : 'bg-white/5 border-white/20'
    }`}>
      {/* Role Badge */}
      <div className={`flex items-center gap-1 sm:gap-2 px-2 sm:px-3 py-1 sm:py-1.5 rounded-lg sm:rounded-xl shrink-0 ${
        isGirgit
          ? 'bg-girgit-accent text-girgit-bg'
          : 'bg-white/20 text-white'
      }`}>
        <div className="w-4 h-4 sm:w-5 sm:h-5 shrink-0 flex items-center justify-center">
          {isGirgit ? (
            <svg viewBox="0 0 24 24" fill="none" className="w-full h-full text-girgit-bg" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2C8.5 2 5 4.5 4 8c-1 3.5 1 7 4 9v3l4-2 4 2v-3c3-2 5-5.5 4-9-1-3.5-4.5-6-8-6z"/>
              <circle cx="12" cy="10" r="2" fill="currentColor"/>
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="none" className="w-full h-full text-white" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="10" cy="10" r="6"/>
              <path d="M21 21l-6-6"/>
              <path d="M10 7v3h3"/>
            </svg>
          )}
        </div>
        <span className="text-[10px] sm:text-xs font-black tracking-widest uppercase whitespace-nowrap">
          {isGirgit ? 'Girgit' : 'Agent'}
        </span>
      </div>

      {/* Divider */}
      <div className={`w-px h-4 sm:h-6 shrink-0 ${isGirgit ? 'bg-girgit-accent/30' : 'bg-white/20'}`} />

      {/* Allies Group — only show on sm+ for space */}
      {isGirgit && hasAllies && (
        <>
          <div className="hidden sm:flex items-center gap-1.5">
            {allies!.slice(0, 2).map((ally, i) => (
              <div key={i} className="flex items-center gap-1 bg-girgit-accent/10 border border-girgit-accent/30 rounded-md px-1.5 py-0.5">
                <svg viewBox="0 0 24 24" fill="none" className="w-2.5 h-2.5 text-girgit-accent shrink-0" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 2C8.5 2 5 4.5 4 8c-1 3.5 1 7 4 9v3l4-2 4 2v-3c3-2 5-5.5 4-9-1-3.5-4.5-6-8-6z"/>
                  <circle cx="12" cy="10" r="2" fill="currentColor"/>
                </svg>
                <span className="text-[9px] sm:text-[10px] font-black text-girgit-accent uppercase tracking-wider whitespace-nowrap max-w-[60px] truncate">{ally.username}</span>
              </div>
            ))}
            {allies!.length > 2 && (
              <span className="text-[9px] text-girgit-accent font-black">+{allies!.length - 2}</span>
            )}
          </div>
          {/* On mobile: just show ally count */}
          <div className="flex sm:hidden items-center gap-1 bg-girgit-accent/10 border border-girgit-accent/30 rounded-md px-1.5 py-0.5">
            <svg viewBox="0 0 24 24" fill="none" className="w-2.5 h-2.5 text-girgit-accent shrink-0" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2C8.5 2 5 4.5 4 8c-1 3.5 1 7 4 9v3l4-2 4 2v-3c3-2 5-5.5 4-9-1-3.5-4.5-6-8-6z"/>
              <circle cx="12" cy="10" r="2" fill="currentColor"/>
            </svg>
            <span className="text-[9px] font-black text-girgit-accent uppercase">{allies!.length}</span>
          </div>
          <div className="hidden sm:block w-px h-6 bg-girgit-accent/30 shrink-0" />
        </>
      )}

      {/* Word */}
      <span className={`text-sm sm:text-lg lg:text-xl font-black tracking-widest uppercase min-w-0 truncate max-w-[80px] sm:max-w-[120px] lg:max-w-[160px] ${
        isGirgit ? 'text-girgit-accent' : 'text-white'
      } drop-shadow-md`}>
        {word}
      </span>
    </div>
  );
}

interface Props {
  socket: Socket | null;
  code: string;
  user: any;
  room: any;
  onLeaveRoom: () => void;
  onKickPlayer: (id: string) => void;
  onRemovePlayer?: (id: string) => void;
  onPromoteHost?: (id: string) => void;
}

export default function ModernGirgitGame({ socket, code, user, room, onLeaveRoom, onKickPlayer, onRemovePlayer, onPromoteHost }: Props) {
  const currentUserId = (user as any)?._id || user?.id;
  const isHost = String(room.hostId._id || room.hostId) === String(currentUserId);
  const isCoHost = room.coHosts?.some((id: any) => String(id._id || id) === String(currentUserId));
  const canControlGame = isHost || isCoHost;

  const {
    gameState,
    myReveal,
    timeLeft,
    myVote,
    hasSubmittedClue,
    scoreDeltas,
    showDeltas,
    submitClue,
    submitVote,
    submitClueReaction,
    submitDiscussionReady,
    submitGirgitGuess,
    callVote,
    nextRound,
    playAgain,
  } = useGirgitGame(socket, code, currentUserId);

  const timerSeconds = room.settings?.timerSeconds ?? 30;
  const discussionSeconds = room.settings?.discussionSeconds ?? 120;
  const votingSeconds = room.settings?.votingSeconds ?? 30;
  const totalRounds = room.settings?.roundCount ?? 5;

  if (!gameState) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-3 px-4" data-theme="girgit">
        {/* Background glow */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] sm:w-[500px] h-[300px] sm:h-[500px] rounded-full bg-girgit-accent-glow blur-[100px]" />
        </div>
        <div className="w-7 h-7 sm:w-8 sm:h-8 border-4 border-girgit-muted border-t-transparent rounded-full animate-spin" />
        <p className="text-[10px] font-black tracking-[0.4em] uppercase text-girgit-accent text-center">
          Loading Modern Girgit…
        </p>
      </div>
    );
  }

  const phase = gameState.phase;
  const isLastRound = gameState.currentRoundNumber >= (gameState.settings?.roundCount ?? totalRounds);

  return (
    <div
      className="relative flex flex-col h-full min-h-0 gap-2 sm:gap-3 lg:gap-4 bg-girgit-bg mobile-nav-clearance"
      data-theme="girgit"
    >
      {/* ── Background ambiance ── */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-none sm:rounded-2xl bg-girgit-bg">
        <div className="absolute -top-1/4 -left-1/4 w-[60%] h-[60%] rounded-full bg-girgit-surface-2 blur-[120px] opacity-20" />
        <div className="absolute -top-1/4 -right-1/4 w-[60%] h-[60%] rounded-full bg-girgit-surface-2 blur-[120px] opacity-20" />
        <div className="absolute -bottom-1/4 -left-1/4 w-[60%] h-[60%] rounded-full bg-girgit-surface-2 blur-[120px] opacity-20" />
        <div className="absolute -bottom-1/4 -right-1/4 w-[60%] h-[60%] rounded-full bg-girgit-surface-2 blur-[120px] opacity-20" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[80%] h-[80%] rounded-full bg-girgit-accent-glow blur-[150px] opacity-20" />

        {/* Pixel grid */}
        <div
          className="absolute inset-0 opacity-[0.05]"
          style={{
            backgroundImage:
              'linear-gradient(var(--girgit-muted, #594D99) 1px, transparent 1px), linear-gradient(90deg, var(--girgit-muted, #594D99) 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }}
        />
      </div>

      {/* ── PERSISTENT HEADER ── */}
      <div className="relative z-50 w-full flex items-center justify-between px-2 sm:px-4 lg:px-6 py-2 sm:py-2.5 bg-girgit-surface border border-girgit-border rounded-none sm:rounded-xl backdrop-blur-md shadow-lg shrink-0">

        {/* Left: Round + Timer */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
          <span className="text-xs sm:text-sm font-bold tracking-wider text-girgit-text-muted uppercase whitespace-nowrap shrink-0">
            R{gameState.currentRoundNumber}<span className="hidden sm:inline">ound {gameState.currentRoundNumber}</span>
          </span>

          {phase === 'DISCUSSION' && (
            <>
              <div className="w-px h-5 bg-girgit-border hidden xs:block mx-0.5 shrink-0" />
              <div className={`flex items-center gap-1.5 sm:gap-2.5 px-2 sm:px-3 py-1 rounded-full border shadow-md relative overflow-hidden transition-all duration-500 max-w-[100px] sm:max-w-[160px] shrink-0 ${timeLeft <= 30 && timeLeft > 0 ? 'border-red-500/50 bg-red-950/40' : 'border-girgit-accent/40 bg-black/40'}`}>
                <div className={`absolute top-0 left-0 bottom-0 transition-all duration-1000 ease-linear ${timeLeft <= 30 && timeLeft > 0 ? 'bg-red-500/30' : 'bg-girgit-accent/20'}`} style={{ width: `${Math.max(0, Math.min(100, (timeLeft / discussionSeconds) * 100))}%` }} />
                <span className="relative z-10 text-[9px] font-black text-white/70 tracking-[0.15em] uppercase hidden md:inline">Discussion</span>
                <span className={`relative z-10 text-[10px] sm:text-xs font-black tracking-widest tabular-nums whitespace-nowrap ${timeLeft <= 30 && timeLeft > 0 ? 'text-red-400 animate-pulse' : 'text-girgit-accent'}`}>
                  {Math.floor(timeLeft / 60).toString().padStart(2, '0')}:{(timeLeft % 60).toString().padStart(2, '0')}
                </span>
              </div>
            </>
          )}

          {phase === 'VOTING' && (
            <>
              <div className="w-px h-5 bg-girgit-border hidden xs:block mx-0.5 shrink-0" />
              <div className={`flex items-center gap-1.5 sm:gap-2.5 px-2 sm:px-3 py-1 rounded-full border shadow-md relative overflow-hidden transition-all duration-500 max-w-[100px] sm:max-w-[150px] shrink-0 ${timeLeft <= 10 && timeLeft > 0 ? 'border-red-500/50 bg-red-950/40' : 'border-girgit-accent/40 bg-black/40'}`}>
                <div className={`absolute top-0 left-0 bottom-0 transition-all duration-1000 ease-linear ${timeLeft <= 10 && timeLeft > 0 ? 'bg-red-500/30' : 'bg-girgit-accent/20'}`} style={{ width: `${Math.max(0, Math.min(100, (timeLeft / votingSeconds) * 100))}%` }} />
                <span className="relative z-10 text-[9px] font-black text-white/70 tracking-[0.15em] uppercase hidden md:inline">{gameState.isRevote ? 'Revote' : 'Vote'}</span>
                <span className={`relative z-10 text-[10px] sm:text-xs font-black tracking-widest tabular-nums whitespace-nowrap ${timeLeft <= 10 && timeLeft > 0 ? 'text-red-400 animate-pulse' : 'text-girgit-accent'}`}>
                  {Math.floor(timeLeft / 60).toString().padStart(2, '0')}:{(timeLeft % 60).toString().padStart(2, '0')}
                </span>
              </div>
            </>
          )}
        </div>

        {/* Right: Word chip + Leave + User */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0 ml-2">
          <MyWordChip
            word={myReveal?.word || undefined}
            isGirgit={myReveal?.isGirgit}
            allies={
              myReveal?.isGirgit && myReveal.girgitIds && gameState.players
                ? myReveal.girgitIds
                    .filter(id => id !== currentUserId)
                    .map(id => {
                      const p = gameState.players.find(pl => pl?.id === id);
                      return p ? { username: p.username, avatarUrl: p.avatarUrl } : null;
                    })
                    .filter(Boolean) as { username: string, avatarUrl: string | null }[]
                : undefined
            }
          />
          <div className="w-px h-5 sm:h-6 bg-girgit-border hidden sm:block mx-0.5" />
          {/* Desktop leave button */}
          <button
            onClick={onLeaveRoom}
            className="hidden sm:flex items-center justify-center px-2.5 py-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/30 transition-all rounded-full group shadow-[0_0_15px_rgba(239,68,68,0.15)]"
            title="Leave Room"
          >
            <svg className="w-3.5 h-3.5 mr-1 group-hover:-translate-x-0.5 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            <span className="text-[10px] font-black uppercase tracking-widest">Leave</span>
          </button>
          {/* Mobile leave button (icon only) */}
          <button
            onClick={onLeaveRoom}
            className="flex sm:hidden items-center justify-center w-8 h-8 bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/30 transition-all rounded-full"
            title="Leave Room"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
          </button>
          <div className="pl-1 sm:pl-1.5 flex items-center gap-1.5 sm:gap-2">
            <GamePlayersMenu
              room={room}
              players={gameState.players || []}
              currentUserId={currentUserId}
              onKickPlayer={onKickPlayer}
              onRemovePlayer={onRemovePlayer}
              onPromoteHost={onPromoteHost}
            />
            <UserMenu />
          </div>
        </div>
      </div>


      {/* ── MAIN COLUMNS ── */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0 gap-2 sm:gap-3 lg:gap-4 relative z-10 overflow-hidden">

        {/* ── MAIN PHASE AREA ── */}
        <div className="relative z-10 flex-1 min-h-0 flex flex-col rounded-none sm:rounded-2xl border bg-girgit-surface border-girgit-border p-3 sm:p-4 lg:p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] overflow-hidden">
          {/* ── PHASE ROUTER ── */}
          {(phase === 'assigning_roles' || phase === 'ROLE_REVEAL') && (
            <RoleRevealPhase
              state={gameState}
              reveal={myReveal}
              currentUserId={currentUserId}
              onReady={() => socket?.emit('girgit:ready', { code })}
              timeLeft={timeLeft}
            />
          )}

          {phase === 'CLUE_TURNS' && (
            <ClueTurnsPhase
              state={gameState}
              reveal={myReveal}
              currentUserId={currentUserId}
              timeLeft={timeLeft}
              hasSubmittedClue={hasSubmittedClue}
              onSubmitClue={submitClue}
              timerSeconds={timerSeconds}
              totalRounds={totalRounds}
            />
          )}

          {phase === 'DISCUSSION' && (
            <DiscussionPhase
              state={gameState}
              reveal={myReveal}
              currentUserId={currentUserId}
              timeLeft={timeLeft}
              canControlGame={canControlGame}
              onCallVote={callVote}
              discussionSeconds={discussionSeconds}
              socket={socket}
              code={code}
              user={user}
              submitClueReaction={submitClueReaction}
              submitDiscussionReady={submitDiscussionReady}
            />
          )}

          {phase === 'VOTING' && (
            <VotingPhase
              state={gameState}
              reveal={myReveal}
              currentUserId={currentUserId}
              myVote={myVote}
              timeLeft={timeLeft}
              onVote={submitVote}
              votingSeconds={votingSeconds}
            />
          )}

          {phase === 'ELIMINATION' && (
            <EliminationPhase
              state={gameState}
              reveal={myReveal}
              currentUserId={currentUserId}
              canControlGame={canControlGame}
              onNextRound={nextRound}
              submitGirgitGuess={submitGirgitGuess}
            />
          )}

          {phase === 'GAME_OVER' && (
            <GameOverPhase
              state={gameState}
              currentUserId={currentUserId}
              canControlGame={canControlGame}
              onPlayAgain={playAgain}
            />
          )}
        </div>
      </div>

    {/* ── GIRGIT CHAT ── */}
    {myReveal?.girgitIds && myReveal.girgitIds.length > 1 && myReveal.girgitIds.includes(currentUserId) && (
      <FloatingChat
        socket={socket}
        code={code}
        currentUserId={currentUserId}
        currentUsername={user?.username}
        players={(gameState.players || []).map((p: any) => p?.username)}
        eventNamePrefix="girgit"
        title="Girgit Comms"
        className="bottom-[88px] right-3 md:bottom-[104px] md:right-8"
        buttonClassName="bg-girgit-accent hover:bg-[#A68CFF] shadow-[0_0_20px_var(--girgit-accent-glow)]"
        badgeClassName="bg-red-500 border-girgit-bg"
        icon={
          <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5 sm:w-6 sm:h-6 text-girgit-bg" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 2C8.5 2 5 4.5 4 8c-1 3.5 1 7 4 9v3l4-2 4 2v-3c3-2 5-5.5 4-9-1-3.5-4.5-6-8-6z"/>
            <circle cx="12" cy="10" r="2" fill="currentColor"/>
          </svg>
        }
      />
    )}
  </div>
  );
}
