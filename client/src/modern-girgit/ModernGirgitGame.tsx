/**
 * ModernGirgitGame.tsx — Pixel-faithful free4talk/ Modern Girgit game shell.
 * Graphite + Cool Indigo (#090b12 / #121624 / #6366f1 / Rose #fb7185).
 * No word board. Keeps main-product Room FloatingChat + separate Girgit Comms button (2+ Girgits).
 */
import { Socket } from 'socket.io-client';
import { useGirgitGame } from './useGirgitGame';
import RoleRevealPhase from './phases/RoleRevealPhase';
import ClueTurnsPhase from './phases/ClueTurnsPhase';
import DiscussionPhase from './phases/DiscussionPhase';
import VotingPhase from './phases/VotingPhase';
import EliminationPhase from './phases/EliminationPhase';
import GameOverPhase from './phases/GameOverPhase';
import GamePlayersMenu from './components/GamePlayersMenu';
import UserMenu from '../components/UserMenu';
import FloatingChat from '../components/FloatingChat';
import { FusionFaviconMark, IconClock, IconFlame } from './components/GirgitIcons';
import { GirgitRoleBanner } from './components/GirgitSharedUI';
import './styles/girgit-f4t.css';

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

function phaseLabel(phase: string, isRevote?: boolean) {
  switch (phase) {
    case 'ROLE_REVEAL':
      return 'Role Reveal';
    case 'CLUE_TURNS':
      return 'Clue Turns';
    case 'DISCUSSION':
      return 'Discussion';
    case 'VOTING':
      return isRevote ? 'Sudden-Death Revote' : 'Voting';
    case 'ELIMINATION':
      return 'Elimination';
    case 'GAME_OVER':
      return 'Game Over';
    default:
      return phase;
  }
}

export default function ModernGirgitGame({
  socket,
  code,
  user,
  room,
  onLeaveRoom,
  onKickPlayer,
  onRemovePlayer,
  onPromoteHost,
}: Props) {
  const currentUserId = String((user as any)?._id || user?.id || '');
  const isHost = String(room.hostId?._id || room.hostId) === currentUserId;
  const isCoHost = room.coHosts?.some((id: any) => String(id._id || id) === currentUserId);
  const canControlGame = isHost || isCoHost;

  const {
    gameState,
    myReveal,
    timeLeft,
    myVote,
    hasSubmittedClue,
    submitClue,
    submitVote,
    submitClueReaction,
    submitDiscussionReady,
    nextRound,
    playAgain,
  } = useGirgitGame(socket, code, currentUserId);

  const totalRounds = gameState?.totalRounds ?? room.settings?.roundCount ?? 3;

  if (!gameState) {
    return (
      <div className="mg-app items-center justify-center gap-3 px-4" data-theme="girgit">
        <div className="w-8 h-8 border-4 border-[#6366f1] border-t-transparent rounded-full animate-spin" />
        <p className="text-xs font-black tracking-[0.28em] uppercase text-[#a5b4fc]">
          Loading Modern Girgit...
        </p>
      </div>
    );
  }

  const phase = gameState.phase;
  const isGirgit = Boolean(myReveal?.isGirgit);
  const hasMultipleGirgits =
    isGirgit && (myReveal?.allyIds || myReveal?.girgitIds || []).length >= 2;
  const formatTimer = (s: number) =>
    `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  const urgent = timeLeft > 0 && timeLeft <= 10;
  const showCompactRoleBanner = ['CLUE_TURNS', 'DISCUSSION', 'VOTING'].includes(phase);

  return (
    <div className="mg-app mobile-nav-clearance" data-theme="girgit">
      {/* Pinned Holographic Topbar (exact free4talk/ layout) */}
      <header className="mg-topbar">
        <div className="mg-brand">
          <div className="mg-brand-mark">
            <FusionFaviconMark className="w-8 h-8 block" />
          </div>
          <div className="mg-brand-text">
            <div className="mg-brand-name">MODERN GIRGIT</div>
            <div className="mg-brand-meta">
              <span>{phaseLabel(phase, gameState.isRevote)}</span>
              {gameState.currentRoundNumber > 0 && (
                <span>
                  / Round {gameState.currentRoundNumber} of {totalRounds}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="mg-holo-strip">
          {gameState.category && (
            <div className="mg-holo-pill blue">
              <span className="k">Category</span>
              <span className="dot" />
              <span className="v">{gameState.category}</span>
            </div>
          )}
          {phase !== 'GAME_OVER' && myReveal?.word && (
            <div className={`mg-holo-pill ${isGirgit ? 'crimson' : 'emerald'}`}>
              <span className="k">{isGirgit ? 'Decoy' : 'Word'}</span>
              <span className="dot" />
              <span className="v">{myReveal.word}</span>
            </div>
          )}
        </div>

        <div className="mg-topbar-right">
          {timeLeft > 0 && phase !== 'ELIMINATION' && phase !== 'GAME_OVER' && (
            <div className={`mg-timer-card${urgent ? ' urgent' : ''}`}>
              <IconClock className="w-3.5 h-3.5" palette={urgent ? 'crimson' : 'blue'} />
              <span>{formatTimer(timeLeft)}</span>
            </div>
          )}

          <button
            type="button"
            onClick={onLeaveRoom}
            className="mg-icon-btn danger"
            title="Leave Room"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.4}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            <span className="hidden sm:inline">Leave</span>
          </button>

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
      </header>

      {/* Main Full-Width Phase Stage */}
      <main className="mg-stage girgit-scroll">
        <div className="mg-stage-inner">
          {showCompactRoleBanner && (
            <GirgitRoleBanner
              state={gameState}
              reveal={myReveal}
              currentUserId={currentUserId}
              compact
            />
          )}

          {phase === 'ROLE_REVEAL' && (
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
              currentUserId={currentUserId}
              timeLeft={timeLeft}
              hasSubmittedClue={hasSubmittedClue}
              onSubmitClue={submitClue}
              onReactClue={submitClueReaction}
            />
          )}

          {phase === 'DISCUSSION' && (
            <DiscussionPhase
              state={gameState}
              currentUserId={currentUserId}
              submitClueReaction={submitClueReaction}
              submitDiscussionReady={submitDiscussionReady}
            />
          )}

          {phase === 'VOTING' && (
            <VotingPhase
              state={gameState}
              currentUserId={currentUserId}
              myVote={myVote}
              onVote={submitVote}
              onReactClue={submitClueReaction}
            />
          )}

          {phase === 'ELIMINATION' && (
            <EliminationPhase
              state={gameState}
              reveal={myReveal}
              currentUserId={currentUserId}
              canControlGame={canControlGame}
              onNextRound={nextRound}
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
      </main>

      {/* Separate Encrypted Girgit Comms Floating Button (strictly when 2+ Girgits) */}
      {hasMultipleGirgits && (
        <FloatingChat
          socket={socket}
          code={code}
          currentUserId={currentUserId}
          currentUsername={user?.username}
          players={(gameState.players || []).map((p: any) => p?.username)}
          eventNamePrefix="girgit"
          title="Girgit Comms"
          className="bottom-[88px] right-4 md:bottom-[104px] md:right-8"
          buttonClassName="bg-[#e11d48] hover:bg-[#be123c] shadow-xl"
          badgeClassName="bg-[#6366f1] border-[#090b12]"
          icon={<IconFlame className="w-5 h-5 sm:w-6 sm:h-6" palette="white" />}
        />
      )}
    </div>
  );
}
