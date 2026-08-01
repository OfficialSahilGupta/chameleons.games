import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { io, Socket } from 'socket.io-client';
import { useAuthStore } from '../store/authStore';
import { getAvatarUrl } from '../utils/avatar';
import GameUI from '../components/GameUI';
import RoomSettingsModal from '../components/RoomSettingsModal';
import ChatPanel from '../components/ChatPanel';
import UserMenu from '../components/UserMenu';
import SidebarMenu from '../components/SidebarMenu';

export default function Room() {
  const { code } = useParams();
  const { user, token, setAuth } = useAuthStore();
  const navigate = useNavigate();
  const [guestName, setGuestName] = useState('');
  const [guestLoading, setGuestLoading] = useState(false);
  const [guestError, setGuestError] = useState('');
  const [socket, setSocket] = useState<Socket | null>(null);
  const [room, setRoom] = useState<any>(null);
  const [error, setError] = useState('');
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [, setGamePhase] = useState<string>('lobby');
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(null);
  const [popupPos, setPopupPos] = useState<{ top: number; left: number } | null>(null);
  const [notifications, setNotifications] = useState<{id: string, text: string}[]>([]);
  const [isMobileChatOpen, setIsMobileChatOpen] = useState(false);
  const [showPasswordPrompt, setShowPasswordPrompt] = useState(false);
  const [joinPassword, setJoinPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [hasUnreadMessages, setHasUnreadMessages] = useState(false);

  useEffect(() => {
    if (!socket) return;
    const handleNewMsg = (msg: any) => {
      if (!isMobileChatOpen && (!msg.roomCode || msg.roomCode === code)) {
        setHasUnreadMessages(true);
      }
    };
    socket.on('chat:message', handleNewMsg);
    return () => { socket.off('chat:message', handleNewMsg); };
  }, [socket, isMobileChatOpen, code]);

  const showToast = (text: string) => {
    const id = Math.random().toString(36).substring(7);
    setNotifications(prev => [...prev, { id, text }]);
    setTimeout(() => {
      setNotifications(prev => prev.filter(n => n.id !== id));
    }, 5000);
  };

  const handleGuestLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestName) return;
    setGuestLoading(true);
    setGuestError('');
    try {
      const res = await fetch((import.meta.env.PROD ? '' : `http://${window.location.hostname}:4001`) + '/api/auth/guest', { credentials: 'include', 
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: guestName }),
      });
      const data = await res.json();
      if (res.ok) { 
        setAuth(data.token, data.user); 
      }
      else setGuestError(data.message || 'Login failed');
    } catch { setGuestError('Network error'); }
    finally { setGuestLoading(false); }
  };

  useEffect(() => {
    if (!token || !user) {
      return;
    }

    const newSocket = io(import.meta.env.PROD ? "" : `http://${window.location.hostname}:4001`, { withCredentials: true, 
      auth: { token },
    });
    setSocket(newSocket);

    // Initial fetch
    newSocket.emit('room:get', { code }, (response: any) => {
      if (response.success) {
        setRoom(response.room);
        
        // Auto-join logic if not in room
        const currentId = (user as any)?._id || user?.id;
        const playerExists = response.room.players.find((p: any) => String(p.userId._id || p.userId) === String(currentId));
        
        if (!playerExists) {
          if (response.room.settings.isPrivate) {
            setShowPasswordPrompt(true);
          } else {
            // Auto join public room
            newSocket.emit('rooms:join', { code: response.room.code }, (joinRes: any) => {
              if (!joinRes.success) {
                setError(joinRes.message);
              }
            });
          }
        }
      } else {
        setError(response.message);
      }
    });

    newSocket.on('room:stateUpdated', (updatedRoom) => {
      setRoom(updatedRoom);
      if (updatedRoom.status === 'lobby') {
        setGamePhase('lobby');
      }
    });

    newSocket.on('game:state', (state) => {
      setGamePhase(state.phase);
    });

    newSocket.on('room:kicked', ({ kickedUserId }) => {
      const currentUserId = (user as any)?._id || user?.id;
      if (String(currentUserId) === String(kickedUserId)) {
        navigate('/lobby', { state: { errorMsg: 'You have been kicked out of the room. Please create or join another room.' } });
      }
    });

    newSocket.on('room:removed', ({ removedUserId }) => {
      const currentUserId = (user as any)?._id || user?.id;
      if (String(currentUserId) === String(removedUserId)) {
        navigate('/lobby', { state: { errorMsg: 'You have been removed from the room. You may rejoin if you wish.' } });
      }
    });

    newSocket.on('room:notification', ({ text }) => {
      showToast(text);
    });

    return () => {
      newSocket.disconnect();
    };
  }, [code, token, user, navigate]);

  if (!token || !user) {
    return (
      <div className="min-h-[100dvh] bg-slate-50 dark:bg-gray-900 flex items-center justify-center text-slate-900 dark:text-white p-4">
        <div className="bg-white dark:bg-slate-800 p-8 rounded-2xl shadow-xl w-full max-w-md border border-slate-200 dark:border-white/5 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-green-500 to-transparent opacity-50" />
          <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight mb-2">Join the Game</h2>
          <p className="text-slate-500 dark:text-gray-400 mb-6 text-sm">Enter an alias to jump straight into the room. You can create a permanent account later.</p>
          
          {guestError && (
            <div className="mb-4 flex items-start gap-3 p-3 rounded-xl border border-red-500/30 bg-red-500/10 text-red-400">
              <svg className="w-5 h-5 shrink-0 mt-0.5 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <div className="text-sm font-bold tracking-wide">{guestError}</div>
            </div>
          )}

          <form onSubmit={handleGuestLogin} className="flex flex-col gap-4">
            <input 
              type="text" 
              value={guestName}
              onChange={e => setGuestName(e.target.value.replace(/[^a-zA-Z0-9]/g, ''))}
              placeholder="YOUR ALIAS"
              className="w-full bg-slate-100 dark:bg-slate-900/50 border border-slate-300 dark:border-slate-600 rounded-xl p-4 focus:outline-none focus:border-green-500 font-mono tracking-widest uppercase transition-colors"
              maxLength={15}
              autoFocus
              required
            />
            <div className="flex gap-3 mt-2">
              <button type="button" onClick={() => navigate('/')} className="flex-1 px-4 py-3 rounded-xl font-bold tracking-widest uppercase text-xs border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/5 transition-colors">Go to Home</button>
              <button type="submit" disabled={!guestName || guestLoading} className="flex-1 px-4 py-3 rounded-xl font-bold tracking-widest uppercase text-xs bg-green-500 hover:bg-green-400 text-black transition-colors disabled:opacity-50">
                {guestLoading ? 'Joining...' : 'Join Game'}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-gray-900 flex items-center justify-center text-slate-900 dark:text-white">
        <div className="text-center bg-white dark:bg-gray-800 p-8 rounded-xl shadow-md dark:shadow-none">
          <h2 className="text-2xl text-red-500 mb-4">Error Joining Room</h2>
          <p className="mb-6">{error}</p>
          <button onClick={() => navigate('/lobby')} className="bg-blue-600 px-6 py-2 rounded">Back to Lobby</button>
        </div>
      </div>
    );
  }

  if (!room) {
    return <div className="min-h-screen bg-slate-50 dark:bg-gray-900 text-slate-900 dark:text-white flex items-center justify-center">Loading...</div>;
  }

  if (showPasswordPrompt) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-gray-900 flex items-center justify-center text-slate-900 dark:text-white p-4">
        <div className="bg-white dark:bg-slate-800 p-8 rounded-2xl shadow-xl w-full max-w-md border border-slate-200 dark:border-white/5 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-green-500 to-transparent opacity-50" />
          <h2 className="text-2xl font-black tracking-wider mb-2">PRIVATE ROOM</h2>
          <p className="text-slate-500 dark:text-gray-400 text-sm mb-6">Enter the password to join <span className="font-bold text-slate-700 dark:text-gray-300">{room.name}</span></p>
          
          {passwordError && (
            <div className="mb-4 p-3 bg-red-500/10 border border-red-500/30 text-red-500 rounded-lg text-sm font-bold tracking-wide">
              {passwordError}
            </div>
          )}

          <form onSubmit={(e) => {
            e.preventDefault();
            setPasswordError('');
            socket?.emit('rooms:join', { code, password: joinPassword }, (res: any) => {
              if (res.success) {
                setShowPasswordPrompt(false);
              } else {
                setPasswordError(res.message);
              }
            });
          }} className="flex flex-col gap-4">
            <input 
              type="text" 
              value={joinPassword}
              onChange={e => setJoinPassword(e.target.value)}
              placeholder="PASSWORD"
              className="w-full bg-slate-100 dark:bg-slate-900/50 border border-slate-300 dark:border-slate-600 rounded-xl p-4 focus:outline-none focus:border-green-500 font-mono tracking-widest uppercase transition-colors"
              autoFocus
            />
            <div className="flex gap-3 mt-2">
              <button type="button" onClick={() => navigate('/lobby')} className="flex-1 px-4 py-3 rounded-xl font-bold tracking-widest uppercase text-xs border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/5 transition-colors">Cancel</button>
              <button type="submit" disabled={!joinPassword} className="flex-1 px-4 py-3 rounded-xl font-bold tracking-widest uppercase text-xs bg-green-500 hover:bg-green-400 text-black transition-colors disabled:opacity-50">Join Room</button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  const currentUserId = (user as any)?._id || user?.id;
  
  // Check if current user is host or co-host
  const isHost = room?.hostId && (
    String(room.hostId._id || room.hostId) === String(currentUserId) || 
    (room.coHosts && room.coHosts.some((h: any) => String(h._id || h) === String(currentUserId)))
  );
  const myPlayer = room.players.find((p: any) => String(p.userId._id || p.userId) === String(currentUserId));

  const handleUpdateSettings = (newSettings: any) => {
    if (!isHost) return;
    socket?.emit('room:updateSettings', { code, settings: newSettings });
    setIsSettingsModalOpen(false);
  };

  const handleStartGame = () => {
    if (!isHost) return;
    socket?.emit('room:startGame', { code }, (res: any) => {
      if (!res.success) showToast(res.message);
    });
  };

  const handleKickPlayer = (targetUserId: string) => {
    if (!isHost) return;
    socket?.emit('room:kickPlayer', { code, targetUserId });
    setSelectedPlayerId(null);
    setPopupPos(null);
  };

  const handleRemovePlayer = (targetUserId: string) => {
    if (!isHost) return;
    socket?.emit('room:removePlayer', { code, targetUserId });
    setSelectedPlayerId(null);
    setPopupPos(null);
  };

  const handlePromoteHost = (targetUserId: string) => {
    if (!socket) return;
    socket.emit('room:promoteHost', { code, targetUserId }, (response: any) => {
      if (!response.success) {
        showToast(response.message);
      } else {
        setSelectedPlayerId(null);
        setPopupPos(null);
      }
    });
  };

  const handleLeaveRoom = () => {
    socket?.emit('room:leave', { code }, () => {
      navigate('/lobby');
    });
  };

  const canStart = room.players.length >= room.settings.minPlayers;

  return (
    <div className="min-h-[100dvh] lg:h-[100dvh] bg-gradient-to-br from-slate-50 to-slate-200 dark:from-slate-900 dark:to-slate-900 text-slate-900 dark:text-white relative lg:overflow-hidden font-sans flex flex-col pb-16 md:pb-0 md:pl-20">
      <SidebarMenu />
      <style>{`
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        .glass-panel {
          background: rgba(255,255,255,0.7);
          border: 1px solid rgba(0,0,0,0.05);
          backdrop-filter: blur(20px);
          -webkit-backdrop-filter: blur(20px);
          box-shadow: 0 0 40px rgba(0,0,0,0.05);
        }
        .dark .glass-panel {
          background: rgba(255,255,255,0.025);
          border: 1px solid rgba(255,255,255,0.05);
          box-shadow: inset 0 1px 0 rgba(255,255,255,0.05), 0 0 40px rgba(0,0,0,0.5);
        }
      `}</style>

      {/* TOAST NOTIFICATIONS - just below navbar on mobile, top center on desktop */}
      <div className="fixed top-20 md:top-6 left-1/2 -translate-x-1/2 z-[200] flex flex-col gap-2 pointer-events-none items-center max-w-[90vw] md:max-w-none">
        {notifications.map(n => (
          <div key={n.id} className="bg-slate-100 dark:bg-slate-800 border border-slate-700/50 text-slate-900 dark:text-white px-4 sm:px-5 py-2.5 sm:py-3 rounded-xl shadow-[0_10px_30px_rgba(0,0,0,0.5)] text-xs sm:text-sm font-bold tracking-wide animate-[fade-up_0.3s_ease-out] flex items-center gap-2.5 sm:gap-3 whitespace-nowrap">
            <svg className="w-4 h-4 text-green-500 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            <span className="truncate">{n.text}</span>
          </div>
        ))}
      </div>

      {/* ── STUNNING ROOM HEADER ── */}
      <header className="relative flex-none px-4 sm:px-6 md:px-12 py-3 sm:py-4 flex justify-between items-center z-50 border-b border-white/5 bg-white/90 dark:bg-[#050505]/80 backdrop-blur-2xl shadow-[0_4px_30px_rgba(0,0,0,0.1)]">
        {/* Subtle Ambient Glow based on status */}
        <div className={`absolute inset-0 pointer-events-none transition-colors duration-1000 ${room.status === 'lobby' ? 'bg-gradient-to-r from-green-500/5 via-emerald-500/5 to-teal-500/5' : 'bg-gradient-to-r from-amber-500/5 via-orange-500/5 to-red-500/5'}`} />
        
        {/* Left: Room Details */}
        <div className="flex flex-col min-w-0 shrink z-10 flex-1 md:flex-none md:w-1/3 mr-2 sm:mr-4">
          <div className="font-display font-black text-lg sm:text-2xl tracking-[0.1em] sm:tracking-[0.2em] text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-emerald-600 uppercase truncate">
            {room.name}
          </div>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-[9px] sm:text-[10px] text-slate-500 dark:text-gray-400 font-bold tracking-[0.2em] uppercase hidden sm:inline">ROOM CODE</span>
            <span className="text-[10px] sm:text-xs text-green-700 dark:text-green-300 font-mono bg-green-500/10 px-2 py-0.5 rounded-md border border-green-500/20 shadow-[0_0_10px_rgba(34,197,94,0.1)] tracking-widest whitespace-nowrap">
              {room.code}
            </span>
          </div>
        </div>

        {/* Center: Frosted Status Badge */}
        <div className="absolute left-1/2 -translate-x-1/2 items-center z-10 pointer-events-none hidden md:flex">
          <div className={`relative px-5 sm:px-8 py-2 border rounded-full backdrop-blur-md shadow-inner flex items-center gap-3 transition-colors duration-500 ${
            room.status === 'lobby' 
              ? 'bg-green-500/5 border-green-500/20 dark:bg-white/5 dark:border-white/10' 
              : 'bg-amber-500/5 border-amber-500/20 dark:bg-amber-500/10 dark:border-amber-500/30'
          }`}>
            {room.status === 'lobby' ? (
              <>
                <svg className="w-4 h-4 text-emerald-500 animate-pulse" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <h1 className="font-display tracking-[0.2em] text-sm sm:text-base uppercase text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 to-teal-500 dark:from-emerald-400 dark:to-teal-300 drop-shadow-sm font-bold">
                  WAITING IN LOBBY
                </h1>
              </>
            ) : (
              <>
                <svg className="w-4 h-4 text-amber-500 animate-pulse" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
                <h1 className="font-display tracking-[0.2em] text-sm sm:text-base uppercase text-transparent bg-clip-text bg-gradient-to-r from-amber-500 to-orange-400 drop-shadow-sm font-bold">
                  GAME IN PROGRESS
                </h1>
              </>
            )}
          </div>
        </div>

        {/* Right: Actions & Profile */}
        <div className="flex items-center justify-end gap-2 sm:gap-4 z-20 shrink-0 md:w-1/3">
          <button 
            className="relative lg:hidden flex items-center justify-center w-8 h-8 sm:w-auto sm:px-3 sm:py-1.5 bg-blue-500/10 hover:bg-blue-500/20 text-blue-600 dark:text-blue-400 rounded-full border border-blue-500/30 transition-all group shadow-[0_0_15px_rgba(59,130,246,0.15)]"
            onClick={() => { setIsMobileChatOpen(true); setHasUnreadMessages(false); }}
          >
            {hasUnreadMessages && (
              <span className="absolute -top-1 -right-1 flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.8)]"></span>
              </span>
            )}
            <svg className="w-4 h-4 sm:mr-1.5 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2.5"><path strokeLinecap="round" strokeLinejoin="round" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"></path></svg>
            <span className="hidden sm:block text-[10px] font-black uppercase tracking-widest">Chat</span>
          </button>
          
          {/* Mobile status indicator (since center pill is hidden) */}
          <span className={`md:hidden text-[9px] px-2 py-1 rounded-full font-bold tracking-widest uppercase shadow-sm ${room.status === 'lobby' ? 'bg-green-500/10 text-green-500 border border-green-500/20' : 'bg-amber-500/10 text-amber-500 border border-amber-500/20'}`}>
            {room.status === 'lobby' ? 'WAIT' : 'LIVE'}
          </span>

          <button 
            onClick={handleLeaveRoom} 
            className="flex items-center justify-center w-8 h-8 sm:w-auto sm:px-3 sm:py-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-600 dark:text-red-500 border border-red-500/30 transition-all rounded-full group shadow-[0_0_15px_rgba(239,68,68,0.15)] sm:mx-2"
          >
            <svg className="w-4 h-4 sm:mr-1.5 group-hover:-translate-x-0.5 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            <span className="hidden sm:block text-[10px] font-black uppercase tracking-widest">Leave</span>
          </button>

          <div className="pl-1 sm:pl-2 border-l border-slate-300 dark:border-white/10 flex items-center">
            <UserMenu />
          </div>
        </div>
      </header>

      {/* MAIN LAYOUT */}
      <div className="flex-1 lg:overflow-hidden p-2 sm:p-4 md:p-6 lg:p-8 z-10 flex flex-col">
        <div className="max-w-7xl mx-auto w-full h-full flex flex-col lg:grid lg:grid-cols-10 lg:grid-rows-1 gap-2 sm:gap-3 lg:gap-8 lg:min-h-0">
          
          {/* Main Content Area */}
          <div className="lg:col-span-7 flex flex-col flex-1 lg:h-full lg:min-h-0 relative">
            {room.status !== 'lobby' ? (
              <GameUI 
                socket={socket} 
                code={code as string} 
                user={user} 
                room={room} 
                onPlayerClick={(userId, e) => {
                  if (!isHost) return;
                  const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
                  setSelectedPlayerId(userId);
                  setPopupPos({ top: rect.bottom + 8, left: rect.left });
                }}
              />
            ) : (
              <div className="glass-panel rounded-2xl p-3 sm:p-4 md:p-8 flex flex-col h-full lg:min-h-0 min-h-[400px]">
                <div className="flex flex-row justify-between items-center mb-4 sm:mb-6 border-b border-slate-200 dark:border-slate-700 pb-4 sm:pb-6 gap-2 shrink-0">
                  <h2 className="text-lg sm:text-2xl font-bold tracking-wider">PLAYERS <span className="text-green-500 text-sm sm:text-lg ml-1 sm:ml-2">({room.players.length}/{room.settings.maxPlayers})</span></h2>
                  {isHost ? (
                    <div className="flex flex-col items-center gap-1 sm:gap-1.5">
                      <button
                        onClick={handleStartGame}
                        disabled={!canStart}
                        className={`px-4 sm:px-8 py-2 sm:py-3 rounded-xl font-black text-[10px] sm:text-xs tracking-widest uppercase transition-all ${canStart ? 'bg-green-500/20 text-green-400 border border-green-500 shadow-[0_0_20px_rgba(34,197,94,0.2)] hover:scale-105 hover:bg-green-500/30' : 'bg-slate-200/50 dark:bg-slate-800/50 text-slate-400 dark:text-gray-600 border border-slate-300 dark:border-white/10 cursor-not-allowed'}`}
                      >
                        START MATCH
                      </button>
                      {!canStart && (
                        <span className="text-[9px] sm:text-[10px] font-bold tracking-widest uppercase text-yellow-500/80 flex items-center gap-1">
                          <svg className="hidden sm:block w-3 h-3 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                          {room.players.length < room.settings.minPlayers
                            ? `Need ${room.settings.minPlayers - room.players.length} more`
                            : 'Waiting for players'}
                        </span>
                      )}
                    </div>
                  ) : room.status === 'lobby' && (
                    <div className="px-4 sm:px-8 py-2 sm:py-3 rounded-xl font-black text-[10px] sm:text-xs tracking-widest uppercase bg-slate-200/50 dark:bg-slate-800/50 text-slate-400 dark:text-gray-600 border border-slate-300 dark:border-white/10">
                      WAITING FOR HOST
                    </div>
                  )}
                </div>

                <div className="flex-1 lg:overflow-y-auto no-scrollbar lg:min-h-0 min-h-[200px]">
                  <div className="grid grid-cols-2 xl:grid-cols-3 gap-2 sm:gap-4">
                  {room.players.map((p: any) => {
                    const isPlayerHost = String(p.userId._id || p.userId) === String(room.hostId._id || room.hostId) || (room.coHosts && room.coHosts.some((h: any) => String(h._id || h) === String(p.userId._id || p.userId)));
                    const isSelected = String(selectedPlayerId) === String(p.userId._id || p.userId);
                    const playerUserIdStr = String(p.userId._id || p.userId);
                    const canShowActions = isHost && String(currentUserId) !== playerUserIdStr;
                    
                    return (
                      <div 
                        key={playerUserIdStr} 
                        className={`relative flex items-center gap-2 sm:gap-4 p-2 sm:p-4 rounded-xl border transition-all cursor-pointer ${
                          isSelected ? 'bg-slate-100 dark:bg-slate-800/80 border-green-500 shadow-[0_0_15px_rgba(34,197,94,0.2)]' : 'bg-slate-100 dark:bg-slate-800/30 border-slate-700/50 hover:border-green-500/50 hover:bg-slate-100 dark:hover:bg-slate-800/50'
                        }`}
                        onClick={(e) => {
                          if (canShowActions) {
                            if (isSelected) {
                              setSelectedPlayerId(null);
                              setPopupPos(null);
                            } else {
                              const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
                              setSelectedPlayerId(playerUserIdStr);
                              const isMobile = window.innerWidth < 640;
                              const popupWidth = isMobile ? 180 : 220;
                              setPopupPos({
                                top: rect.bottom + window.scrollY + 4,
                                left: Math.min(rect.left + window.scrollX, window.innerWidth - popupWidth - 10)
                              });
                            }
                          }
                        }}
                      >
                        <div className="relative">
                          <img 
                            src={getAvatarUrl(p.userId.avatarUrl) || `https://api.dicebear.com/7.x/avataaars/svg?seed=${p.userId.username}`} 
                            alt="avatar" 
                            className={`w-8 h-8 sm:w-12 sm:h-12 shrink-0 rounded-full bg-white dark:bg-black/40 border ${p.isConnected ? 'border-green-500/50' : 'border-red-500/40 grayscale opacity-60'}`}
                          />
                          <div className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-slate-100 dark:border-slate-800 ${p.isConnected ? 'bg-green-500 animate-pulse' : 'bg-red-500'} z-10`}></div>
                          {isPlayerHost && (
                            <div className="absolute -top-[11px] left-1/2 -translate-x-1/2 z-20 pointer-events-none drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]">
                              <svg width="22" height="18" viewBox="0 0 24 24" fill="#FBBF24" stroke="#92400e" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M3 19c0 2 18 2 18 0L19 7l-4 5-3-9-3 9-4-5 2 12z" />
                                <circle cx="12" cy="3" r="1.5" fill="#FEF08A" stroke="none" />
                                <circle cx="5" cy="7" r="1.5" fill="#FEF08A" stroke="none" />
                                <circle cx="19" cy="7" r="1.5" fill="#FEF08A" stroke="none" />
                                <path d="M4 21.5 q 8 2 16 0" stroke="#92400e" strokeWidth="2" fill="none" />
                              </svg>
                            </div>
                          )}
                        </div>
                        
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1 sm:gap-2">
                            <span className={`font-bold text-[11px] sm:text-base truncate ${p.isConnected ? 'text-slate-900 dark:text-white' : 'text-slate-400 dark:text-slate-500 line-through'}`}>{p.userId.username}</span>
                            {playerUserIdStr === String(currentUserId) && <span className="text-[8px] sm:text-[10px] text-green-400 font-bold uppercase tracking-widest shrink-0">(You)</span>}
                          </div>
                          <div className="text-[9px] sm:text-xs mt-0.5 sm:mt-1 font-bold tracking-widest uppercase">
                            {isPlayerHost ? (
                              <span className="text-yellow-400">Host</span>
                            ) : (
                              <span className="text-slate-400 dark:text-gray-500">Player</span>
                            )}
                          </div>
                          {canShowActions && (
                            <div className="text-[8px] sm:text-[9px] text-slate-400 dark:text-slate-500 mt-1 tracking-widest uppercase truncate">
                              {isSelected ? 'Click to close ▲' : 'Options ▼'}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  </div>
                </div>

                {/* ROOM RULES & START GAME FOOTER */}
                <div className="mt-6 pt-6 border-t border-slate-200 dark:border-slate-700 shrink-0">
                  <div className="bg-slate-100 dark:bg-slate-900/80 rounded-2xl p-4 md:p-6 border border-slate-200 dark:border-slate-700 shadow-inner flex flex-col xl:flex-row justify-between items-center gap-8">
                    
                    {/* Stats Grid */}
                    <div className="flex-1 w-full">
                      <div className="flex justify-between items-center mb-4">
                        <h3 className="text-[10px] text-slate-500 dark:text-gray-400 font-bold tracking-widest uppercase flex items-center gap-2">
                          <svg className="w-4 h-4 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                          Room Configuration
                        </h3>
                        {isHost && (
                          <button onClick={() => setIsSettingsModalOpen(true)} className="text-[10px] text-green-700 dark:text-green-400 hover:text-green-800 dark:hover:text-green-300 font-bold tracking-widest uppercase transition-colors bg-green-100 dark:bg-green-900/20 px-3 py-1 rounded-full border border-green-300 dark:border-green-500/20 hover:border-green-400 dark:hover:border-green-500/50 shadow-sm">EDIT SETTINGS</button>
                        )}
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-2 sm:gap-3">
                        <div className="bg-white dark:bg-slate-800/80 rounded-xl p-2 sm:p-3 border border-slate-200 dark:border-slate-700 flex flex-col gap-1">
                          <span className="text-[9px] text-slate-400 dark:text-gray-500 font-black tracking-widest uppercase">Capacity</span>
                          <span className="text-slate-900 dark:text-white font-mono font-bold">{room.settings.maxPlayers} <span className="text-[10px] text-slate-400 dark:text-gray-500 font-sans tracking-widest uppercase">Max</span></span>
                        </div>
                        <div className="bg-white dark:bg-slate-800/80 rounded-xl p-2 sm:p-3 border border-slate-200 dark:border-slate-700 flex flex-col gap-1">
                          <span className="text-[9px] text-slate-400 dark:text-gray-500 font-black tracking-widest uppercase">Rounds</span>
                          <span className="text-slate-900 dark:text-white font-mono font-bold">{room.settings.roundCount} <span className="text-[10px] text-slate-400 dark:text-gray-500 font-sans tracking-widest uppercase">Total</span></span>
                        </div>
                        <div className="bg-white dark:bg-slate-800/80 rounded-xl p-2 sm:p-3 border border-slate-200 dark:border-slate-700 flex flex-col gap-1">
                          <span className="text-[9px] text-slate-400 dark:text-gray-500 font-black tracking-widest uppercase">Clue Timer</span>
                          <span className="text-emerald-400 font-mono font-bold">{room.settings.timerSeconds}s</span>
                        </div>
                        <div className="bg-white dark:bg-slate-800/80 rounded-xl p-2 sm:p-3 border border-slate-200 dark:border-slate-700 flex flex-col gap-1">
                          <span className="text-[9px] text-slate-400 dark:text-gray-500 font-black tracking-widest uppercase">Discussion</span>
                          <span className="text-blue-400 font-mono font-bold">{room.settings.discussionSeconds || 180}s</span>
                        </div>
                        <div className="bg-white dark:bg-slate-800/80 rounded-xl p-2 sm:p-3 border border-slate-200 dark:border-slate-700 flex flex-col gap-1">
                          <span className="text-[9px] text-slate-400 dark:text-gray-500 font-black tracking-widest uppercase">Voting</span>
                          <span className="text-red-400 font-mono font-bold">{room.settings.votingSeconds || 30}s</span>
                        </div>
                        <div className="bg-white dark:bg-slate-800/80 rounded-xl p-2 sm:p-3 border border-slate-200 dark:border-slate-700 flex flex-col gap-1">
                          <span className="text-[9px] text-slate-400 dark:text-gray-500 font-black tracking-widest uppercase">Mode</span>
                          <span className="text-yellow-400 font-mono font-bold text-sm leading-tight">{room.settings.turnMode === 'simultaneous' ? 'Simul.' : room.settings.turnMode === 'sequential' ? 'Sequential' : (room.settings.turnMode || 'Simul.')}</span>
                        </div>
                      </div>
                    </div>
                    
                  </div>
                </div>

              </div>
            )}
          </div>

          {/* Desktop Right Sidebar */}
          <div className="hidden lg:flex lg:col-span-3 flex-col gap-4 lg:gap-6 shrink-0 h-full min-h-0">
            <div className="w-full h-full glass-panel rounded-2xl overflow-hidden flex flex-col shadow-2xl">
              <ChatPanel 
                socket={socket} 
                code={code as string} 
                players={room.players.map((p: any) => p.userId.username)}
                currentUsername={user?.username}
                currentUserId={currentUserId}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Chat Drawer */}
      <div className={`lg:hidden fixed inset-0 z-[110] transition-transform duration-300 ease-out ${isMobileChatOpen ? 'translate-y-0' : 'translate-y-full'}`}>
        <div 
          className={`absolute inset-0 bg-slate-900/80 md:bg-slate-900/60 md:backdrop-blur-sm transition-opacity duration-300 ${isMobileChatOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`} 
          onClick={() => setIsMobileChatOpen(false)} 
        />
        <div className="absolute inset-x-0 bottom-0 h-[85dvh] bg-white dark:bg-slate-900 border-t border-slate-700 rounded-t-3xl shadow-[0_-10px_40px_rgba(0,0,0,0.5)] flex flex-col overflow-hidden">
          <div className="flex justify-between items-center px-4 py-3 shrink-0 bg-slate-100 dark:bg-slate-800/80 cursor-pointer border-b border-slate-200 dark:border-slate-700" onClick={() => setIsMobileChatOpen(false)}>
            <div className="text-sm font-black text-slate-700 dark:text-gray-300 uppercase tracking-widest">Room Comms</div>
            <div className="w-12 h-1.5 bg-slate-300 dark:bg-slate-600 rounded-full absolute left-1/2 -translate-x-1/2"></div>
            <button className="p-1 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-gray-400 hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors" aria-label="Close chat">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </div>
          <div className="flex-1 min-h-0 bg-white dark:bg-slate-900">
            <ChatPanel 
              socket={socket} 
              code={code as string} 
              players={room.players.map((p: any) => p.userId.username)}
              currentUsername={user?.username}
              currentUserId={currentUserId}
            />
          </div>
        </div>
      </div>

      {isHost && (
        <RoomSettingsModal 
          isOpen={isSettingsModalOpen}
          onClose={() => setIsSettingsModalOpen(false)}
          onSave={handleUpdateSettings}
          initialSettings={room}
          isCreateMode={false}
        />
      )}

      {/* Floating popup for kick/promote — rendered outside card grid to avoid overflow clipping */}
      {selectedPlayerId && popupPos && (() => {
        const targetPlayer = room.players.find((p: any) => String(p.userId._id || p.userId) === selectedPlayerId);
        if (!targetPlayer) return null;
        const playerUserIdStr = selectedPlayerId;
        const isPlayerHost = String(targetPlayer.userId._id || targetPlayer.userId) === String(room.hostId._id || room.hostId) || (room.coHosts && room.coHosts.some((h: any) => String(h._id || h) === String(targetPlayer.userId._id || targetPlayer.userId)));
        const canAct = isHost && String(currentUserId) !== playerUserIdStr;
        if (!canAct) return null;
        return (
          <>
            {/* Backdrop */}
            <div
              className="fixed inset-0 z-[200]"
              onClick={() => { setSelectedPlayerId(null); setPopupPos(null); }}
            />
            {/* Popup */}
            <div
              className="fixed z-[201] bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-xl shadow-[0_10px_30px_rgba(0,0,0,0.3)] p-2.5 sm:p-3 w-[150px] sm:w-[160px]"
              style={{ top: popupPos.top, left: popupPos.left }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="text-[9px] sm:text-[10px] font-black tracking-widest uppercase text-slate-400 dark:text-slate-500 mb-2 sm:mb-3 flex items-center gap-2">
                <img
                  src={getAvatarUrl(targetPlayer.userId.avatarUrl) || `https://api.dicebear.com/7.x/avataaars/svg?seed=${targetPlayer.userId.username}`}
                  alt="avatar"
                  className="w-5 h-5 sm:w-6 sm:h-6 rounded-full shrink-0"
                />
                <span className="truncate">{targetPlayer.userId.username}</span>
              </div>
              <div className="flex flex-row sm:flex-col gap-1.5 sm:gap-2">
                <button
                  onClick={() => handleKickPlayer(playerUserIdStr)}
                  className="flex-1 w-full flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg text-[9px] sm:text-[10px] font-black tracking-widest uppercase bg-gradient-to-r from-red-600 to-rose-600 text-white border border-red-500 shadow-sm hover:shadow-md hover:scale-105 transition-all"
                >
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" /></svg>
                  Kick
                </button>
                <button
                  onClick={() => handleRemovePlayer(playerUserIdStr)}
                  className="flex-1 w-full flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg text-[9px] sm:text-[10px] font-black tracking-widest uppercase bg-gradient-to-r from-orange-500 to-amber-500 text-white border border-orange-400 shadow-sm hover:shadow-md hover:scale-105 transition-all"
                >
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
                  Remove
                </button>
                {!isPlayerHost && (
                  <button
                    onClick={() => handlePromoteHost(playerUserIdStr)}
                    className="flex-1 w-full flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg text-[9px] sm:text-[10px] font-black tracking-widest uppercase bg-gradient-to-r from-amber-500 to-yellow-400 text-black border border-amber-400 shadow-sm hover:shadow-md hover:scale-105 transition-all"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" /></svg>
                    Co-host
                  </button>
                )}
              </div>
            </div>
          </>
        );
      })()}
    </div>
  );
}
