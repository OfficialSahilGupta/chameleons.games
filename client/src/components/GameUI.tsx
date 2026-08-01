import { useState, useEffect, useRef } from 'react';
import { Socket } from 'socket.io-client';
import confetti from 'canvas-confetti';
import { playTick, playDing, playSting, playWin } from '../utils/soundFx';
import { getAvatarUrl } from '../utils/avatar';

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
      <div className="relative z-10 w-full max-w-xl mx-auto">
        <div className="grid grid-cols-3 gap-1.5 sm:gap-2 md:gap-3 p-2 sm:p-3 bg-white/50 dark:bg-slate-900/40 rounded-xl md:rounded-2xl border border-slate-200 dark:border-slate-700/50 shadow-inner">
          {myRoleData.boardWords.map((bw, idx) => {
            const isSecret = !myRoleData.isChameleon && bw === myRoleData.word;
            return (
              <div 
                key={idx} 
                className={`flex items-center justify-center min-h-[40px] sm:min-h-[55px] md:min-h-[65px] p-1.5 sm:p-2 rounded-lg sm:rounded-xl border-2 text-[9px] sm:text-xs md:text-sm font-black text-center uppercase tracking-wide transition-all duration-300 shadow-sm hover:shadow-md hover:-translate-y-0.5 ${
                  isSecret 
                    ? 'bg-gradient-to-br from-green-500 to-emerald-600 border-green-400 text-white shadow-[0_4px_10px_rgba(16,185,129,0.3)] ring-2 ring-green-400/50 ring-offset-2 ring-offset-slate-50 dark:ring-offset-slate-900' 
                    : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-blue-400 dark:hover:border-blue-500'
                }`}
              >
                {bw}
              </div>
            );
          })}
        </div>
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
    <div className="w-full h-full glass-panel rounded-2xl p-3 md:p-5 border border-slate-200 dark:border-slate-700 shadow-2xl overflow-y-auto no-scrollbar flex flex-col">
      <div className="flex flex-row flex-wrap justify-between items-center mb-3 pb-3 border-b border-slate-300 dark:border-gray-700 gap-2 shrink-0 relative">
        <h2 className="text-2xl font-bold text-green-400 z-10">Round {gameState.currentRoundNumber}</h2>
        
        {gameState.phase === 'reveal' && (
          <h3 className="absolute left-1/2 -translate-x-1/2 text-2xl md:text-3xl font-black text-slate-800 dark:text-white uppercase tracking-widest drop-shadow-md w-max z-0 hidden md:block">
            Round Over
          </h3>
        )}

        <div className="flex items-center gap-3 z-10">
          {gameState.phase === 'reveal' && (
            <h3 className="text-lg font-black text-slate-800 dark:text-white uppercase tracking-widest md:hidden">
              Round Over
            </h3>
          )}
          <div className="text-sm md:text-xl font-mono bg-slate-50 dark:bg-gray-900 px-3 md:px-4 py-1.5 md:py-2 rounded text-blue-400">
            Phase: {gameState.phase.replace('_', ' ').toUpperCase()}
          </div>
          {timeLeft > 0 && (
            <div className={`text-xl md:text-2xl font-bold ${timeLeft <= 10 ? 'text-red-500 animate-pulse' : 'text-slate-900 dark:text-white'}`}>
              00:{timeLeft.toString().padStart(2, '0')}
            </div>
          )}
        </div>
      </div>

      {gameState.phase === 'assigning_roles' && (
        <div className="text-center py-20 shrink-0">
          <h3 className="text-4xl font-bold mb-4">Shh...</h3>
          <p className="text-slate-500 dark:text-gray-400 text-xl">The secret word is being chosen...</p>
        </div>
      )}

      {gameState.phase === 'clue_writing' && (
        <div className="flex flex-col flex-1 gap-2 sm:gap-3 md:gap-4 min-h-0">
          {/* Top: Avatars & Countdown */}
          <div className="flex flex-col gap-2 shrink-0">
            <div className="flex justify-center gap-1.5 sm:gap-2 md:gap-3 flex-wrap">
              {gameState.players.map((p: any) => {
                const hasSubmitted = submittedPlayers.has(p.id);
                return (
                  <div key={p.id} className="relative flex flex-col items-center">
                    <div className={`relative rounded-full p-0.5 border-2 transition-colors ${hasSubmitted ? 'border-green-500' : 'border-slate-300 dark:border-gray-600'}`}>
                      <img 
                        src={getAvatarUrl(p.avatarUrl) || `https://api.dicebear.com/7.x/avataaars/svg?seed=${p.username}`} 
                        alt="avatar" 
                        onClick={(e) => { e.stopPropagation(); onPlayerClick?.(p.id, e); }}
                        className={`w-8 h-8 md:w-10 md:h-10 rounded-full bg-slate-100 dark:bg-gray-800 transition cursor-pointer hover:opacity-80 ${hasSubmitted ? 'opacity-50' : ''}`}
                      />
                      {hasSubmitted && (
                        <div className="absolute inset-0 flex items-center justify-center animate-pop-in">
                          <svg width="20" height="20" viewBox="0 0 28 28" fill="none" className="drop-shadow-md">
                            <circle cx="14" cy="14" r="13" fill="#16a34a" stroke="#bbf7d0" strokeWidth="1.5"/>
                            <polyline points="7,14 12,19 21,9" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                        </div>
                      )}
                      {p.isOnline === false && (
                        <div className="absolute -top-1 -right-1 bg-red-600 rounded text-[9px] px-1 font-bold animate-pulse">
                          Off
                        </div>
                      )}
                    </div>
                    <span className={`text-[10px] font-semibold mt-0.5 hidden sm:block ${p.isOnline === false ? 'text-red-400' : 'text-slate-500 dark:text-gray-400'}`}>{p.username}</span>
                  </div>
                );
              })}
            </div>
            
            <div className="w-full max-w-md mx-auto bg-slate-200 dark:bg-gray-700 h-1.5 md:h-2 rounded-full overflow-hidden shadow-inner">
              <div 
                className={`h-full transition-all duration-1000 ease-linear ${timeLeft <= 10 ? 'bg-red-500' : 'bg-blue-500'}`}
                style={{ width: `${Math.max(0, (timeLeft / gameState.settings.timerSeconds) * 100)}%` }}
              ></div>
            </div>
          </div>

          {/* Mobile: Clue Box pinned first, then board, then feed */}
          {/* Desktop: Board (2/3) | Feed + Clue (1/3) */}
          <div className="flex-1 flex flex-col lg:grid lg:grid-cols-3 gap-2 sm:gap-3 md:gap-4 min-h-0">

            {/* === CLUE BOX — top on mobile, hidden on lg (shown in right column) === */}
            <div className="lg:hidden bg-slate-200 dark:bg-gray-700 p-3 rounded-xl shadow-lg border border-slate-300 dark:border-gray-600 shrink-0">
              <h4 className="font-bold mb-2 text-sm">Your Clue</h4>
              {hasSubmittedClue ? (
                <div className="text-green-400 font-bold text-center py-3 bg-slate-100 dark:bg-gray-800 rounded border border-green-500/30 animate-pop-in text-sm">
                  <span className="inline-flex items-center gap-1.5">Clue submitted! ✓</span><br/>
                  <span className="text-slate-500 dark:text-gray-400 text-xs font-normal">Waiting for others...</span>
                </div>
              ) : (
                <form onSubmit={submitClue} className="flex gap-2">
                  <input 
                    type="text" 
                    value={clueInput}
                    onChange={e => setClueInput(e.target.value)}
                    placeholder="Your one-word clue..."
                    className="flex-1 p-2.5 rounded-lg bg-slate-100 dark:bg-gray-800 border border-slate-300 dark:border-gray-500 focus:outline-none focus:border-blue-500 text-sm shadow-inner"
                    maxLength={50}
                    required
                  />
                  <button type="submit" className="bg-blue-600 hover:bg-blue-500 px-4 py-2 rounded-lg font-bold text-sm shadow-md transition shrink-0">Send</button>
                </form>
              )}
              {myRoleData?.isChameleon && chameleonPeek && (
                <div className="mt-2 p-2 border border-dashed border-red-500/50 bg-red-900/20 rounded-lg">
                  <p className="text-[11px] leading-tight text-red-400 font-bold">👁 Intel: <span className="italic text-slate-900 dark:text-white">"{chameleonPeek.text}"</span></p>
                </div>
              )}
            </div>

            {/* Board Section — full width on mobile, 2/3 on desktop */}
            <div className="lg:col-span-2 text-center bg-slate-50 dark:bg-gray-900 p-3 md:p-5 rounded-xl border border-slate-300 dark:border-gray-700 shadow-xl flex flex-col justify-center animate-flip-in relative overflow-hidden shrink-0 lg:shrink">
              <div className="flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-4 mb-2 sm:mb-4">
                <div className="inline-flex items-center justify-center gap-1.5 px-3 py-1 rounded-full bg-slate-200 dark:bg-slate-800 border border-slate-300 dark:border-slate-600 shadow-sm">
                  <span className="text-slate-500 dark:text-slate-400 text-[9px] sm:text-[10px] font-black uppercase tracking-widest">Category</span>
                  <div className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse"></div>
                  <span className="text-blue-600 dark:text-blue-400 font-black uppercase tracking-widest text-[10px] sm:text-xs">{gameState.category}</span>
                </div>
                
                {myRoleData?.isChameleon ? (
                  <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/20 px-4 py-1.5 rounded-full relative overflow-hidden">
                    <p className="text-red-500 font-black text-[9px] sm:text-[10px] uppercase tracking-widest">Role</p>
                    <div className="w-1 h-3 bg-red-500/50 rounded-full"></div>
                    <h3 className="text-xs sm:text-sm font-black text-red-500 tracking-widest drop-shadow-sm uppercase">Chameleon</h3>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 bg-green-500/10 border border-green-500/20 px-4 py-1.5 rounded-full relative overflow-hidden">
                    <p className="text-emerald-600 dark:text-emerald-400 font-black text-[9px] sm:text-[10px] uppercase tracking-widest">Secret Word</p>
                    <div className="w-1 h-3 bg-green-500/50 rounded-full"></div>
                    <h3 className="text-xs sm:text-sm font-black text-green-600 dark:text-green-400 tracking-wider drop-shadow-sm uppercase">{myRoleData?.word}</h3>
                  </div>
                )}
              </div>
              
              {/* Board Grid */}
              {renderBoardGrid()}
            </div>

            {/* Right column: Live Feed (top) + Clue Input (bottom) — desktop only layout */}
            <div className="lg:col-span-1 flex flex-col gap-2 sm:gap-3 md:gap-4 min-h-0">
              {/* Live Feed */}
              <div className="bg-slate-50 dark:bg-gray-900 p-2 sm:p-3 md:p-4 rounded-xl border border-slate-300 dark:border-gray-700 shadow-inner flex flex-col flex-1 min-h-[120px] lg:min-h-0">
                <h4 className="font-bold mb-2 text-slate-500 dark:text-gray-400 shrink-0 text-sm">Live Feed</h4>
                {!myRoleData?.isChameleon ? (
                  <div className="space-y-2 flex-1 overflow-y-auto pr-1">
                    {clueFeed.length === 0 && <div className="text-xs text-slate-400 dark:text-gray-500 italic">No clues yet...</div>}
                    {clueFeed.map((c, i) => (
                      <div key={i} className="bg-slate-100 dark:bg-gray-800 p-2 rounded-lg border border-slate-300 dark:border-gray-700 flex flex-col slide-in-bottom">
                        <span className="font-bold text-blue-400 text-[10px] mb-0.5 uppercase">{c.username}</span> 
                        <span className="italic text-xs md:text-sm">"{c.text}"</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center h-full text-gray-600 italic gap-1 bg-slate-100 dark:bg-gray-800/50 rounded-lg p-2">
                    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-slate-400 dark:text-gray-500 mb-1">
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
                      <line x1="1" y1="1" x2="23" y2="23"></line>
                    </svg>
                    <span className="text-xs text-center">Chameleons cannot see the live feed.</span>
                  </div>
                )}
              </div>

              {/* Clue Box — desktop only (mobile version is pinned above) */}
              <div className="hidden lg:block bg-slate-200 dark:bg-gray-700 p-2.5 sm:p-3 md:p-4 rounded-xl shadow-lg border border-slate-300 dark:border-gray-600 shrink-0">
                <h4 className="font-bold mb-2 text-sm md:text-base">Clue Box</h4>
                {hasSubmittedClue ? (
                   <div className="text-green-400 font-bold text-center py-4 bg-slate-100 dark:bg-gray-800 rounded border border-green-500/30 animate-pop-in text-sm">
                    <span className="inline-flex items-center gap-1.5">Clue submitted!
                      <svg width="14" height="14" viewBox="0 0 28 28" fill="none" className="inline ml-1 drop-shadow-sm">
                        <circle cx="14" cy="14" r="13" fill="#16a34a" stroke="#bbf7d0" strokeWidth="1.5"/>
                        <polyline points="7,14 12,19 21,9" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    </span><br/>
                    <span className="text-slate-500 dark:text-gray-400 text-xs font-normal">Waiting for others...</span>
                  </div>
                ) : (
                  <form onSubmit={submitClue} className="flex flex-col gap-2.5">
                    <input 
                      type="text" 
                      value={clueInput}
                      onChange={e => setClueInput(e.target.value)}
                      placeholder="One word or short phrase..."
                      className="p-2 md:p-3 rounded-lg bg-slate-100 dark:bg-gray-800 border border-slate-300 dark:border-gray-500 focus:outline-none focus:border-blue-500 text-sm shadow-inner"
                      maxLength={50}
                      required
                    />
                    <button type="submit" className="bg-blue-600 hover:bg-blue-500 py-2 md:py-2.5 rounded-lg font-bold text-sm shadow-md transition">Submit Clue</button>
                  </form>
                )}

                {myRoleData?.isChameleon && (
                  <div className="mt-3 p-2 border-2 border-dashed border-red-500/50 bg-red-900/20 rounded-lg">
                    <h4 className="text-red-400 font-bold mb-1 flex items-center gap-1 text-xs">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-red-400 drop-shadow-[0_0_5px_rgba(248,113,113,0.5)]">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                        <circle cx="12" cy="12" r="3"></circle>
                      </svg> Intel
                    </h4>
                    {chameleonPeek ? (
                      <p className="text-[11px] leading-tight">Someone said: <span className="italic font-bold text-slate-900 dark:text-white text-xs">"{chameleonPeek.text}"</span></p>
                    ) : (
                      <p className="text-[11px] text-slate-400 dark:text-gray-500 italic animate-pulse leading-tight">Waiting for an agent...</p>
                    )}
                  </div>
                )}
              </div>
            </div>

          </div>
        </div>
      )}

      {gameState.phase === 'discussion' && (
        <div className="flex flex-col gap-4 shrink-0">
          {/* Header row — stacks cleanly on mobile */}
          <div className="flex flex-col md:flex-row justify-between md:items-center gap-3">
            <div>
              <h3 className="text-2xl font-bold">Discussion Phase</h3>
              <p className="text-slate-500 dark:text-gray-400 text-sm mt-1">Review the clues and find the Chameleon!</p>
              <div className="text-slate-500 dark:text-gray-400 mt-1 font-semibold uppercase tracking-widest text-[10px] md:text-xs">
                Category: <span className="font-bold text-slate-900 dark:text-white ml-1">{gameState.category}</span>
              </div>
            </div>
            <button 
              onClick={callVote}
              className="w-full sm:w-auto bg-red-600 hover:bg-red-500 active:scale-95 text-white font-bold py-2.5 px-6 rounded-xl transition shadow-md flex items-center justify-center gap-2"
            >
              <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
              Call a Vote Early
            </button>
          </div>
          
          <div className="bg-slate-50 dark:bg-gray-900 p-3 md:p-4 rounded-xl border border-slate-300 dark:border-gray-700 shadow-sm mt-2 mb-2">
             {renderBoardGrid()}
          </div>
          <div className="flex flex-wrap justify-center gap-2 md:gap-3">
            {gameState.fullClues?.map((c: any) => {
              const p = gameState.players.find((player: any) => player.id === c.userId);
              return (
                <div key={c.userId} className="bg-slate-200 dark:bg-gray-700 p-2.5 rounded-lg text-center border border-slate-300 dark:border-gray-600">
                  <div 
                    onClick={(e) => { e.stopPropagation(); p && onPlayerClick?.(p.id, e); }}
                    className="font-bold text-blue-500 dark:text-blue-400 mb-0.5 text-[10px] md:text-xs uppercase tracking-wider cursor-pointer hover:text-amber-500 transition-colors"
                  >
                    {p?.username}
                  </div>
                  <div className="text-sm md:text-base italic font-medium">"{c.text}"</div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {gameState.phase === 'voting' && (
        <div className="flex flex-col gap-4 text-center shrink-0">
          <div>
            <h3 className="text-3xl font-bold text-red-500">Vote!</h3>
            <p className="text-slate-500 dark:text-gray-400 text-sm mt-1">Who is the Chameleon? <span className="text-xs opacity-70">Majority rules.</span></p>
            <div className="text-slate-500 dark:text-gray-400 mt-2 font-semibold uppercase tracking-widest text-[10px] md:text-xs text-center">
              Category: <span className="font-bold text-slate-900 dark:text-white ml-1">{gameState.category}</span>
            </div>
          </div>
          
          <div className="bg-slate-50 dark:bg-gray-900 p-3 md:p-4 rounded-xl border border-slate-300 dark:border-gray-700 shadow-sm mx-auto w-full max-w-2xl mt-1 mb-2">
             {renderBoardGrid()}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 sm:gap-3">
            {gameState.players.map((p: any) => {
              const hasVoted = submittedPlayers.has(p.id);
              const isMyVote = myVote === p.id;
              const clue = gameState.fullClues?.find((c: any) => c.userId === p.id);
              const voteCount = gameState.votes?.filter((v: any) => v.votedForId === p.id).length || 0;
              const voters = gameState.votes?.filter((v: any) => v.votedForId === p.id).map((v: any) => {
                return gameState.players.find((player: any) => player.id === v.voterId)?.username;
              }) || [];
              
              return (
                <button 
                  key={p.id}
                  onClick={() => submitVote(p.id)}
                  className={`p-2 sm:p-3 rounded-xl border transition-all active:scale-95 flex flex-col items-center gap-1.5 relative ${
                    isMyVote ? 'bg-red-600 border-red-400 shadow-[0_0_15px_rgba(220,38,38,0.5)]' : 
                    'bg-slate-200 dark:bg-gray-700 hover:bg-slate-300 dark:hover:bg-gray-600 border-slate-300 dark:border-gray-600'
                  }`}
                >
                  <div className="relative">
                    <img 
                      src={getAvatarUrl(p.avatarUrl) || `https://api.dicebear.com/7.x/avataaars/svg?seed=${p.username}`} 
                      alt="avatar" 
                      onClick={(e) => { e.stopPropagation(); onPlayerClick?.(p.id, e); }}
                      className={`w-10 h-10 sm:w-14 sm:h-14 rounded-full bg-slate-100 dark:bg-gray-800 cursor-pointer hover:opacity-80 transition-opacity ${hasVoted ? 'border-2 border-green-500' : ''} ${p.isOnline === false ? 'opacity-30 grayscale' : ''}`}
                    />
                    {hasVoted && (
                      <div className="absolute -bottom-1.5 -right-1.5 bg-slate-50 dark:bg-gray-900 rounded-full w-5 h-5 flex items-center justify-center border border-green-500 shadow-md animate-pop-in">
                        <svg width="12" height="12" viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <circle cx="14" cy="14" r="13" fill="#16a34a"/>
                          <polyline points="7,14 12,19 21,9" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      </div>
                    )}
                    {voteCount > 0 && (
                      <div className="absolute -top-2 -right-2 bg-red-500 text-white font-bold text-xs rounded-full w-6 h-6 flex items-center justify-center shadow-md animate-pop-in border-2 border-slate-900">
                        {voteCount}
                      </div>
                    )}
                    {p.isOnline === false && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <span className="bg-red-900/80 text-white text-[9px] px-1.5 py-0.5 rounded">Off</span>
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col items-center mt-1 w-full px-1">
                    <span className={`font-bold text-xs sm:text-sm leading-tight truncate w-full text-center ${p.isOnline === false ? 'text-red-400 line-through' : ''}`}>{p.username}</span>
                    {clue && <span className="text-[10px] sm:text-xs text-slate-500 dark:text-gray-400 italic font-medium truncate w-full text-center mt-0.5">"{clue.text}"</span>}
                    {voters.length > 0 && <span className="text-[9px] sm:text-[10px] text-blue-400 font-bold mt-1 truncate w-full text-center">Voted by: {voters.join(', ')}</span>}
                  </div>
                </button>
              );
            })}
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
  );
}
