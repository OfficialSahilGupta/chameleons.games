import { useState, useEffect, useRef } from 'react';
import { Socket } from 'socket.io-client';
import confetti from 'canvas-confetti';
import { playTick, playDing, playSting, playWin } from '../utils/soundFx';
import { getAvatarUrl } from '../utils/avatar';
import AnimatedWordCard from './AnimatedWordCard';

interface GameUIProps {
  socket: Socket | null;
  code: string;
  user: any;
  room: any;
  onPlayerClick?: (userId: string, e: React.MouseEvent) => void;
}

export default function GameUI({ socket, code, user, room, onPlayerClick }: GameUIProps) {
  const [gameState, setGameState] = useState<any>(null);
  const [myRoleData, setMyRoleData] = useState<{ category: string, word: string | null, isChameleon: boolean, boardWords?: string[] } | null>(null);
  const [clueInput, setClueInput] = useState('');
  const [guessInput, setGuessInput] = useState('');
  const [myVote, setMyVote] = useState<string | null>(null);
  const [hasSubmittedClue, setHasSubmittedClue] = useState(false);
  const currentUserId = (user as any)?._id || user?.id;
  const isSpectator = gameState?.players?.find((p: any) => String(p.id) === String(currentUserId))?.isSpectator;
  const isHost = String(room.hostId._id || room.hostId) === String(currentUserId);
  const isCoHost = room.coHosts?.some((id: any) => String(id._id || id) === String(currentUserId));
  const canControlGame = isHost || isCoHost;
  const [chameleonPeek, setChameleonPeek] = useState<{fromUserId: string, text: string} | null>(null);
  const [timeLeft, setTimeLeft] = useState(0);
  const [clueFeed, setClueFeed] = useState<any[]>([]);
  const [submittedPlayers, setSubmittedPlayers] = useState<Set<string>>(new Set());

  const [scoreDeltas, setScoreDeltas] = useState<Record<string, number>>({});
  const [animatedScores, setAnimatedScores] = useState<Record<string, number>>({});
  const [showDeltas, setShowDeltas] = useState(false);
  const prevScoresRef = useRef<Record<string, number>>({});
  const prevPhaseRef = useRef<string | null>(null);

  useEffect(() => {
    if (!socket) return;
    
    // Request initial state on mount
    socket.emit('game:requestState', { code });

    const handleGameState = (state: any) => {
      const newScores: Record<string, number> = {};
      if (state.players) {
        state.players.forEach((p: any) => {
          newScores[p.id] = p.score || 0;
        });
      }

      if (state.phase === 'reveal' && prevPhaseRef.current !== 'reveal') {
        const deltas: Record<string, number> = {};
        if (state.players) {
          state.players.forEach((p: any) => {
            const prevScore = prevScoresRef.current[p.id] || 0;
            deltas[p.id] = p.score - prevScore;
          });
        }
        setScoreDeltas(deltas);
        setShowDeltas(true);
        setAnimatedScores({...prevScoresRef.current});
        
        setTimeout(() => {
          setAnimatedScores(newScores);
        }, 1500);
      } else if (state.phase !== 'reveal') {
        setShowDeltas(false);
        setAnimatedScores(newScores);
      }

      prevScoresRef.current = newScores;
      prevPhaseRef.current = state.phase;

      setGameState(state);
      if (state.endsAt) {
        const remaining = Math.max(0, Math.floor((state.endsAt - Date.now()) / 1000));
        setTimeLeft(remaining);
      } else {
        setTimeLeft(0);
      }

      // Reset phase specific state
      if (state.phase === 'assigning_roles') {
        setClueInput('');
        setGuessInput('');
        setMyVote(null);
        setHasSubmittedClue(false);
        setChameleonPeek(null);
        setClueFeed([]);
        setSubmittedPlayers(new Set());
      }
      
      if (state.phase === 'discussion') {
        setSubmittedPlayers(new Set()); // Reset for voting
        setMyVote(null);
      }

      if (state.phase === 'reveal') {
        if (state.isChameleonEliminated) {
          playWin();
          confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 } });
        } else {
          playSting();
        }
      }

      if (state.phase === 'chameleon_guess') {
        playSting();
      }

      if (state.phase === 'game_over') {
        confetti({ particleCount: 300, spread: 100, origin: { y: 0.6 } });
      }
    };

    const handleWordReveal = (data: any) => {
      setMyRoleData(data);
    };

    const handleCluePeek = (data: any) => {
      setChameleonPeek(data);
    };

    const handleClueFeed = (data: any) => {
      setClueFeed(prev => [...prev, data]);
    };

    const handleClueSubmitted = (data: any) => {
      setSubmittedPlayers(prev => new Set(prev).add(data.userId));
      playDing();
    };

    const handleVoteSubmitted = (data: any) => {
      setSubmittedPlayers(prev => new Set(prev).add(data.userId));
      playDing();
    };

    socket.on('game:state', handleGameState);
    socket.on('word:reveal', handleWordReveal);
    socket.on('clue:peek', handleCluePeek);
    socket.on('clue:feed', handleClueFeed);
    socket.on('clue:submitted', handleClueSubmitted);
    socket.on('vote:submitted', handleVoteSubmitted);

    return () => {
      socket.off('game:state', handleGameState);
      socket.off('word:reveal', handleWordReveal);
      socket.off('clue:peek', handleCluePeek);
      socket.off('clue:feed', handleClueFeed);
      socket.off('clue:submitted', handleClueSubmitted);
      socket.off('vote:submitted', handleVoteSubmitted);
    };
  }, [socket]);

  // Timer countdown
  useEffect(() => {
    if (timeLeft > 0) {
      const timer = setInterval(() => {
        setTimeLeft(prev => {
          const next = prev - 1;
          if (next > 0 && next <= 5) playTick();
          return next;
        });
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [timeLeft]);

  const submitClue = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clueInput || hasSubmittedClue) return;
    socket?.emit('game:clue:submit', { code, text: clueInput });
    setHasSubmittedClue(true);
  };

  const submitVote = (votedForId: string) => {
    setMyVote(votedForId);
    socket?.emit('game:vote:submit', { code, votedForId });
  };

  const callVote = () => {
    socket?.emit('game:callVote', { code });
  };

  const submitGuess = (e: React.FormEvent) => {
    e.preventDefault();
    if (!guessInput) return;
    socket?.emit('game:chameleonGuess', { code, guess: guessInput });
  };

  const handlePlayAgain = () => {
    socket?.emit('room:playAgain', { code });
  };

  const renderBoardGrid = () => {
    if (!myRoleData?.boardWords) return null;
    return (
      <div className="w-full flex flex-col items-center gap-6">
        {/* The Grid Arena */}
        <div className="relative w-full max-w-[min(100%,48vh)] aspect-square flex justify-center z-10 mx-auto mt-2">
          <div className="absolute inset-0 bg-gradient-to-b from-blue-500/5 to-purple-500/5 rounded-[2rem] blur-xl pointer-events-none -z-10" />
          <div className="grid grid-cols-3 gap-2 sm:gap-3 p-3 md:p-4 bg-slate-900/90 rounded-[2rem] border-2 border-slate-700/80 shadow-[0_0_40px_rgba(0,0,0,0.6),inset_0_0_20px_rgba(59,130,246,0.05)] backdrop-blur-xl w-full h-full relative overflow-hidden">
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(59,130,246,0.1),transparent_70%)] pointer-events-none" />
            
            {myRoleData.boardWords.map((bw, idx) => {
              const isSecret = !myRoleData.isChameleon && bw === myRoleData.word;
              return (
                <div key={idx} className="relative z-10">
                  <AnimatedWordCard
                    word={bw}
                    category={gameState?.category || "default"}
                    isSecret={isSecret}
                  />
                </div>
              );
            })}
          </div>
        </div>

        {/* Discussion Actions */}
        {gameState.phase === 'discussion' && (
          <div className="mt-0 animate-fade-in-up">
            <button 
              onClick={callVote}
              className="group relative inline-flex items-center gap-2 justify-center px-6 sm:px-8 py-2.5 sm:py-3.5 bg-gradient-to-r from-red-600/90 to-rose-600/90 hover:from-red-500 hover:to-rose-500 active:scale-95 text-white font-black uppercase tracking-widest text-xs sm:text-sm rounded-2xl transition-all shadow-[0_4px_20px_rgba(225,29,72,0.4)] hover:shadow-[0_8px_30px_rgba(225,29,72,0.6)] border border-red-400/30 overflow-hidden w-full sm:w-auto max-w-xs"
            >
              <div className="absolute inset-0 opacity-0 group-hover:opacity-20 bg-[linear-gradient(110deg,transparent,rgba(255,255,255,1),transparent)] -translate-x-[100%] group-hover:animate-[shimmer_1.5s_infinite]" />
              <svg className="w-4 h-4 sm:w-5 sm:h-5 text-red-200" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
              Call Vote Early
            </button>
          </div>
        )}
      </div>
    );
  };

  if (!gameState) {
    return <div className="text-center mt-20 text-xl animate-pulse">Initializing Game Engine...</div>;
  }

  const pendingOffline = gameState.players?.filter((p: any) => p.isOnline === false && !p.hasLeftRound) || [];
  const isPaused = pendingOffline.length > 0 && ['clue_writing', 'discussion', 'voting', 'chameleon_guess'].includes(gameState.phase);

  // Handle Game Over differently, as it's the end of the session
  if (gameState.phase === 'game_over') {
    return (
      <div className="w-full h-full glass-panel rounded-2xl p-4 md:p-8 border border-slate-200 dark:border-slate-700 shadow-2xl flex flex-col justify-center items-center gap-4 overflow-hidden">
        <h2 className="text-4xl md:text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-green-400 shrink-0">Game Over!</h2>
        
        <div className="bg-slate-50 dark:bg-gray-900 rounded-xl p-4 md:p-6 max-w-2xl w-full shadow-inner border border-slate-300 dark:border-gray-700 flex flex-col shrink-0">
          <h3 className="text-lg md:text-xl font-bold mb-3 text-slate-700 dark:text-gray-300 uppercase tracking-widest border-b border-slate-300 dark:border-gray-800 pb-2">Final Leaderboard</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 md:gap-3 w-full">
            {[...gameState.players].sort((a:any, b:any) => b.score - a.score).map((p: any, idx: number) => (
              <div key={p.id} className="flex items-center justify-between bg-slate-100 dark:bg-gray-800 p-2 md:p-3 rounded-lg border border-slate-300 dark:border-gray-700">
                <div className="flex items-center gap-2 md:gap-3">
                  <div className={`w-6 h-6 md:w-8 md:h-8 rounded-full flex items-center justify-center font-bold text-xs md:text-sm ${idx === 0 ? 'bg-yellow-500 text-black shadow-[0_0_10px_rgba(234,179,8,0.5)]' : idx === 1 ? 'bg-gray-300 text-black shadow-sm' : idx === 2 ? 'bg-orange-400 text-black shadow-sm' : 'bg-slate-200 dark:bg-gray-700 text-slate-900 dark:text-white'}`}>
                    {idx + 1}
                  </div>
                  <span 
                    onClick={(e) => { e.stopPropagation(); onPlayerClick?.(p.id, e); }}
                    className="text-sm md:text-base font-semibold truncate max-w-[100px] md:max-w-[150px] cursor-pointer hover:text-amber-500 transition-colors"
                  >
                    {p.username} {p.id === user.id && <span className="text-xs text-slate-500 dark:text-gray-400 ml-1">(You)</span>}
                  </span>
                </div>
                <div className="text-xl md:text-2xl font-black text-blue-400 shrink-0">{p.score} <span className="text-xs text-slate-400 dark:text-gray-500 font-normal">pts</span></div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-center gap-4 mt-2 shrink-0">
          <button 
            onClick={() => window.location.href = '/lobby'}
            className="px-6 py-3 rounded-xl font-bold text-sm md:text-base bg-slate-200 dark:bg-gray-700 hover:bg-slate-300 dark:hover:bg-gray-600 transition shadow-lg"
          >
            Back to Lobby
          </button>
          
          {isHost ? (
            <button 
              onClick={handlePlayAgain}
              className="px-6 py-3 rounded-xl font-bold text-sm md:text-base bg-green-600 hover:bg-green-500 transition shadow-lg"
            >
              Play Again (Reset)
            </button>
          ) : (
            <div className="px-6 py-3 rounded-xl font-bold text-sm md:text-base bg-slate-100 dark:bg-gray-800 text-slate-400 dark:text-gray-500 border border-slate-300 dark:border-gray-700 shadow-inner flex items-center">
              Waiting for Host...
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full glass-panel rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl flex flex-col overflow-hidden">
      
      {/* Pinned Header */}
      <div className="p-2 sm:p-3 md:p-4 border-b border-slate-300 dark:border-gray-700 shrink-0 z-20 bg-white/40 dark:bg-slate-900/40 backdrop-blur-md shadow-sm flex flex-col lg:flex-row justify-between items-center gap-2 md:gap-3">
        <div className="flex flex-row flex-wrap md:flex-row items-center justify-center md:justify-start gap-2 md:gap-4 w-full lg:w-auto z-10 text-center md:text-left">
          <h2 className="text-lg sm:text-xl md:text-3xl font-bold text-green-400 whitespace-nowrap">Round {gameState.currentRoundNumber}</h2>
          
          {['clue_writing', 'discussion', 'voting'].includes(gameState.phase) && (
            <div className="hidden md:block w-px h-6 md:h-8 bg-slate-300 dark:bg-slate-700"></div>
          )}
          
          {/* Phase-specific Header Info */}
          {gameState.phase === 'clue_writing' && (
            <div className="flex flex-col">
              <h3 className="text-base sm:text-lg md:text-xl font-bold text-amber-500 drop-shadow-sm leading-tight">Write Your Clue</h3>
              <p className="text-slate-500 dark:text-slate-400 text-[10px] sm:text-xs md:text-sm mt-0.5">One word or short phrase. Don't be too obvious!</p>
            </div>
          )}
          
          {gameState.phase === 'discussion' && (
            <div className="flex flex-col">
              <h3 className="text-base sm:text-lg md:text-xl font-bold text-blue-400 drop-shadow-sm leading-tight">Discussion Phase</h3>
              <p className="text-slate-500 dark:text-slate-400 text-[10px] sm:text-xs md:text-sm mt-0.5">Review the clues and find the Chameleon!</p>
            </div>
          )}
          
          {gameState.phase === 'voting' && (
            <div className="flex flex-col">
              <h3 className="text-base sm:text-lg md:text-xl font-bold text-red-500 drop-shadow-[0_0_15px_rgba(239,68,68,0.3)] leading-tight">Vote!</h3>
              <p className="text-slate-500 dark:text-slate-400 text-[10px] sm:text-xs md:text-sm mt-0.5">Who is the Chameleon? <span className="hidden sm:inline text-[10px] opacity-70 ml-1">Majority rules.</span></p>
            </div>
          )}
        </div>

        {/* Middle: Holographic Header Badges */}
        <div className="flex flex-row lg:flex-col items-center lg:items-start justify-center gap-1.5 md:gap-2 flex-1 w-full lg:w-auto my-1 lg:my-0 lg:ml-6 xl:ml-12">
          {myRoleData && (
            <>
              {/* Category Badge */}
              <div className="flex items-center h-6 sm:h-8 px-2.5 sm:px-4 rounded-full bg-slate-800/80 border border-slate-600/50 shadow-[0_0_15px_rgba(0,0,0,0.2)] backdrop-blur-md">
                <span className="text-slate-400 text-[9px] sm:text-[10px] font-bold uppercase tracking-widest mr-2 md:mr-3">Category</span>
                <div className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-[pulse_2s_infinite] shadow-[0_0_10px_rgba(59,130,246,0.8)] mr-1.5 md:mr-2"></div>
                <span className="text-blue-400 font-black uppercase tracking-widest text-[10px] sm:text-xs">{gameState.category}</span>
              </div>
              
              {/* Role / Secret Word Badge */}
              {myRoleData.isChameleon ? (
                <div className="flex items-center h-6 sm:h-8 px-2.5 sm:px-4 rounded-full bg-red-900/30 border border-red-500/30 shadow-[0_0_15px_rgba(239,68,68,0.2)] backdrop-blur-md">
                  <span className="text-red-400/80 text-[9px] sm:text-[10px] font-bold uppercase tracking-widest mr-2 md:mr-3">Role</span>
                  <div className="w-1.5 h-1.5 rounded-full bg-red-500 animate-[pulse_2s_infinite] shadow-[0_0_10px_rgba(239,68,68,0.8)] mr-1.5 md:mr-2"></div>
                  <span className="text-red-500 font-black tracking-widest uppercase text-[10px] sm:text-xs">Chameleon</span>
                </div>
              ) : (
                <div className="flex items-center h-6 sm:h-8 px-2.5 sm:px-4 rounded-full bg-emerald-900/30 border border-emerald-500/30 shadow-[0_0_15px_rgba(16,185,129,0.2)] backdrop-blur-md">
                  <span className="text-emerald-400/80 text-[9px] sm:text-[10px] font-bold uppercase tracking-widest mr-2 md:mr-3">Target</span>
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-[pulse_2s_infinite] shadow-[0_0_10px_rgba(16,185,129,0.8)] mr-1.5 md:mr-2"></div>
                  <span className="text-emerald-400 font-black tracking-wider uppercase text-[10px] sm:text-xs">{myRoleData.word || '???'}</span>
                </div>
              )}
            </>
          )}
        </div>

        {gameState.phase === 'reveal' && (
          <h3 className="absolute left-1/2 -translate-x-1/2 text-2xl md:text-3xl font-black text-slate-800 dark:text-white uppercase tracking-widest drop-shadow-md w-max z-0 hidden md:block pointer-events-none">
            Round Over
          </h3>
        )}

        <div className="flex items-center gap-3 z-10 w-full md:w-auto justify-end">
          {gameState.phase === 'reveal' && (
            <h3 className="text-lg font-black text-slate-800 dark:text-white uppercase tracking-widest md:hidden">
              Round Over
            </h3>
          )}
          <div className="text-sm md:text-xl font-mono bg-slate-50 dark:bg-gray-900 px-3 md:px-4 py-1.5 md:py-2 rounded text-blue-400">
            Phase: {gameState.phase.replace('_', ' ').toUpperCase()}
          </div>
          {timeLeft > 0 && (
            <div className={`flex flex-col items-center justify-center bg-slate-100 dark:bg-gray-800 rounded-xl px-3 md:px-4 py-1 md:py-1.5 border shadow-sm shrink-0 transition-colors duration-300 ${timeLeft <= 10 ? 'bg-red-50 dark:bg-red-900/20 border-red-300 dark:border-red-700 shadow-[0_0_15px_rgba(239,68,68,0.3)]' : 'border-slate-300 dark:border-gray-600'}`}>
              <span className={`text-xl md:text-2xl font-black font-mono tracking-widest leading-none ${timeLeft <= 10 ? 'text-red-600 dark:text-red-400 animate-pulse' : 'text-slate-700 dark:text-slate-200'}`}>
                {Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, '0')}
              </span>
              <span className={`text-[9px] md:text-[10px] font-bold uppercase tracking-widest leading-none mt-1 ${timeLeft <= 10 ? 'text-red-500 dark:text-red-400' : 'text-slate-400'}`}>Left</span>
            </div>
          )}
        </div>
      </div>

      {/* Scrolling Content Area */}
      <div className="flex-1 overflow-y-auto no-scrollbar p-3 md:p-5 flex flex-col relative pb-10">

      {gameState.phase === 'assigning_roles' && (
        <div className="text-center py-20 shrink-0">
          <h3 className="text-4xl font-bold mb-4">Shh...</h3>
          <p className="text-slate-500 dark:text-gray-400 text-xl">The secret word is being chosen...</p>
        </div>
      )}

      {gameState.phase === 'clue_writing' && (
        <div className="flex flex-col shrink-0 flex-1">
          <div className="flex flex-col lg:flex-row gap-6 max-w-7xl mx-auto w-full flex-1">
            
            {/* Left Sidebar: Agents Status (Desktop Only) */}
            <div className="hidden lg:flex flex-col w-[280px] shrink-0 bg-slate-900/80 backdrop-blur-md rounded-3xl border border-slate-700/50 shadow-[0_8px_30px_rgba(0,0,0,0.3)] overflow-hidden max-h-full">
              <div className="bg-slate-800/80 px-5 py-4 border-b border-slate-700/50 shrink-0">
                <h4 className="font-black text-xs uppercase tracking-widest text-slate-300 flex items-center gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-amber-500"></div>
                  Agents
                </h4>
              </div>
              <div className="p-4 overflow-y-auto flex flex-col gap-3 no-scrollbar">
                {gameState.players.map((p: any) => {
                  const hasSubmitted = submittedPlayers.has(p.id);
                  return (
                    <div key={p.id} className={`flex items-center gap-3 p-3 rounded-2xl transition-all border ${hasSubmitted ? 'bg-emerald-900/20 border-emerald-500/30' : 'bg-slate-800/50 border-slate-700/50 hover:bg-slate-800/80 shadow-sm'}`}>
                      <img 
                        src={getAvatarUrl(p.avatarUrl) || `https://api.dicebear.com/7.x/avataaars/svg?seed=${p.username}`} 
                        className={`w-10 h-10 rounded-full bg-slate-900 ring-2 ring-slate-800 transition-opacity ${hasSubmitted ? 'opacity-80 ring-emerald-500/50' : ''}`}
                        alt={p.username}
                      />
                      <div className="flex-1 min-w-0">
                        <p className={`font-bold text-sm truncate ${hasSubmitted ? 'text-emerald-400' : 'text-slate-200'}`}>
                          {p.username}
                        </p>
                        <p className="text-[10px] uppercase tracking-widest font-bold mt-1">
                          {hasSubmitted ? (
                            <span className="text-emerald-500 flex items-center gap-1">✓ Ready</span>
                          ) : (
                            <span className="text-slate-400 animate-pulse flex items-center gap-1">
                              <span className="w-1 h-1 rounded-full bg-slate-400"></span> Writing...
                            </span>
                          )}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Mobile Player Row (Hidden on Desktop) */}
            <div className="lg:hidden flex justify-center gap-1.5 sm:gap-2 flex-wrap mb-2">
              {gameState.players.map((p: any) => {
                const hasSubmitted = submittedPlayers.has(p.id);
                return (
                  <div key={p.id} className="relative flex flex-col items-center">
                    <div className={`relative rounded-full p-0.5 border-2 transition-colors ${hasSubmitted ? 'border-emerald-500' : 'border-slate-700'}`}>
                      <img 
                        src={getAvatarUrl(p.avatarUrl) || `https://api.dicebear.com/7.x/avataaars/svg?seed=${p.username}`} 
                        alt="avatar" 
                        onClick={(e) => { e.stopPropagation(); onPlayerClick?.(p.id, e); }}
                        className={`w-8 h-8 rounded-full bg-slate-900 transition cursor-pointer hover:opacity-80 ${hasSubmitted ? 'opacity-80' : ''}`}
                      />
                      {hasSubmitted && (
                        <div className="absolute inset-0 flex items-center justify-center animate-pop-in">
                          <svg width="20" height="20" viewBox="0 0 28 28" fill="none" className="drop-shadow-md">
                            <circle cx="14" cy="14" r="13" fill="#10b981" stroke="#064e3b" strokeWidth="1.5"/>
                            <polyline points="7,14 12,19 21,9" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Center Grid */}
            <div className="flex-1 flex flex-col py-2 shrink-0 min-w-0">
              {renderBoardGrid()}
            </div>
            
            {/* Clue Box and Live Feed on Right */}
            <div className="lg:w-[320px] shrink-0 flex flex-col gap-6">
              {/* Clue Box */}
              <div className="bg-slate-900/80 backdrop-blur-md rounded-3xl border border-slate-700/50 shadow-[0_8px_30px_rgba(0,0,0,0.3)] overflow-hidden shrink-0">
                <div className="bg-slate-800/80 px-5 py-4 border-b border-slate-700/50 shrink-0">
                  <h4 className="font-black text-xs uppercase tracking-widest text-slate-300 flex items-center gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-blue-500"></div>
                    Your Clue
                  </h4>
                </div>
                <div className="p-5">
                  {isSpectator ? (
                    <div className="text-purple-400 font-bold text-center py-4 bg-purple-900/20 rounded-2xl border border-purple-500/30 text-sm shadow-inner">
                      <span className="inline-flex items-center gap-1.5 text-purple-300 drop-shadow-sm">Spectating Mode</span><br/>
                      <span className="text-purple-500/70 text-xs font-normal mt-1.5 block">Waiting for players to submit clues...</span>
                    </div>
                  ) : hasSubmittedClue ? (
                     <div className="text-emerald-400 font-bold text-center py-4 bg-emerald-900/20 rounded-2xl border border-emerald-500/30 text-sm shadow-inner">
                      <span className="inline-flex items-center gap-1.5 text-emerald-300 drop-shadow-sm">Clue submitted! ✓</span><br/>
                      <span className="text-emerald-500/70 text-xs font-normal mt-1.5 block">Waiting for others...</span>
                    </div>
                  ) : (
                    <form onSubmit={submitClue} className="flex flex-col gap-4">
                      <input 
                        type="text" 
                        value={clueInput}
                        onChange={e => setClueInput(e.target.value)}
                        placeholder="One word or short phrase..."
                        className="p-3.5 rounded-2xl bg-slate-950/50 border border-slate-700 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 text-sm shadow-inner text-white placeholder-slate-500 transition-colors"
                        maxLength={50}
                        required
                      />
                      <button type="submit" className="bg-blue-600 hover:bg-blue-500 py-3 rounded-2xl font-bold text-sm text-white shadow-[0_0_15px_rgba(37,99,235,0.4)] transition-all w-full active:scale-95">Submit</button>
                    </form>
                  )}
                  {myRoleData?.isChameleon && chameleonPeek && (
                    <div className="mt-4 p-4 border border-red-500/30 bg-red-900/20 rounded-2xl shadow-inner">
                      <p className="text-[11px] leading-relaxed text-red-400 font-bold flex items-start gap-2">
                        <span className="text-sm">👁</span> 
                        <span>Intel: <span className="italic text-red-200">"{chameleonPeek.text}"</span></span>
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Live Feed - Takes remaining space */}
              <div className="bg-slate-900/80 backdrop-blur-md rounded-3xl border border-slate-700/50 shadow-[0_8px_30px_rgba(0,0,0,0.3)] overflow-hidden flex-1 flex flex-col min-h-[250px]">
                <div className="bg-slate-800/80 px-5 py-4 border-b border-slate-700/50 shrink-0">
                  <h4 className="font-black text-xs uppercase tracking-widest text-slate-300 flex items-center gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-purple-500 animate-pulse"></div>
                    Live Feed
                  </h4>
                </div>
                <div className="flex-1 overflow-y-auto p-4 space-y-3 no-scrollbar relative">
                  {!myRoleData?.isChameleon ? (
                    <>
                      {clueFeed.length === 0 && (
                        <div className="absolute inset-0 flex items-center justify-center text-xs text-slate-500 italic">
                          Awaiting clues...
                        </div>
                      )}
                      {clueFeed.map((c, i) => (
                        <div key={i} className="bg-slate-800/60 p-3.5 rounded-2xl border border-slate-700/50 flex flex-col slide-in-bottom shadow-sm">
                          <span className="font-bold text-blue-400 text-[10px] mb-1 uppercase tracking-widest">{c.username}</span> 
                          <span className="font-bold text-sm text-slate-200">"{c.text}"</span>
                        </div>
                      ))}
                    </>
                  ) : (
                    <div className="flex flex-col items-center justify-center h-full text-slate-500 italic gap-3 text-center px-4">
                      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-slate-600">
                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
                        <line x1="1" y1="1" x2="23" y2="23"></line>
                      </svg>
                      <span className="text-xs font-semibold leading-relaxed">Chameleons cannot see the live feed.</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {gameState.phase === 'discussion' && (
        <div className="flex flex-col shrink-0 flex-1">
          <div className="flex flex-col lg:flex-row gap-6 max-w-7xl mx-auto w-full flex-1">
            {/* Consistent Grid on Left */}
            <div className="flex-1 flex flex-col py-2 shrink-0 min-w-0">
              {renderBoardGrid()}
            </div>
            
            {/* Clues Panel on Right */}
            <div className="lg:w-[320px] shrink-0 flex flex-col bg-slate-900/80 backdrop-blur-md rounded-3xl border border-slate-700/50 shadow-[0_8px_30px_rgba(0,0,0,0.3)] overflow-hidden max-h-full">
              <div className="bg-slate-800/80 px-5 py-4 border-b border-slate-700/50 shrink-0">
                <h4 className="font-black text-xs uppercase tracking-widest text-slate-300 flex items-center gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-blue-500"></div>
                  Agent Intel
                </h4>
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-3 no-scrollbar">
                {gameState.clues?.map((c: any) => {
                  const p = gameState.players.find((player: any) => player.id === c.userId);
                  return (
                    <div key={c.userId} className="bg-slate-800/60 p-4 rounded-2xl border border-slate-700/50 shadow-sm hover:bg-slate-800/80 transition-colors flex flex-col items-start">
                      <div 
                        onClick={(e) => { e.stopPropagation(); p && onPlayerClick?.(p.id, e); }}
                        className="font-bold text-blue-400 mb-2 text-[10px] uppercase tracking-wider cursor-pointer hover:text-amber-400 transition-colors flex items-center gap-2"
                      >
                        <img 
                          src={getAvatarUrl(p?.avatarUrl) || `https://api.dicebear.com/7.x/avataaars/svg?seed=${p?.username}`} 
                          className="w-6 h-6 rounded-full bg-slate-900 ring-1 ring-slate-700" alt="avatar"
                        />
                        {p?.username}
                      </div>
                      <div className="text-sm font-black text-slate-200 px-1">"{c.text}"</div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {gameState.phase === 'voting' && (
        <div className="flex flex-col shrink-0 flex-1">
          <div className="flex flex-col lg:flex-row gap-6 max-w-7xl mx-auto w-full flex-1">
            {/* Consistent Grid on Left */}
            <div className="flex-1 flex flex-col py-2 shrink-0 min-w-0">
              {renderBoardGrid()}
            </div>
            
            {/* Voting Panel on Right */}
            <div className="lg:w-[360px] shrink-0 flex flex-col bg-slate-900/80 backdrop-blur-md rounded-3xl border border-slate-700/50 shadow-[0_8px_30px_rgba(0,0,0,0.3)] overflow-hidden max-h-full">
              <div className="bg-slate-800/80 px-5 py-4 border-b border-slate-700/50 shrink-0">
                <h4 className="font-black text-xs uppercase tracking-widest text-slate-300 flex items-center justify-center gap-2">
                  <div className={`w-1.5 h-1.5 rounded-full ${isSpectator ? 'bg-purple-500' : 'bg-red-500 animate-pulse'}`}></div>
                  {isSpectator ? 'Spectating Voting Phase' : 'Cast Your Vote'}
                </h4>
              </div>
              <div className="flex-1 overflow-y-auto p-4 grid grid-cols-2 gap-3 no-scrollbar content-start">
                {gameState.players.map((p: any) => {
                  const hasVoted = submittedPlayers.has(p.id);
                  const isMyVote = myVote === p.id;
                  const clue = gameState.clues?.find((c: any) => c.userId === p.id);
                  const voteCount = gameState.votes?.filter((v: any) => v.votedForId === p.id).length || 0;
                  const voters = gameState.votes?.filter((v: any) => v.votedForId === p.id).map((v: any) => {
                    return gameState.players.find((player: any) => player.id === v.voterId)?.username;
                  }) || [];
                  
                  return (
                    <button 
                      key={p.id}
                      onClick={() => !isSpectator && submitVote(p.id)}
                      disabled={isSpectator}
                      className={`p-3 rounded-2xl border transition-all flex flex-col items-center gap-2 relative ${
                        isMyVote ? 'bg-red-900/40 border-red-500 shadow-[0_0_20px_rgba(220,38,38,0.3)] text-white' : 
                        isSpectator ? 'bg-slate-800/40 border-slate-700/30 cursor-not-allowed opacity-80' :
                        'bg-slate-800/60 hover:bg-slate-800/80 border-slate-700/50 hover:border-slate-600 shadow-sm active:scale-95'
                      }`}
                    >
                      <div className="relative">
                        <img 
                          src={getAvatarUrl(p.avatarUrl) || `https://api.dicebear.com/7.x/avataaars/svg?seed=${p.username}`} 
                          alt="avatar" 
                          onClick={(e) => { e.stopPropagation(); onPlayerClick?.(p.id, e); }}
                          className={`w-12 h-12 rounded-full bg-slate-900 ring-2 ring-slate-800 cursor-pointer hover:opacity-80 transition-opacity ${hasVoted ? 'ring-emerald-500/50' : ''} ${p.isOnline === false ? 'opacity-30 grayscale' : ''}`}
                        />
                        {hasVoted && (
                          <div className="absolute -bottom-1 -right-1 bg-slate-800 rounded-full w-5 h-5 flex items-center justify-center border-2 border-emerald-500 shadow-md animate-pop-in">
                            <svg width="12" height="12" viewBox="0 0 28 28" fill="none">
                              <circle cx="14" cy="14" r="13" fill="#10b981"/>
                              <polyline points="7,14 12,19 21,9" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
                            </svg>
                          </div>
                        )}
                        {voteCount > 0 && (
                          <div className="absolute -top-1 -right-1 bg-red-500 text-white font-bold text-xs rounded-full w-5 h-5 flex items-center justify-center shadow-[0_0_10px_rgba(239,68,68,0.5)] animate-pop-in border border-slate-900">
                            {voteCount}
                          </div>
                        )}
                      </div>
                      <div className="flex flex-col items-center mt-1 w-full px-1">
                        <span className={`font-bold text-xs leading-tight truncate w-full text-center ${p.isOnline === false ? 'text-red-400 line-through' : 'text-slate-200'}`}>{p.username}</span>
                        {clue && <span className="text-[10px] text-slate-400 italic font-medium truncate w-full text-center mt-1">"{clue.text}"</span>}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {gameState.phase === 'chameleon_guess' && (
        <div className="text-center py-6 md:py-12 flex flex-col gap-6 shrink-0">
          <h3 className="text-3xl md:text-4xl font-bold text-red-500">
            {gameState.players.find((p: any) => p.id === gameState.eliminatedId)?.username || 'Someone'} was the Chameleon!
          </h3>
          <p className="text-slate-700 dark:text-gray-300 text-base md:text-lg">They were caught by vote. But wait... they have one chance to guess the secret word and steal the points.</p>
          
          <div className="bg-slate-50 dark:bg-gray-900 p-6 md:p-8 rounded-xl border border-slate-300 dark:border-gray-700 inline-block mx-auto w-full md:min-w-[300px]">
            {myRoleData?.isChameleon ? (
              <form onSubmit={submitGuess} className="flex flex-col gap-4">
                <label className="font-bold text-xl text-slate-900 dark:text-white">What is the secret word?</label>
                <div className="text-sm text-slate-500 dark:text-gray-400 mb-2">Category: <span className="text-blue-400 font-bold">{gameState.category}</span></div>
                <input 
                  type="text" 
                  value={guessInput}
                  onChange={e => setGuessInput(e.target.value)}
                  placeholder="Type your guess..."
                  className="p-4 rounded-lg bg-slate-100 dark:bg-gray-800 border border-slate-300 dark:border-gray-500 focus:outline-none focus:border-red-500 text-lg shadow-inner text-center"
                  maxLength={50}
                  required
                />
                <button type="submit" className="bg-red-600 hover:bg-red-500 py-3 rounded-lg font-bold text-lg shadow-md transition mt-2">
                  Submit Guess
                </button>
              </form>
            ) : (
              <div className="animate-pulse">
                <div className="flex justify-center mb-4">
                  <svg width="80" height="80" viewBox="0 0 100 80" fill="none" xmlns="http://www.w3.org/2000/svg" className="drop-shadow-[0_0_10px_rgba(74,222,128,0.8)] animate-[pulse_2s_infinite]">
                    <ellipse cx="48" cy="46" rx="26" ry="18" fill="url(#grad)" />
                    <ellipse cx="20" cy="38" rx="14" ry="12" fill="url(#grad)" />
                    <path d="M 14,28 C 16,18 22,16 24,26" fill="#15803d" />
                    <circle cx="14" cy="36" r="6" fill="#bbf7d0" />
                    <circle cx="14" cy="36" r="3.5" fill="#166534" />
                    <circle cx="13" cy="35" r="1.2" fill="white" className="animate-[ping_2s_infinite]"/>
                    <path d="M 8,42 Q 4,48 2,46 Q 0,44 2,43" stroke="#f87171" strokeWidth="2" fill="none" strokeLinecap="round"/>
                    <path d="M 36,62 L 32,76 M 52,64 L 50,78 M 62,58 L 66,72 M 44,63 L 42,77" stroke="url(#grad)" strokeWidth="4" strokeLinecap="round"/>
                    <path d="M 72,48 C 84,46 90,52 88,60 C 86,68 80,70 78,66" stroke="url(#grad)" strokeWidth="5" fill="none" strokeLinecap="round"/>
                    <ellipse cx="50" cy="38" rx="6" ry="4" fill="#16a34a" opacity="0.5"/>
                    <ellipse cx="62" cy="42" rx="5" ry="3.5" fill="#16a34a" opacity="0.5"/>
                    <defs>
                      <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#22c55e">
                          <animate attributeName="stop-color" values="#22c55e;#3b82f6;#a855f7;#ef4444;#eab308;#22c55e" dur="4s" repeatCount="indefinite" />
                        </stop>
                        <stop offset="100%" stopColor="#16a34a">
                          <animate attributeName="stop-color" values="#16a34a;#1d4ed8;#7e22ce;#b91c1c;#ca8a04;#16a34a" dur="4s" repeatCount="indefinite" />
                        </stop>
                      </linearGradient>
                    </defs>
                  </svg>
                </div>
                <div className="font-bold text-xl text-yellow-500">The Chameleon is guessing...</div>
                <div className="text-slate-400 dark:text-gray-500 mt-2 text-sm">Hold your breath!</div>
              </div>
            )}
          </div>
        </div>
      )}

      {gameState.phase === 'reveal' && (
        <div className="flex flex-col w-full max-w-5xl mx-auto h-full overflow-hidden p-2 md:p-4 items-center md:pt-4">
          
          <div className="w-full flex flex-col gap-4 max-w-4xl bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border border-slate-200 dark:border-slate-700/50 rounded-3xl p-5 md:p-8 shadow-2xl flex-1 md:flex-initial overflow-y-auto no-scrollbar">
            {/* Outcome Section */}
            <div className={`flex flex-col items-center text-center pb-5 border-b border-slate-200 dark:border-slate-700/50 ${gameState.isChameleonEliminated ? '' : 'animate-shake'}`}>
              {gameState.isChameleonEliminated ? (
                <div className="flex flex-col gap-1.5 items-center">
                  <div className="text-green-600 dark:text-green-400 text-2xl md:text-3xl font-black uppercase tracking-wide animate-pop-in drop-shadow-[0_0_15px_rgba(34,197,94,0.2)]">
                    The Agents caught the Chameleon! 
                  </div>
                  {gameState.chameleonId && (
                    <div className="text-lg md:text-xl font-bold text-slate-700 dark:text-white">
                      It was <span className="text-green-500 drop-shadow-sm">{gameState.players.find((p: any) => p.id === gameState.chameleonId)?.username}</span>!
                    </div>
                  )}
                  {gameState.chameleonGuessedCorrectly === true && (
                    <div className="text-red-500 dark:text-red-400 text-sm md:text-base font-bold mt-2">
                      ...but they correctly guessed the secret word: <span className="bg-gradient-to-r from-purple-500 to-pink-500 text-white font-black px-2.5 py-0.5 rounded-md shadow-[0_0_10px_rgba(168,85,247,0.4)] mx-1 text-base">{gameState.secretWord}</span>
                    </div>
                  )}
                  {gameState.chameleonGuessedCorrectly === false && (
                    <div className="text-blue-500 dark:text-blue-400 text-sm md:text-base font-bold mt-2">
                      ...and they failed to guess the secret word: <span className="bg-gradient-to-r from-purple-500 to-pink-500 text-white font-black px-2.5 py-0.5 rounded-md shadow-[0_0_10px_rgba(168,85,247,0.4)] mx-1 text-base">{gameState.secretWord}</span>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex flex-col gap-1.5 items-center">
                  <div className="text-red-600 dark:text-red-500 text-2xl md:text-3xl font-black uppercase tracking-wide drop-shadow-[0_0_15px_rgba(239,68,68,0.2)]">The Chameleon Escaped!</div>
                  {gameState.chameleonId && (
                    <div className="text-lg md:text-xl font-bold text-slate-700 dark:text-white">
                      The Chameleon was <span className="text-green-500 drop-shadow-sm">{gameState.players.find((p: any) => p.id === gameState.chameleonId)?.username}</span>!
                    </div>
                  )}
                  <div className="text-slate-500 dark:text-slate-400 text-sm md:text-base font-semibold mt-2">
                    {gameState.eliminatedId 
                      ? "The vote eliminated an innocent agent. " 
                      : "The vote was a tie or skipped. "}
                    Secret word: <span className="bg-gradient-to-r from-purple-500 to-pink-500 text-white font-black px-2.5 py-0.5 rounded-md shadow-[0_0_10px_rgba(168,85,247,0.4)] mx-1 text-base">{gameState.secretWord}</span>
                  </div>
                </div>
              )}
            </div>
            
            {/* Split Section for Votes and Scores */}
            <div className="w-full flex flex-col md:flex-row gap-6 md:gap-8 pt-2">
              {/* Votes */}
              {gameState.votes && gameState.votes.length > 0 && (
                <div className="flex flex-col items-center flex-1 min-w-0">
                  <h4 className="text-xs md:text-sm font-black uppercase tracking-widest mb-3 text-slate-500 dark:text-slate-400">Vote Breakdown</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full">
                    {gameState.votes.map((v: any, idx: number) => {
                      const voter = gameState.players.find((p: any) => p.id === v.voterId);
                      const votedFor = gameState.players.find((p: any) => p.id === v.votedForId);
                      return (
                        <div key={idx} className="flex items-center justify-center w-full h-full text-xs sm:text-sm bg-slate-100 dark:bg-slate-900/60 py-2 px-2 sm:px-3 rounded-xl border border-slate-200 dark:border-slate-700/50 shadow-sm min-w-0 overflow-hidden">
                          <span onClick={(e) => { e.stopPropagation(); voter && onPlayerClick?.(voter.id, e); }} className="font-bold text-slate-700 dark:text-slate-200 cursor-pointer hover:text-amber-500 transition-colors truncate max-w-[40%]" title={voter?.username || 'Someone'}>{voter?.username || 'Someone'}</span>
                          <span className="text-slate-400 dark:text-slate-500 px-1 sm:px-2 italic text-[9px] sm:text-xs shrink-0">voted for</span>
                          <span onClick={(e) => { e.stopPropagation(); votedFor && onPlayerClick?.(votedFor.id, e); }} className="font-bold text-red-500 dark:text-red-400 cursor-pointer hover:text-amber-500 transition-colors truncate max-w-[40%]" title={votedFor?.username || 'Someone'}>{votedFor?.username || 'Someone'}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
    
              {/* Scores */}
              <div className="flex flex-col items-center flex-1 min-w-0">
                <h4 className="text-xs md:text-sm font-black uppercase tracking-widest mb-3 text-slate-500 dark:text-slate-400">Scores</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full">
                  {[...gameState.players].sort((a:any, b:any) => b.score - a.score).map((p: any) => (
                    <div key={p.id} className="flex items-center justify-between w-full h-full text-sm bg-slate-100 dark:bg-slate-900/60 py-2 px-3 rounded-xl border border-slate-200 dark:border-slate-700/50 shadow-sm min-w-0">
                      <span onClick={(e) => { e.stopPropagation(); onPlayerClick?.(p.id, e); }} className="font-bold text-slate-700 dark:text-slate-200 flex items-center gap-2 cursor-pointer hover:text-amber-500 transition-colors min-w-0 truncate" title={p.username}>
                        {p.id === gameState.chameleonId && !gameState.isChameleonEliminated && (
                          <span title="Chameleon" className="shrink-0 bg-green-500/20 p-0.5 rounded">
                            <svg width="12" height="12" viewBox="0 0 100 80" fill="none" xmlns="http://www.w3.org/2000/svg">
                              <ellipse cx="48" cy="46" rx="26" ry="18" fill="#22c55e"/>
                              <ellipse cx="20" cy="38" rx="14" ry="12" fill="#16a34a"/>
                              <path d="M 14,28 C 16,18 22,16 24,26" fill="#15803d" />
                              <circle cx="14" cy="36" r="6" fill="#bbf7d0" />
                              <circle cx="14" cy="36" r="3.5" fill="#166534" />
                              <circle cx="13" cy="35" r="1.2" fill="white" />
                              <path d="M 8,42 Q 4,48 2,46 Q 0,44 2,43" stroke="#f87171" strokeWidth="2" fill="none" strokeLinecap="round"/>
                              <path d="M 36,62 L 32,76 M 52,64 L 50,78 M 62,58 L 66,72 M 44,63 L 42,77" stroke="#16a34a" strokeWidth="4" strokeLinecap="round"/>
                              <path d="M 72,48 C 84,46 90,52 88,60 C 86,68 80,70 78,66" stroke="#22c55e" strokeWidth="5" fill="none" strokeLinecap="round"/>
                              <ellipse cx="50" cy="38" rx="6" ry="4" fill="#16a34a" opacity="0.5"/>
                              <ellipse cx="62" cy="42" rx="5" ry="3.5" fill="#16a34a" opacity="0.5"/>
                            </svg>
                          </span>
                        )}
                        {p.username}
                      </span>
                      <div className="flex items-center gap-2 pl-3">
                        {showDeltas && scoreDeltas[p.id] > 0 && (
                          <span className="text-xs font-black text-green-500 animate-bounce drop-shadow-sm">
                            +{scoreDeltas[p.id]}
                          </span>
                        )}
                        <span className="text-base font-black text-yellow-500 tabular-nums transition-all duration-500">
                          {showDeltas ? (animatedScores[p.id] ?? p.score) : p.score}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
          
          <div className="shrink-0 flex justify-center pt-3 pb-2 mt-auto">
            {canControlGame ? (
              <button
                onClick={() => {
                  socket?.emit('room:nextRound', { code: room.code }, (res: any) => {
                    if (!res?.success && res?.message) showToast(res.message);
                  });
                }}
                className="w-full sm:w-auto px-10 py-3.5 bg-blue-500 hover:bg-blue-600 active:bg-blue-700 text-white font-black uppercase tracking-widest rounded-2xl shadow-[0_8px_30px_-5px_rgba(59,130,246,0.5)] transition-all hover:scale-105 active:scale-95 text-sm md:text-base"
              >
                {gameState.currentRoundNumber >= room.settings.roundCount ? 'Finish Game' : 'Next Round'}
              </button>
            ) : (
              <div className="px-6 py-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-gray-700">
                <p className="text-slate-500 dark:text-gray-400 text-sm font-bold animate-pulse uppercase tracking-wider">Waiting for host...</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Offline Player Overlay */}
      {isPaused && (
        <div className="absolute inset-0 z-50 bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 p-6 md:p-8 rounded-2xl shadow-2xl max-w-md w-full text-center border border-slate-200 dark:border-slate-700 animate-pop-in">
            <div className="w-16 h-16 bg-red-100 dark:bg-red-900/30 text-red-500 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg width="32" height="32" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M18.364 5.636a9 9 0 010 12.728m0 0l-2.829-2.829m2.829 2.829L21 21M15.536 8.464a5 5 0 010 7.072m0 0l-2.829-2.829m-4.243 2.829a4.978 4.978 0 01-1.414-2.83m-1.414 5.658a9 9 0 01-2.167-9.238m7.824 2.163a1.5 1.5 0 112.121 2.121" />
              </svg>
            </div>
            <h3 className="text-xl md:text-2xl font-black text-slate-800 dark:text-white mb-2">Player Disconnected</h3>
            <p className="text-slate-600 dark:text-gray-400 mb-6 text-sm md:text-base">
              <span className="font-bold text-red-500">{pendingOffline.map((p:any) => p.username).join(', ')}</span> left the game. Let's wait for them to return, or play without them.
            </p>
            {canControlGame ? (
              <div className="flex flex-col gap-3">
                <button
                  onClick={() => socket?.emit('game:playWithoutOffline', { code })}
                  className="w-full py-3 bg-red-600 hover:bg-red-500 text-white font-bold rounded-xl shadow-lg transition active:scale-95"
                >
                  Play Without Them
                </button>
                <p className="text-xs text-slate-500">Wait as long as you'd like. The game will automatically resume if they rejoin.</p>
              </div>
            ) : (
              <div className="py-3 px-4 bg-slate-100 dark:bg-slate-700 rounded-xl">
                <p className="text-sm font-bold text-slate-500 dark:text-gray-400 animate-pulse">Waiting for host to decide...</p>
              </div>
            )}
          </div>
        </div>
      )}
      </div>
    </div>
  );
}
