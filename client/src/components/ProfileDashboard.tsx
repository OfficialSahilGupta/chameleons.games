import { useState, useRef, useEffect } from 'react';
import { useAuthStore } from '../store/authStore';
import { useNavigate } from 'react-router-dom';

export default function ProfileDashboard() {
  const { user, token, updateUser, logout } = useAuthStore();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const showError = (msg: string) => {
    setErrorMsg(msg);
    setTimeout(() => setErrorMsg(null), 3500);
  };

  useEffect(() => {
    if (token) {
      fetch((import.meta.env.PROD ? '' : `http://${window.location.hostname}:4001`) + '/api/user/profile', {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      .then(res => res.json())
      .then(data => {
        if (!data.message) {
          updateUser(data);
        }
      })
      .catch(console.error);
    }
  }, [token, updateUser]);

  if (!user) return null;

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !token) return;

    if (file.size > 5 * 1024 * 1024) {
      showError('File is too large! Maximum size is 5MB.');
      return;
    }

    const formData = new FormData();
    formData.append('avatar', file);

    setUploading(true);
    try {
      const res = await fetch((import.meta.env.PROD ? '' : `http://${window.location.hostname}:4001`) + '/api/user/avatar', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData
      });
      
      if (res.status === 413) {
        showError('File is too large! Maximum size is 5MB.');
        return;
      }

      const contentType = res.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        showError('Server returned an unexpected response. File might be too large.');
        return;
      }

      const data = await res.json();
      if (res.ok) {
        updateUser({ avatarUrl: data.avatarUrl });
      } else {
        showError(data.message || 'Failed to upload avatar');
      }
    } catch {
      showError('Network error - check if your image is too large');
    } finally {
      setUploading(false);
    }
  };

  const handleAvatarRemove = async () => {
    if (!token) return;
    setUploading(true);
    try {
      const res = await fetch((import.meta.env.PROD ? '' : `http://${window.location.hostname}:4001`) + '/api/user/avatar', {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        updateUser({ avatarUrl: undefined });
      } else {
        const data = await res.json();
        showError(data.message || 'Failed to remove avatar');
      }
    } catch {
      showError('Network error');
    } finally {
      setUploading(false);
    }
  };

  // Avatar Image URL logic (append host if running locally)
  let displayAvatar = user.avatarUrl;
  if (displayAvatar && !displayAvatar.startsWith('http')) {
    displayAvatar = (import.meta.env.PROD ? '' : `http://${window.location.hostname}:4001`) + displayAvatar;
  }

  return (
    <div className="fade-up flex flex-col gap-6 w-full text-center items-center">
      <div>
        <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
          Welcome back, {user.username}!
        </h2>
        <p className="text-slate-400 dark:text-gray-500 text-sm mt-1">Ready for your next mission?</p>
      </div>

      {errorMsg && (
        <div className="w-full p-3 bg-red-500/10 border border-red-500/20 rounded-xl flex items-center gap-3 animate-[pulse_2s_ease-in-out_infinite]">
          <svg className="w-5 h-5 text-red-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <span className="text-sm font-semibold text-red-400 text-left">{errorMsg}</span>
        </div>
      )}

      {/* Avatar Section (Only for registered users) */}
      {!user.isGuest && (
        <>
          <div className="relative group">
            <div className="w-24 h-24 rounded-full border-2 border-green-500/30 overflow-hidden bg-white/80 dark:bg-slate-200 dark:bg-black/40 flex items-center justify-center relative">
              {displayAvatar ? (
                <img src={displayAvatar} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                <svg className="w-12 h-12 text-slate-400 dark:text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              )}
              
              <div className="absolute inset-0 bg-slate-200 dark:bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-1">
                <button 
                  onClick={() => fileInputRef.current?.click()} 
                  disabled={uploading}
                  className="text-[10px] font-bold text-slate-900 dark:text-white hover:text-green-400 uppercase"
                >
                  Upload
                </button>
                {user.avatarUrl && (
                  <button 
                    onClick={handleAvatarRemove} 
                    disabled={uploading}
                    className="text-[10px] font-bold text-slate-900 dark:text-white hover:text-red-400 uppercase"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>
            <input 
              type="file" 
              accept="image/*" 
              ref={fileInputRef} 
              onChange={handleAvatarUpload} 
              className="hidden" 
            />
          </div>

          {/* Stats Section */}
          <div className="w-full bg-slate-200/50 dark:bg-slate-200 dark:bg-black/20 border border-slate-200 dark:border-white/5 rounded-xl p-4 grid grid-cols-2 gap-4">
            <div className="flex flex-col">
              <span className="text-[10px] font-bold text-slate-400 dark:text-gray-500 uppercase tracking-widest">Games Played</span>
              <span className="text-xl font-black text-slate-900 dark:text-white">{user.stats?.gamesPlayed || 0}</span>
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] font-bold text-slate-400 dark:text-gray-500 uppercase tracking-widest">Wins</span>
              <span className="text-xl font-black text-green-400">{user.stats?.gamesWon || 0}</span>
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] font-bold text-slate-400 dark:text-gray-500 uppercase tracking-widest">Chameleon Wins</span>
              <span className="text-xl font-black text-purple-400">{user.stats?.timesCaughtAsChameleon || 0}</span>
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] font-bold text-slate-400 dark:text-gray-500 uppercase tracking-widest">Correct Votes</span>
              <span className="text-xl font-black text-blue-400">{user.stats?.timesVotedCorrectly || 0}</span>
            </div>
          </div>
        </>
      )}

      {/* Actions */}
      <div className="w-full flex flex-col gap-3 mt-4">
        <button
          onClick={() => navigate('/lobby')}
          className="w-full py-3.5 bg-green-500 hover:bg-green-400 text-slate-950 font-bold rounded-xl transition-all shadow-[0_0_15px_rgba(22,163,74,0.3)]"
        >
          Enter Lobby
        </button>
        
        {!user.isGuest && (
          <button
            onClick={logout}
            className="w-full py-3 bg-transparent border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/5 text-slate-500 dark:text-gray-400 font-bold rounded-xl transition-all text-sm"
          >
            Logout
          </button>
        )}
      </div>
    </div>
  );
}
