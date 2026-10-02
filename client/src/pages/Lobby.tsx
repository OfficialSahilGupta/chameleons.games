import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { io, Socket } from 'socket.io-client';
import { useAuthStore } from '../store/authStore';
import RoomSettingsModal from '../components/RoomSettingsModal';
import GameVersionPicker from '../components/GameVersionPicker';
import ModernGirgitPreview from '../components/ModernGirgitPreview';
import ModernGirgitLobbyModal from '../modern-girgit/ModernGirgitLobbyModal';
import SidebarMenu from '../components/SidebarMenu';
import { getAvatarUrl } from '../utils/avatar';
import UserMenu from '../components/UserMenu';
import { MODERN_GIRGIT_ENABLED } from '../config/features';


export default function Lobby() {
  const { user, token, logout } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [rooms, setRooms] = useState<any[]>([]);
  const [joinCode, setJoinCode] = useState('');
  
  // Filters
  const [filterJoinable, setFilterJoinable] = useState(false);
  const [filterCategory, setFilterCategory] = useState('');
  
  // UI States
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (location.state?.errorMsg) {
      setErrorMsg(location.state.errorMsg);
      window.history.replaceState({}, document.title);
    }

    if (!token || !user) {
      navigate('/');
      return;
    }

    const newSocket = io(import.meta.env.PROD ? "" : `http://${window.location.hostname}:4001`, { withCredentials: true, 
      auth: { token },
    });
    
    setSocket(newSocket);

    newSocket.on('connect_error', (err) => {
      setErrorMsg('Failed to connect to the game server. Retrying...');
      if (err.message.includes('Authentication error')) {
        logout();
        navigate('/');
      }
    });

    newSocket.on('rooms:update', (updatedRooms) => {
      setRooms(updatedRooms);
    });

    return () => {
      newSocket.disconnect();
    };
  }, [token, user, navigate, logout]);

  const [isVersionPickerOpen, setIsVersionPickerOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isGirgitPreviewOpen, setIsGirgitPreviewOpen] = useState(false);
  const [isGirgitLobbyOpen, setIsGirgitLobbyOpen] = useState(false);
  const [isCategoryDropdownOpen, setIsCategoryDropdownOpen] = useState(false);


  const createRoom = (settings: any) => {
    if (!socket) return;
    setErrorMsg('');
    socket.emit('rooms:create', settings, (response: any) => {
      if (response.success) {
        setIsCreateModalOpen(false);
        navigate(`/room/${response.roomCode}`);
      } else {
        setErrorMsg(response.message);
        setIsCreateModalOpen(false); // Close modal so they can see the error
      }
    });
  };

  const randomizeAvatar = () => {
    if (!socket || !user || !token) return;
    const seed = Math.random().toString(36).substring(7);
    socket.emit('user:updateAvatar', { seed }, (response: any) => {
      if (response.success) {
        useAuthStore.getState().setAuth(token, { ...user, avatarUrl: response.avatarUrl });
      }
    });
  };

  const joinRoom = (code: string) => {
    if (!code) return;
    
    // Check if the room exists
    const roomExists = rooms.some(r => r.code === code);
    if (!roomExists) {
      setErrorMsg(`Room with code "${code.toUpperCase()}" does not exist or is no longer active.`);
      return;
    }
    
    navigate(`/room/${code}`);
  };

  // Extract unique categories from active rooms for the filter
  const activeCategories = Array.from(new Set(rooms.flatMap(r => r.settings.enabledCategories)));

  const filteredRooms = rooms.filter(room => {
    if (room.settings.isPrivate) return false;
    if (filterJoinable && (room.status !== 'lobby' || room.players.length >= room.settings.maxPlayers)) return false;
    if (filterCategory && !room.settings.enabledCategories.includes(filterCategory)) return false;
    return true;
  });

  return (
    <div className="flex w-full h-[100dvh] bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white overflow-hidden relative font-sans pb-16 md:pb-0 md:pl-20 flex-col">
      <SidebarMenu />
      <style>{`
        @keyframes camouflage {
          0%   { filter: hue-rotate(0deg)   brightness(1);   }
          25%  { filter: hue-rotate(90deg)  brightness(1.2); }
          50%  { filter: hue-rotate(180deg) brightness(0.9); }
          75%  { filter: hue-rotate(270deg) brightness(1.1); }
          100% { filter: hue-rotate(360deg) brightness(1);   }
        }
        .animate-camouflage { animation: camouflage 20s infinite linear; }
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        .glass-panel {
          background: rgba(255,255,255,0.025);
          border: 1px solid rgba(255,255,255,0.05);
          backdrop-filter: blur(20px);
          -webkit-backdrop-filter: blur(20px);
          box-shadow: inset 0 1px 0 rgba(255,255,255,0.05), 0 0 40px rgba(0,0,0,0.5);
        }
      `}</style>

      {/* watermark chameleon eye */}
      <div className="absolute bottom-10 right-10 pointer-events-none" style={{ opacity: 0.04 }}>
        <svg width="400" height="400" viewBox="0 0 200 220" fill="none" className="md:animate-camouflage">
          <ellipse cx="74" cy="128" rx="17" ry="19" fill="#14532d"/>
          <ellipse cx="74" cy="128" rx="13" ry="15" fill="#166534"/>
          <ellipse cx="74" cy="128" rx="9" ry="11" fill="#15803d"/>
          <ellipse cx="74" cy="128" rx="3" ry="9" fill="#020a02"/>
          <ellipse cx="77" cy="123" rx="2.5" ry="3.5" fill="white" opacity="0.35"/>
        </svg>
      </div>

      {/* ── STUNNING LOBBY HEADER ── */}
      <header className="relative flex-none px-4 sm:px-6 md:px-12 py-4 flex justify-between items-center z-50 border-b border-white/5 bg-white/90 dark:bg-[#050505]/80 backdrop-blur-2xl shadow-[0_4px_30px_rgba(0,0,0,0.1)]">
        {/* Subtle Ambient Glow */}
        <div className="absolute inset-0 bg-gradient-to-r from-green-500/5 via-emerald-500/5 to-teal-500/5 pointer-events-none" />
        
        {/* Left: Branding & Connection Status */}
        <div className="flex items-center gap-4 sm:gap-8 z-10">
          <div className="flex items-center gap-3 cursor-pointer group" onClick={() => navigate('/')}>
            <div className="relative flex items-center justify-center w-10 h-10 bg-gradient-to-br from-green-400 to-emerald-600 rounded-xl shadow-[0_0_20px_rgba(34,197,94,0.3)] rotate-3 group-hover:rotate-6 transition-transform duration-300">
              <div className="absolute inset-0 bg-white/20 rounded-xl mix-blend-overlay"></div>
              <svg viewBox="0 0 100 100" className="w-[65%] h-[65%] text-white" fill="none" stroke="currentColor" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round">
                <path d="M 85,25 C 50,5 15,10 10,50 C 5,85 40,95 70,85 C 85,80 90,65 75,60 C 60,55 50,65 55,75 C 60,80 70,80 70,75"/>
                <path d="M 75,10 C 95,0 100,25 85,35 Z" fill="currentColor" stroke="none"/>
              </svg>
            </div>
            <div className="hidden sm:flex flex-col">
              <span className="font-display text-lg sm:text-xl tracking-[0.2em] text-slate-900 dark:text-white uppercase leading-none">
                CHAMELEONS
              </span>
              <span className="text-[10px] text-green-600 dark:text-green-400 font-bold tracking-widest uppercase mt-1 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></span>
                Secure Connection
              </span>
            </div>
          </div>
        </div>

        {/* Center: Frosted Glass LOBBY Badge */}
        <div className="absolute left-1/2 -translate-x-1/2 flex items-center z-10 pointer-events-none">
          <div className="relative px-5 sm:px-8 py-2 bg-slate-900/5 dark:bg-white/5 border border-slate-900/10 dark:border-white/10 rounded-full backdrop-blur-md shadow-inner flex items-center gap-3">
            <svg className="w-4 h-4 text-emerald-500 hidden sm:block" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
            <h1 className="font-display tracking-[0.3em] text-sm sm:text-lg uppercase text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 to-teal-500 dark:from-emerald-400 dark:to-teal-300 drop-shadow-sm font-bold">
              LOBBY
            </h1>
          </div>
        </div>

        {/* Right: Actions & Profile */}
        <div className="flex items-center gap-3 sm:gap-5 z-20">
          {user?.isAdmin && (
            <button 
              onClick={() => navigate('/admin')} 
              className="flex items-center gap-2 px-3 py-1.5 bg-purple-500/10 hover:bg-purple-500/20 text-purple-600 dark:text-purple-400 rounded-lg border border-purple-500/30 transition-all group"
            >
              <svg className="w-3.5 h-3.5 group-hover:rotate-90 transition-transform duration-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              <span className="text-[10px] font-black uppercase tracking-widest hidden lg:block">Admin</span>
            </button>
          )}
          
          <div className="pl-1 sm:pl-3 border-l border-slate-300 dark:border-white/10 flex items-center">
            <UserMenu />
          </div>
        </div>
      </header>

      {/* MAIN CONTENT AREA (Scrollable internally) */}
      <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar z-10 px-3 sm:px-6 md:px-12 py-4 md:py-8">
        <div className="max-w-7xl mx-auto flex flex-col lg:flex-row gap-6 lg:gap-8 items-start">

          {/* LEFT: Room list (first on all screens) */}
          <div className="flex-1 w-full flex flex-col gap-6">
            
            {errorMsg && (
              <div className="glass-panel border-red-500/30 text-red-300 px-6 py-4 rounded-xl flex justify-between items-center animate-[fade-up_0.25s_ease]">
                <span className="font-semibold text-sm tracking-wide">{errorMsg}</span>
                <button onClick={() => setErrorMsg('')} className="text-red-400 hover:text-slate-900 dark:text-white transition">&times;</button>
              </div>
            )}

            <div className="glass-panel rounded-2xl p-4 md:p-8 flex-1 min-h-[60vh] relative border dark:border-slate-700">
              <div className="sticky top-0 z-30 -mx-4 -mt-4 p-4 md:-mx-8 md:-mt-8 md:p-8 bg-white dark:bg-slate-900/95 backdrop-blur-xl border-b border-slate-200 dark:border-slate-700 rounded-t-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 md:mb-8 gap-4">
                <h2 className="text-2xl font-bold tracking-wider">ACTIVE ROOMS <span className="text-green-500 text-lg ml-2">({filteredRooms.length})</span></h2>
                
                <div className="flex flex-wrap gap-4 items-center">
                  {/* Custom Toggle Checkbox */}
                  <label className="relative flex items-center gap-3 cursor-pointer group">
                    <input 
                      type="checkbox" 
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10 m-0"
                      checked={filterJoinable} 
                      onChange={e => setFilterJoinable(e.target.checked)}
                    />
                    <div className={`w-10 h-5 rounded-full relative transition-colors duration-300 box-content ${filterJoinable ? 'bg-green-500/20 border border-green-500' : 'bg-slate-200 dark:bg-black/30 border border-slate-200 dark:border-white/10'}`}>
                      <div className={`absolute top-[1px] w-4 h-4 rounded-full transition-all duration-300 ${filterJoinable ? 'left-[21px] bg-green-400 shadow-[0_0_10px_rgba(74,222,128,1)]' : 'left-[1px] bg-gray-500'}`} />
                    </div>
                    <span className="text-xs font-bold tracking-widest uppercase text-slate-500 dark:text-gray-400 group-hover:text-slate-800 dark:group-hover:text-gray-200 transition">Joinable</span>
                  </label>

                  {/* Custom Glass Dropdown */}
                  <div className="relative group">
                    <button 
                      onClick={() => setIsCategoryDropdownOpen(!isCategoryDropdownOpen)}
                      className="flex items-center gap-2 bg-slate-200/50 dark:bg-black/20 border border-slate-200 dark:border-white/10 rounded-full px-5 py-2 text-xs font-bold tracking-widest text-slate-700 dark:text-gray-300 focus:outline-none focus:border-green-500 cursor-pointer hover:bg-slate-100 dark:hover:bg-white/5 transition min-w-[160px] justify-between"
                    >
                      <span>{filterCategory ? filterCategory.toUpperCase() : "ALL CATEGORIES"}</span>
                      <svg className={`w-3 h-3 text-slate-400 dark:text-gray-500 transition-transform ${isCategoryDropdownOpen ? 'rotate-180 text-green-400' : 'group-hover:text-green-400'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>

                    {isCategoryDropdownOpen && (
                      <>
                        <div className="fixed inset-0 z-10" onClick={() => setIsCategoryDropdownOpen(false)}></div>
                        <div className="absolute right-0 mt-2 w-full min-w-[180px] bg-slate-50 dark:bg-gray-900/95 backdrop-blur-xl border border-slate-200 dark:border-white/10 rounded-xl overflow-hidden z-20 shadow-[0_10px_40px_rgba(0,0,0,0.8)] animate-[fade-up_0.15s_ease-out]">
                          <div 
                            onClick={() => { setFilterCategory(""); setIsCategoryDropdownOpen(false); }}
                            className={`px-4 py-3 text-xs font-bold tracking-widest cursor-pointer transition-colors ${filterCategory === "" ? 'bg-green-500/20 text-green-400 border-l-2 border-green-500' : 'text-slate-700 dark:text-gray-300 hover:bg-slate-100 dark:hover:bg-white/5 border-l-2 border-transparent'}`}
                          >
                            ALL CATEGORIES
                          </div>
                          {activeCategories.map(cat => (
                            <div 
                              key={cat}
                              onClick={() => { setFilterCategory(cat); setIsCategoryDropdownOpen(false); }}
                              className={`px-4 py-3 text-xs font-bold tracking-widest cursor-pointer transition-colors ${filterCategory === cat ? 'bg-green-500/20 text-green-400 border-l-2 border-green-500' : 'text-slate-700 dark:text-gray-300 hover:bg-slate-100 dark:hover:bg-white/5 border-l-2 border-transparent'}`}
                            >
                              {cat.toUpperCase()}
                            </div>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
                {filteredRooms.length === 0 ? (
                  <div className="col-span-full text-center py-16 text-slate-400 dark:text-gray-500 font-light tracking-wide border border-dashed border-slate-200 dark:border-white/5 rounded-xl bg-slate-200 dark:bg-black/10">
                    {rooms.length === 0 ? "NO ROOMS AVAILABLE. BE THE FIRST TO CREATE ONE." : "NO ROOMS MATCH YOUR FILTERS."}
                  </div>
                ) : (
                  filteredRooms.map(room => (
                    <div key={room._id} className={`group relative rounded-xl p-4 md:p-5 border transition-all duration-300 flex flex-col justify-between h-40 overflow-hidden ${room.status === 'lobby' ? 'bg-slate-200/50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700 hover:border-green-500/50 hover:bg-green-500/10' : 'bg-red-500/10 dark:bg-red-500/10 border-red-500 shadow-[0_0_15px_rgba(239,68,68,0.2)] hover:bg-red-500/20 dark:hover:bg-red-500/20 hover:shadow-[0_0_25px_rgba(239,68,68,0.4)]'}`}>
                      {/* Top status bar */}
                      <div className="flex justify-between items-start mb-2 relative z-10">
                        <div className="flex items-center gap-2">
                          {room.settings.isPrivate && (
                            <svg className="w-3.5 h-3.5 text-slate-400 dark:text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                            </svg>
                          )}
                          <h3 className="font-bold text-lg text-slate-900 dark:text-white truncate max-w-[150px]">{room.name}</h3>
                        </div>
                        {room.status === 'lobby' ? (
                          <span className="text-[10px] px-2 py-1 rounded font-bold tracking-widest uppercase bg-green-500/10 text-green-400 border border-green-500/20">
                            WAITING
                          </span>
                        ) : (
                          <span className="flex items-center gap-1.5 text-[10px] px-2 py-1 rounded font-bold tracking-widest uppercase bg-red-500/10 text-red-400 border border-red-500/30 shadow-[0_0_10px_rgba(239,68,68,0.2)]">
                            <span className="relative flex h-2 w-2">
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                              <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
                            </span>
                            LIVE
                          </span>
                        )}
                      </div>
                      
                      <div className="text-xs text-slate-400 dark:text-gray-400 mb-4 z-10">
                        Host: <span className="text-slate-700 dark:text-gray-300">{room.hostId?.username || 'Unknown'}</span>
                      </div>

                      {/* Bottom action row */}
                      <div className="flex justify-between items-end mt-auto z-10">
                        <div className="flex flex-col">
                          <span className="text-[10px] text-slate-400 dark:text-gray-400 tracking-widest uppercase">Players</span>
                          <span className="font-mono text-lg text-slate-800 dark:text-gray-200">{room.players.length}<span className="text-gray-500 dark:text-gray-400">/{room.settings.maxPlayers}</span></span>
                        </div>
                        <button 
                          onClick={() => joinRoom(room.code)}
                          disabled={room.players.length >= room.settings.maxPlayers}
                          className="bg-green-600/20 hover:bg-green-500 text-green-400 hover:text-slate-900 dark:text-white border border-green-500/50 hover:border-green-500 disabled:bg-slate-200 dark:bg-black/30 disabled:border-slate-200 dark:border-white/5 disabled:text-gray-600 text-xs font-bold py-2 px-6 rounded-lg transition-all shadow-[0_0_15px_rgba(34,197,94,0)] hover:shadow-[0_0_20px_rgba(34,197,94,0.3)]"
                        >
                          JOIN
                        </button>
                      </div>

                      {/* Card background styling element */}
                      <div className={`absolute -bottom-8 -right-8 w-24 h-24 rounded-full blur-xl transition-colors pointer-events-none ${room.status === 'lobby' ? 'bg-green-500/5 group-hover:bg-green-500/10' : 'bg-red-500/15 group-hover:bg-red-500/30'}`} />
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* RIGHT SIDEBAR: PROFILE & ACTIONS — shown below rooms on mobile, sticky on desktop */}
          <div className="w-full lg:w-80 flex flex-col gap-4 lg:gap-6 shrink-0 lg:sticky lg:top-4">
            {/* Identity Card */}
            <div className="glass-panel rounded-2xl p-6 relative overflow-hidden group">
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-green-500 to-transparent opacity-50" />
              <div className="flex items-center gap-4 mb-2">
                <div className="relative cursor-pointer hover:scale-105 transition-transform" onClick={randomizeAvatar} title="Randomize Avatar">
                  <div className="w-14 h-14 rounded-full bg-white/80 dark:bg-black/40 border border-slate-200 dark:border-white/10 flex items-center justify-center overflow-hidden">
                    <img 
                      src={getAvatarUrl(user?.avatarUrl) || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.username}`} 
                      alt="avatar" 
                      className="w-12 h-12"
                    />
                  </div>
                  <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-slate-50 dark:bg-gray-900 rounded-full border border-slate-300 dark:border-gray-700 flex items-center justify-center group-hover:bg-green-900 group-hover:border-green-500 transition-colors">
                    <svg className="w-3 h-3 text-slate-500 dark:text-gray-400 group-hover:text-green-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21.5 2v6h-6M2.5 22v-6h6M2 11.5a10 10 0 0 1 18.8-4.3M22 12.5a10 10 0 0 1-18.8 4.2"/></svg>
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400 dark:text-gray-500 font-bold tracking-widest uppercase">Your Profile</div>
                  <div className="text-xl font-black tracking-wide text-slate-900 dark:text-white">{user?.username}</div>
                </div>
              </div>
            </div>

            {/* Host a Game */}
            <div className="relative rounded-2xl p-6 overflow-hidden border border-green-500/30 bg-gradient-to-br from-green-500/10 via-emerald-500/5 to-transparent shadow-[0_0_30px_rgba(34,197,94,0.15)]">
              {/* Top glow line */}
              <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-green-400 to-transparent opacity-70" />
              <div className="flex items-center gap-2 mb-4">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-green-500"></span>
                </span>
                <h3 className="text-[10px] text-green-400 font-black tracking-widest uppercase">Host a Game</h3>
              </div>
              <p className="text-xs text-slate-500 dark:text-gray-400 mb-5 leading-relaxed">Create your own room, set the rules, and invite friends to play.</p>
              <button 
                onClick={() => setIsVersionPickerOpen(true)}
                className="w-full bg-green-500 hover:bg-green-400 text-black font-black py-4 px-4 rounded-xl transition-all shadow-[0_0_25px_rgba(34,197,94,0.4)] hover:shadow-[0_0_40px_rgba(74,222,128,0.6)] hover:scale-[1.03] active:scale-[0.98] flex items-center justify-center gap-3 text-sm tracking-widest uppercase"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4"/></svg>
                <span>Create Room</span>
              </button>
            </div>

            {/* Infiltrate Room */}
            <div className="glass-panel rounded-2xl p-6">
              <h3 className="text-xs text-slate-600 dark:text-gray-300 font-bold tracking-widest uppercase mb-4">Join Private Room</h3>
              <form 
                onSubmit={(e) => { e.preventDefault(); joinRoom(joinCode); }}
                className="flex flex-col gap-3"
              >
                <div className="relative">
                  <input 
                    type="text" 
                    placeholder="ENTER CODE (e.g. magenta-gecko)" 
                    value={joinCode}
                    onChange={e => setJoinCode(e.target.value.toLowerCase())}
                    maxLength={25}
                    className="w-full p-4 rounded-xl bg-white/80 dark:bg-slate-800/60 border border-slate-200 dark:border-white/20 focus:outline-none focus:border-green-500 focus:bg-slate-100 dark:focus:bg-slate-800/80 text-center font-mono text-lg tracking-[0.1em] sm:tracking-[0.2em] text-slate-900 dark:text-white transition-colors lowercase placeholder:text-slate-400 dark:placeholder:text-slate-400 placeholder:text-xs placeholder:tracking-widest"
                  />
                  <div className="absolute inset-0 rounded-xl pointer-events-none border border-green-500/0 peer-focus:border-green-500/50 peer-focus:shadow-[inset_0_0_15px_rgba(34,197,94,0.1)] transition-all" />
                </div>
                <button 
                  type="submit"
                  disabled={joinCode.length < 5}
                  className="w-full border border-slate-300 dark:border-white/20 hover:border-white/50 hover:bg-slate-100 dark:hover:bg-white/5 disabled:opacity-50 disabled:hover:border-slate-300 dark:border-white/20 disabled:hover:bg-transparent font-bold tracking-widest py-3 px-4 rounded-xl transition-all text-sm uppercase"
                >
                  Join Room
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>

      <RoomSettingsModal 
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSave={createRoom}
        isCreateMode={true}
        initialSettings={{ name: `${user?.username}'s Room` }}
      />

      <GameVersionPicker
        isOpen={isVersionPickerOpen}
        onClose={() => setIsVersionPickerOpen(false)}
        onSelectClassic={() => {
          setIsVersionPickerOpen(false);
          setIsCreateModalOpen(true);
        }}
        onSelectModernGirgit={() => {
          setIsVersionPickerOpen(false);
          if (MODERN_GIRGIT_ENABLED) {
            setIsGirgitLobbyOpen(true);
          } else {
            setIsGirgitPreviewOpen(true);
          }
        }}
      />

      <ModernGirgitPreview
        isOpen={isGirgitPreviewOpen}
        onClose={() => {
          setIsGirgitPreviewOpen(false);
          setIsVersionPickerOpen(true);
        }}
        onCreateRoom={MODERN_GIRGIT_ENABLED ? () => {
          setIsGirgitPreviewOpen(false);
          setIsGirgitLobbyOpen(true);
        } : undefined}
      />

      {/* Modern Girgit lobby create modal — only mounted when flag is on */}
      {MODERN_GIRGIT_ENABLED && (
        <ModernGirgitLobbyModal
          isOpen={isGirgitLobbyOpen}
          onClose={() => {
            setIsGirgitLobbyOpen(false);
            setIsVersionPickerOpen(true);
          }}
          onCreateRoom={createRoom}
          defaultName={user ? `${user.username}'s Girgit Room` : 'Girgit Room'}
        />
      )}
    </div>
  );
}

