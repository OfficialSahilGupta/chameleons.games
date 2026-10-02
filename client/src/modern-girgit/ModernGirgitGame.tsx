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

function MyWordChip({ word }: { word?: string }) {
  const [peek, setPeek] = useState(false);

  useEffect(() => {
    if (peek) {
      const t = setTimeout(() => setPeek(false), 3000);
      return () => clearTimeout(t);
    }
  }, [peek]);

  if (!word) return null;

  return (
    <div className="flex items-center gap-2">
      <span className="text-[10px] text-emerald-400/60 font-black tracking-[0.2em] uppercase">
        My Word
      </span>
      <button
        onClick={() => setPeek(true)}
        className="px-4 py-1.5 rounded-full border bg-black/40 border-emerald-500/30 text-xs font-black tracking-widest uppercase transition-all"
        style={{
          boxShadow: peek ? '0 0 20px rgba(16,185,129,0.4)' : 'none',
          color: peek ? '#f0abfc' : 'rgba(255,255,255,0.3)',
        }}
      >
        {peek ? word : 'TAP TO PEEK'}
      </button>
    </div>
  );
}

interface Props {
  socket: Socket | null;
  code: string;
  user: any;
  room: any;
}

export default function ModernGirgitGame({ socket, code, user, room }: Props) {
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
      <div className="flex flex-col items-center justify-center h-full gap-3">
        {/* Background glow */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full bg-emerald-600/10 blur-[100px]" />
        </div>
        <div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
        <p
          className="text-[10px] font-black tracking-[0.4em] uppercase"
          style={{ color: '#c084fc' }}
        >
          Loading Modern Girgit…
        </p>
      </div>
    );
  }

  const phase = gameState.phase;
  const isLastRound = gameState.currentRoundNumber >= (gameState.settings?.roundCount ?? totalRounds);

  return (
    <div
      className="relative flex flex-col h-full min-h-0 gap-4"
      style={{ color: 'white' }}
    >
            {/* ── Background ambiance ── */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-2xl bg-[#020b0e]">
        {/* Symmetrical Emerald glows in all 4 corners so the green is everywhere */}
        <div className="absolute -top-1/4 -left-1/4 w-[60%] h-[60%] rounded-full bg-emerald-500/15 blur-[120px]" />
        <div className="absolute -top-1/4 -right-1/4 w-[60%] h-[60%] rounded-full bg-emerald-500/15 blur-[120px]" />
        <div className="absolute -bottom-1/4 -left-1/4 w-[60%] h-[60%] rounded-full bg-emerald-500/15 blur-[120px]" />
        <div className="absolute -bottom-1/4 -right-1/4 w-[60%] h-[60%] rounded-full bg-emerald-500/15 blur-[120px]" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[80%] h-[80%] rounded-full bg-emerald-500/5 blur-[150px]" />

        {/* Pixel grid */}
        <div
          className="absolute inset-0 opacity-[0.02]"
          style={{
            backgroundImage:
              'linear-gradient(rgba(16,185,129,1) 1px, transparent 1px), linear-gradient(90deg, rgba(16,185,129,1) 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }}
        />
      </div>

      {/* ── PERSISTENT HEADER ── */}
      {phase !== 'LOBBY' && phase !== 'ROLE_REVEAL' && phase !== 'GAME_OVER' && (
        <div className="relative z-10 w-full flex items-center justify-between px-3 sm:px-6 py-3 bg-black/40 border border-emerald-500/20 rounded-xl backdrop-blur-md">
          <div className="flex items-center gap-3">
            <span className="text-[10px] font-black tracking-widest text-emerald-400 uppercase">
              Round {gameState.currentRoundNumber}
            </span>
          </div>
          <MyWordChip word={myReveal?.word || undefined} />
        </div>
      )}

      {/* ── MAIN COLUMNS ── */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0 gap-4 relative z-10">
        
        {/* ── MAIN PHASE AREA ── */}
        <div
          className="relative z-10 flex-1 min-h-0 overflow-y-auto rounded-2xl border p-4 sm:p-6"
          style={{
            background: 'rgba(5,6,15,0.95)',
            borderColor: 'rgba(16,185,129,0.15)',
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.04)',
          }}
        >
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
            scoreDeltas={scoreDeltas}
            showDeltas={showDeltas}
            onNextRound={nextRound}
            isLastRound={isLastRound}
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

      {/* ── SIDEBAR: Scoreboard (desktop) ── */}
      <div
        className="hidden lg:flex flex-col w-56 shrink-0 rounded-2xl border p-4 overflow-y-auto"
        style={{
          background: 'rgba(5,6,15,0.9)',
          borderColor: 'rgba(16,185,129,0.12)',
        }}
      >
        {/* Round indicator */}
        <div className="mb-4">
          <p className="text-[9px] text-emerald-400/60 font-black tracking-[0.4em] uppercase mb-1">
            Modern Girgit
          </p>
          <div className="flex items-center gap-2">
            <div
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-black"
              style={{
                background: 'rgba(16,185,129,0.1)',
                borderColor: 'rgba(16,185,129,0.25)',
                color: '#c084fc',
              }}
            >
              <span className="relative flex h-1.5 w-1.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-60" />
                <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-400" />
              </span>
              Round {gameState.currentRoundNumber}/{gameState.settings?.roundCount ?? totalRounds}
            </div>
          </div>
        </div>

        <GirgitScoreboard
          players={gameState.players}
          girgitIds={gameState.girgitIds}
          currentUserId={currentUserId}
          scoreDeltas={scoreDeltas}
          showDeltas={showDeltas}
          phase={phase}
        />
      </div>
    </div>
  </div>
  );
}
