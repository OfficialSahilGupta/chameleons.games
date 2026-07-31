import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import PageLayout from '../components/PageLayout';
import { useAuthStore } from '../store/authStore';
import { getAvatarUrl } from '../utils/avatar';

export default function Profile() {
  const { user, token, updateUser } = useAuthStore();
  const navigate = useNavigate();

  const [friends, setFriends] = useState<any[]>([]);
  const [requests, setRequests] = useState<any[]>([]);
  const [friendInput, setFriendInput] = useState('');
  const [friendError, setFriendError] = useState('');
  const [friendSuccess, setFriendSuccess] = useState('');
  const [friendToRemove, setFriendToRemove] = useState<any>(null);
  
  const [uploading, setUploading] = useState(false);
  const [avatarError, setAvatarError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const showAvatarError = (msg: string) => {
    setAvatarError(msg);
    setTimeout(() => setAvatarError(''), 4000);
  };

  // Preferences State
  const [sfx, setSfx] = useState(true);
  const [music, setMusic] = useState(true);
  const [animations, setAnimations] = useState(true);
  const [isLightMode, setIsLightMode] = useState(() => {
    return localStorage.getItem('theme') === 'light';
  });

  const toggleTheme = () => {
    const newValue = !isLightMode;
    setIsLightMode(newValue);
    if (newValue) {
      localStorage.setItem('theme', 'light');
      document.documentElement.classList.remove('dark');
    } else {
      localStorage.setItem('theme', 'dark');
      document.documentElement.classList.add('dark');
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawFile = e.target.files?.[0];
    if (!rawFile || !token) return;

    if (rawFile.size > 5 * 1024 * 1024) {
      showAvatarError('File is too large! Maximum size is 5MB.');
      return;
    }

    setUploading(true);
    try {
      const { compressImage } = await import('../utils/imageCompression');
      const blob = await compressImage(rawFile, 400, 400, 0.6);

      const formData = new FormData();
      formData.append('avatar', blob, rawFile.name.replace(/\.[^/.]+$/, "") + ".jpg");
      
      const base = import.meta.env.PROD ? '' : `http://${window.location.hostname}:4001`;
      const res = await fetch(`${base}/api/user/avatar`, { credentials: 'include', 
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData
      });
      
      if (res.ok) {
        const data = await res.json();
        updateUser({ avatarUrl: data.avatarUrl });
      } else {
        showAvatarError('Failed to upload avatar');
      }
    } catch (err) {
      console.error(err);
      showAvatarError('Error uploading avatar');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleAvatarRemove = async () => {
    if (!token) return;
    setUploading(true);
    try {
      const base = import.meta.env.PROD ? '' : `http://${window.location.hostname}:4001`;
      const res = await fetch(`${base}/api/user/avatar`, { credentials: 'include', 
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (res.ok) {
        updateUser({ avatarUrl: '' });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setUploading(false);
    }
  };

  const fetchFriends = async () => {
    if (!token) return;
    try {
      const base = import.meta.env.PROD ? '' : `http://${window.location.hostname}:4001`;
      const res = await fetch(`${base}/api/user/friends`, { credentials: 'include', 
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setFriends(data.friends || []);
        setRequests(data.friendRequests || []);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (token) {
      fetchFriends();
    }
  }, [token]);

  const handleSendRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setFriendError('');
    setFriendSuccess('');
    if (!friendInput.trim()) return;

    try {
      const base = import.meta.env.PROD ? '' : `http://${window.location.hostname}:4001`;
      const res = await fetch(`${base}/api/user/friends/request`, { credentials: 'include', 
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ targetUsername: friendInput.trim() })
      });
      const data = await res.json();
      if (res.ok) {
        setFriendSuccess('Request sent!');
        setFriendInput('');
      } else {
        setFriendError(data.message || 'Failed to send request');
      }
    } catch (err) {
      setFriendError('Server error');
    }
  };

  const handleRespondRequest = async (senderId: string, action: 'accept' | 'reject') => {
    try {
      const base = import.meta.env.PROD ? '' : `http://${window.location.hostname}:4001`;
      const res = await fetch(`${base}/api/user/friends/${action}`, { credentials: 'include', 
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ senderId })
      });
      if (res.ok) {
        fetchFriends(); // Refresh list
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!token) {
      navigate('/login');
    }
  }, [token, navigate]);

  if (!user) return null;

  const isGuest = user.isGuest;
  // Use real stats if available, otherwise fallback to defaults
  const gamesPlayed = user.stats?.gamesPlayed || 0;
  const gamesWon = user.stats?.gamesWon || 0;
  const chameleonWins = user.leaderboard?.asChameleon?.wins || 0;
  const agentWins = user.leaderboard?.asVillager?.wins || 0;

  return (
    <PageLayout title="Profile" fullWidth>
      <div className="flex flex-col lg:flex-row gap-8 pb-12 pt-4 max-w-[1400px] mx-auto w-full">
          
          {/* LEFT SIDEBAR: PROFILE & NETWORK */}
          <div className="w-full lg:w-[340px] shrink-0 space-y-8">
            
            {/* PROFILE CARD */}
            <div className="relative group">
              <div className="absolute inset-0 bg-gradient-to-br from-green-500/10 via-emerald-500/5 to-transparent rounded-3xl blur-xl transition-all duration-500 group-hover:bg-green-500/20 pointer-events-none" />
              <div className="relative glass-card border border-slate-200/60 dark:border-white/10 rounded-3xl p-6 lg:p-8 flex flex-col items-center text-center bg-white/50 dark:bg-slate-900/50 backdrop-blur-xl shadow-sm overflow-hidden">
                
                {/* Background ambient elements */}
                <div className="absolute top-0 right-0 w-24 h-24 lg:w-32 lg:h-32 bg-green-500/10 rounded-full blur-[40px] pointer-events-none" />
                <div className="absolute bottom-0 left-0 w-24 h-24 lg:w-32 lg:h-32 bg-blue-500/10 rounded-full blur-[40px] pointer-events-none" />

                <div className="relative mb-4 lg:mb-6">
                  <div 
                    className={`group w-20 h-20 lg:w-32 lg:h-32 rounded-full border-4 border-white dark:border-slate-800 shadow-[0_0_20px_rgba(0,0,0,0.1)] dark:shadow-[0_0_20px_rgba(255,255,255,0.05)] bg-slate-100 dark:bg-slate-800 z-10 relative transition-all ${!isGuest ? 'cursor-pointer' : ''}`}
                    onClick={() => !isGuest && fileInputRef.current?.click()}
                  >
                    <div className="w-full h-full rounded-full overflow-hidden relative">
                      <img src={getAvatarUrl(user.avatarUrl) || `https://api.dicebear.com/7.x/notionists/svg?seed=${user.username}&backgroundColor=e2e8f0`} alt={user.username} className="w-full h-full object-cover" />
                      {!isGuest && (
                        <div className="absolute inset-0 bg-slate-200/80 dark:bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center">
                          <span className="text-xs font-bold text-slate-900 dark:text-white uppercase">Change</span>
                        </div>
                      )}
                    </div>

                    {!isGuest && (
                      <>
                        <div className="absolute bottom-0 right-0 bg-indigo-500 text-white p-1.5 lg:p-2 rounded-full shadow-lg border-2 border-white dark:border-slate-800 hover:bg-indigo-600 transition-colors z-20">
                          <svg className="w-4 h-4 lg:w-5 lg:h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                          </svg>
                        </div>

                        {user.avatarUrl && (
                          <button 
                            onClick={(e) => { e.stopPropagation(); handleAvatarRemove(); }} 
                            disabled={uploading}
                            className="absolute top-0 right-0 bg-slate-200 dark:bg-slate-700 text-red-500 p-1 lg:p-1.5 rounded-full shadow-lg border-2 border-white dark:border-slate-800 hover:bg-red-500 hover:text-white transition-colors z-20"
                            title="Remove Avatar"
                          >
                            <svg className="w-3 h-3 lg:w-4 lg:h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          </button>
                        )}
                      </>
                    )}
                  </div>

                  {!isGuest && (
                    <input 
                      type="file" 
                      accept="image/*" 
                      ref={fileInputRef} 
                      onChange={handleAvatarUpload} 
                      className="hidden" 
                    />
                  )}
                  {/* Status indicator */}
                  {/* <div className="absolute bottom-0.5 right-0.5 lg:bottom-2 lg:right-2 w-4 h-4 lg:w-6 lg:h-6 bg-green-500 border-2 lg:border-4 border-white dark:border-slate-900 rounded-full z-20 shadow-sm transition-all" title="Online" /> */}
                </div>

                {avatarError && (
                  <div className="mb-4 px-4 py-2 bg-red-500/10 border border-red-500/20 rounded-xl flex items-center gap-2 animate-[pulse_2s_ease-in-out_infinite]">
                    <svg className="w-4 h-4 text-red-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                    <span className="text-xs font-semibold text-red-400">{avatarError}</span>
                  </div>
                )}

                <div className="z-10 w-full flex flex-col items-center">
                  <h2 className="text-2xl lg:text-3xl font-black text-slate-900 dark:text-white drop-shadow-sm tracking-tight truncate max-w-full mb-2 lg:mb-3">
                    {user.username}
                  </h2>
                  <div className="flex justify-center mb-4">
                    {isGuest ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-200 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-widest shadow-inner">
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
                        Guest
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-green-100 dark:bg-green-900/30 border border-green-300 dark:border-green-500/30 text-xs font-bold text-green-700 dark:text-green-400 uppercase tracking-widest shadow-inner">
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                        Registered
                      </span>
                    )}
                  </div>

                  <div className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-6 font-mono bg-slate-100 dark:bg-slate-800/50 px-3 py-1 rounded-lg border border-slate-200 dark:border-white/5 inline-block">
                    ID: {user._id?.substring(0, 8) || 'N/A'}
                  </div>

                  {isGuest && (
                    <div className="w-full bg-gradient-to-br from-red-500/10 to-orange-500/10 border border-red-500/20 rounded-2xl p-5 flex flex-col items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center shrink-0">
                        <svg className="w-5 h-5 text-red-600 dark:text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                      </div>
                      <h4 className="text-red-700 dark:text-red-400 font-bold text-sm">Account Unsecured</h4>
                      <p className="text-slate-600 dark:text-slate-400 text-xs leading-relaxed px-2">Guest accounts are temporary. Secure your alias to save your stats and progress.</p>
                      <button onClick={() => navigate('/login')} className="w-full mt-2 bg-red-500 hover:bg-red-600 text-white text-xs font-bold uppercase tracking-widest px-5 py-3 rounded-xl transition-all shadow-[0_4px_15px_rgba(239,68,68,0.25)] hover:shadow-[0_4px_20px_rgba(239,68,68,0.4)] hover:-translate-y-0.5 active:scale-95">
                        Secure Account
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* FRIENDS SECTION */}
            {!isGuest && (
              <div>
                <div className="flex items-center gap-3 mb-4 px-2">
                  <svg className="w-5 h-5 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
                  <h3 className="font-black text-slate-900 dark:text-white text-lg tracking-wide uppercase">Network</h3>
                </div>

                <div className="space-y-6">
                  {/* Add Friend */}
                  <div className="glass-card border border-slate-200 dark:border-white/5 bg-white/40 dark:bg-slate-900/40 rounded-3xl p-5">
                    <form onSubmit={handleSendRequest} className="flex gap-2">
                      <input 
                        type="text" 
                        value={friendInput}
                        onChange={(e) => setFriendInput(e.target.value)}
                        placeholder="Add Friend (username)" 
                        className="flex-1 min-w-0 bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-white/10 rounded-xl py-3 px-4 text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
                      />
                      <button type="submit" className="shrink-0 bg-indigo-500 hover:bg-indigo-600 text-white text-xs font-bold px-4 rounded-xl transition-colors flex items-center justify-center gap-1.5 shadow-sm">
                        <span className="hidden sm:inline">Send Request</span>
                        <span className="inline sm:hidden">Send</span>
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" /></svg>
                      </button>
                    </form>
                    {friendError && <p className="text-red-500 text-xs mt-2 font-semibold text-center">{friendError}</p>}
                    {friendSuccess && <p className="text-green-500 text-xs mt-2 font-semibold text-center">{friendSuccess}</p>}
                  </div>

                  {/* Incoming Requests */}
                  {requests.length > 0 && (
                    <div className="glass-card border border-indigo-500/30 bg-indigo-500/5 rounded-3xl p-5 relative overflow-hidden">
                      <h4 className="font-bold text-indigo-900 dark:text-indigo-400 mb-3 text-sm flex items-center gap-2">
                        <span className="relative flex h-2.5 w-2.5">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-indigo-500"></span>
                        </span>
                        Pending Requests ({requests.length})
                      </h4>
                      <div className="space-y-2">
                        {requests.map((req, i) => (
                          <div key={i} className="flex items-center justify-between p-2.5 rounded-xl bg-white/60 dark:bg-slate-800 border border-indigo-500/20">
                            <div className="flex items-center gap-3">
                              <img src={getAvatarUrl(req.avatarUrl) || `https://api.dicebear.com/7.x/notionists/svg?seed=${req.username}`} className="w-8 h-8 rounded-full" alt={req.username} />
                              <div className="font-bold text-sm text-slate-900 dark:text-white truncate max-w-[80px]">{req.username}</div>
                            </div>
                            <div className="flex gap-1.5 shrink-0">
                              <button onClick={() => handleRespondRequest(req._id, 'accept')} className="p-1.5 bg-green-500 hover:bg-green-600 text-white rounded-lg transition-colors shadow-sm">
                                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                              </button>
                              <button onClick={() => handleRespondRequest(req._id, 'reject')} className="p-1.5 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors shadow-sm">
                                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Friends List */}
                  <div className="glass-card border border-slate-200 dark:border-white/5 bg-white/40 dark:bg-slate-900/40 rounded-3xl p-5">
                    <h4 className="font-bold text-slate-900 dark:text-white mb-3 text-sm">Friends List ({friends.length})</h4>
                    <div className="space-y-2 max-h-[300px] overflow-y-auto no-scrollbar pr-1">
                      {friends.length === 0 ? (
                        <p className="text-xs text-slate-500 dark:text-gray-400 text-center py-4 bg-slate-50 dark:bg-slate-800/30 rounded-xl border border-slate-100 dark:border-white/5">You have no friends yet.</p>
                      ) : (
                        friends.map((friend, i) => (
                          <div key={i} className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-white/5 hover:bg-slate-100 dark:hover:bg-slate-700/50 transition-colors group">
                            <img src={getAvatarUrl(friend.avatarUrl) || `https://api.dicebear.com/7.x/notionists/svg?seed=${friend.username}`} className="w-8 h-8 rounded-full" alt={friend.username} />
                            <div className="font-bold text-sm text-slate-900 dark:text-white truncate flex-1">{friend.username}</div>
                            <button
                              onClick={() => setFriendToRemove(friend)}
                              className="opacity-0 group-hover:opacity-100 transition-opacity px-2.5 py-1 text-xs font-bold text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-800/40"
                              title="Remove friend"
                            >
                              Unfriend
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                </div>
              </div>
            )}
          </div>

          {/* RIGHT MAIN CONTENT */}
          <div className="flex-1 space-y-12 min-w-0">

          {!isGuest && (
            <>
              {/* STATS GRID */}
              <div>
                <div className="flex items-center gap-3 mb-6">
                  <svg className="w-5 h-5 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
                  <h3 className="font-black text-slate-900 dark:text-white text-xl tracking-wide uppercase">Player Stats</h3>
                </div>
                
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6 perspective-[1200px]">
                  {[
                    { num: gamesPlayed, title: 'Matches', desc: 'Total games played', color: '#22c55e', delay: 0 },
                    { num: chameleonWins, title: 'Chameleon Wins', desc: 'Wins as Chameleon', color: '#ec4899', delay: 0.1 },
                    { num: agentWins, title: 'Agent Wins', desc: 'Wins as Agent', color: '#3b82f6', delay: 0.2 },
                    { num: gamesWon, title: 'Total Wins', desc: 'Overall victories', color: '#eab308', delay: 0.3 }
                  ].map((stat, i) => (
                    <div key={i} className="relative group p-5 sm:p-6 rounded-3xl glass-card border border-slate-200/60 dark:border-white/10 hover:shadow-[0_8px_30px_rgba(34,197,94,0.12)] bg-white/40 dark:bg-slate-900/40 backdrop-blur-md transition-all duration-300 hover:-translate-y-1">
                      <h3 className="text-3xl sm:text-4xl font-black mb-1 drop-shadow-sm" style={{ color: stat.color }}>{stat.num}</h3>
                      <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white mb-0.5">{stat.title}</h4>
                      <p className="text-[10px] sm:text-xs text-slate-500 dark:text-gray-400 uppercase tracking-wider font-semibold">{stat.desc}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="w-full h-px bg-slate-200 dark:bg-slate-800 my-8"></div>

              {/* RECENT ACTIVITY & ACHIEVEMENTS */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                
                {/* Recent Operations (Match History Mock) */}
                <div>
                  <div className="flex items-center gap-3 mb-6">
                    <svg className="w-5 h-5 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                    <h3 className="font-black text-slate-900 dark:text-white text-xl tracking-wide uppercase">Recent Matches</h3>
                  </div>
                  <div className="space-y-4">
                    {[
                      { role: 'Agent', result: 'Victory', word: 'Casino', time: '2h ago', bg: 'bg-green-500/10', border: 'border-green-500/20', text: 'text-green-500' },
                      { role: 'Chameleon', result: 'Escaped', word: '???', time: '5h ago', bg: 'bg-pink-500/10', border: 'border-pink-500/20', text: 'text-pink-500' },
                      { role: 'Agent', result: 'Defeat', word: 'Astronaut', time: '1d ago', bg: 'bg-red-500/10', border: 'border-red-500/20', text: 'text-red-500' }
                    ].map((match, i) => (
                      <div key={i} className="flex items-center justify-between p-4 rounded-2xl glass-card border border-slate-200 dark:border-white/5 bg-white/40 dark:bg-slate-900/40">
                        <div className="flex items-center gap-4">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${match.bg} ${match.border} border`}>
                            {match.role === 'Chameleon' ? (
                              <svg className={`w-5 h-5 ${match.text}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
                            ) : (
                              <svg className={`w-5 h-5 ${match.text}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                            )}
                          </div>
                          <div>
                            <h4 className="font-bold text-slate-900 dark:text-white text-sm">{match.result} <span className="text-slate-400 font-medium">as {match.role}</span></h4>
                            <p className="text-xs text-slate-500 dark:text-gray-400 mt-0.5 font-mono">Secret: {match.word}</p>
                          </div>
                        </div>
                        <div className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase">{match.time}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Achievements Mock */}
                <div>
                  <div className="flex items-center gap-3 mb-6">
                    <svg className="w-5 h-5 text-yellow-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" /></svg>
                    <h3 className="font-black text-slate-900 dark:text-white text-xl tracking-wide uppercase">Service Medals</h3>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    {[
                      { 
                        title: 'Master of Disguise', 
                        desc: 'Won 10 games as Chameleon.', 
                        icon: <svg className="w-8 h-8 text-yellow-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>, 
                        active: chameleonWins >= 10 
                      },
                      { 
                        title: 'Eagle Eye', 
                        desc: 'Voted correctly 5 times in a row.', 
                        icon: <svg className="w-8 h-8 text-blue-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/><path d="M2 12h20"/></svg>, 
                        active: true 
                      },
                      { 
                        title: 'Smooth Talker', 
                        desc: 'Escaped without a single vote.', 
                        icon: <svg className="w-8 h-8 text-purple-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><line x1="9" y1="10" x2="15" y2="10"/><line x1="9" y1="14" x2="15" y2="14"/></svg>, 
                        active: false 
                      },
                      { 
                        title: 'Veteran', 
                        desc: 'Played 50+ matches.', 
                        icon: <svg className="w-8 h-8 text-green-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>, 
                        active: gamesPlayed >= 50 
                      }
                    ].map((badge, i) => (
                      <div key={i} className={`p-4 rounded-2xl border transition-all ${badge.active ? 'border-yellow-500/30 bg-yellow-500/5 shadow-[0_0_15px_rgba(234,179,8,0.1)]' : 'border-slate-200 dark:border-white/5 bg-slate-50 dark:bg-slate-800/50 opacity-60 grayscale'}`}>
                        <div className="mb-3">{badge.icon}</div>
                        <h4 className={`font-bold text-sm mb-1 ${badge.active ? 'text-slate-900 dark:text-white' : 'text-slate-500 dark:text-gray-400'}`}>{badge.title}</h4>
                        <p className="text-[10px] text-slate-500 dark:text-gray-500 leading-snug">{badge.desc}</p>
                      </div>
                    ))}
                  </div>
                </div>

              </div>

              <div className="w-full h-px bg-slate-200 dark:bg-slate-800 my-8 opacity-50"></div>
            </>
          )}

          {/* APP SETTINGS */}
          <div>
            <div className="flex items-center gap-3 mb-6">
              <svg className="w-5 h-5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
              <h3 className="font-black text-slate-900 dark:text-white text-xl tracking-wide uppercase">Preferences</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex items-center justify-between p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-900/50 backdrop-blur-sm">
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-base tracking-wide">Light Mode</h3>
                  <p className="text-xs text-slate-500 dark:text-gray-400 mt-0.5">Switch to a bright, daytime aesthetic</p>
                </div>
                <button 
                  onClick={toggleTheme} 
                  className={`w-12 h-6 rounded-full transition-colors relative ${isLightMode ? 'bg-green-500 shadow-[0_0_15px_rgba(34,197,94,0.3)]' : 'bg-slate-300 dark:bg-gray-700'}`}
                >
                  <div className={`w-4 h-4 rounded-full bg-white absolute top-1 transition-transform ${isLightMode ? 'translate-x-7' : 'translate-x-1'}`} />
                </button>
              </div>

              <div className="flex items-center justify-between p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-900/50 backdrop-blur-sm">
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-base tracking-wide">Sound Effects</h3>
                  <p className="text-xs text-slate-500 dark:text-gray-400 mt-0.5">UI clicks and game alerts</p>
                </div>
                <button 
                  onClick={() => setSfx(!sfx)} 
                  className={`w-12 h-6 rounded-full transition-colors relative ${sfx ? 'bg-green-500 shadow-[0_0_15px_rgba(34,197,94,0.3)]' : 'bg-slate-300 dark:bg-gray-700'}`}
                >
                  <div className={`w-4 h-4 rounded-full bg-white absolute top-1 transition-transform ${sfx ? 'translate-x-7' : 'translate-x-1'}`} />
                </button>
              </div>

              <div className="flex items-center justify-between p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-900/50 backdrop-blur-sm">
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-base tracking-wide">Music</h3>
                  <p className="text-xs text-slate-500 dark:text-gray-400 mt-0.5">Background ambiance</p>
                </div>
                <button 
                  onClick={() => setMusic(!music)} 
                  className={`w-12 h-6 rounded-full transition-colors relative ${music ? 'bg-green-500 shadow-[0_0_15px_rgba(34,197,94,0.3)]' : 'bg-slate-300 dark:bg-gray-700'}`}
                >
                  <div className={`w-4 h-4 rounded-full bg-white absolute top-1 transition-transform ${music ? 'translate-x-7' : 'translate-x-1'}`} />
                </button>
              </div>

              <div className="flex items-center justify-between p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-900/50 backdrop-blur-sm">
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-base tracking-wide">Animations</h3>
                  <p className="text-xs text-slate-500 dark:text-gray-400 mt-0.5">Smooth visual transitions</p>
                </div>
                <button 
                  onClick={() => setAnimations(!animations)} 
                  className={`w-12 h-6 rounded-full transition-colors relative ${animations ? 'bg-green-500 shadow-[0_0_15px_rgba(34,197,94,0.3)]' : 'bg-slate-300 dark:bg-gray-700'}`}
                >
                  <div className={`w-4 h-4 rounded-full bg-white absolute top-1 transition-transform ${animations ? 'translate-x-7' : 'translate-x-1'}`} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Unfriend Confirmation Modal */}
      {friendToRemove && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 w-full max-w-sm border border-slate-200 dark:border-white/10 shadow-2xl transform transition-all">
            <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Remove Friend?</h3>
            <p className="text-slate-600 dark:text-slate-400 text-sm mb-6">
              Are you sure you want to remove <span className="font-bold text-slate-900 dark:text-white">{friendToRemove.username}</span> from your friends list? They will no longer be able to message you directly.
            </p>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setFriendToRemove(null)}
                className="flex-1 py-2.5 px-4 rounded-xl font-bold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={async () => {
                  const base = import.meta.env.PROD ? '' : `http://${window.location.hostname}:4001`;
                  try {
                    const res = await fetch(`${base}/api/user/friends/remove`, { credentials: 'include', 
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                      body: JSON.stringify({ friendId: friendToRemove._id })
                    });
                    if (res.ok) {
                      fetchFriends();
                      setFriendToRemove(null);
                    }
                  } catch (e) { console.error(e); }
                }}
                className="flex-1 py-2.5 px-4 rounded-xl font-bold text-white bg-red-500 hover:bg-red-600 shadow-[0_4px_12px_rgba(239,68,68,0.3)] transition-all"
              >
                Remove
              </button>
            </div>
          </div>
        </div>
      )}

    </PageLayout>
  );
}
