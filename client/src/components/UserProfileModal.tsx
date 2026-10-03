import { useState, useRef, useEffect } from 'react';
import { useAuthStore } from '../store/authStore';

interface UserProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function UserProfileModal({ isOpen, onClose }: UserProfileModalProps) {
  const { user, token, updateUser } = useAuthStore();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const showError = (msg: string) => {
    setErrorMsg(msg);
    setTimeout(() => setErrorMsg(null), 3500);
  };

  useEffect(() => {
    if (isOpen && token) {
      fetch((import.meta.env.PROD ? '' : `http://${window.location.hostname}:4001`) + '/api/user/profile', { credentials: 'include', 
        headers: { 'Authorization': `Bearer ${token}` }
      })
      .then(res => res.json())
      .then(data => {
        if (!data.message) {
          updateUser(data);
        }
      })
      .catch(() => showError('Failed to load profile.'));
    }
  }, [isOpen, token, updateUser]);

  if (!isOpen || !user) return null;

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawFile = e.target.files?.[0];
    if (!rawFile || !token) return;

    if (rawFile.size > 5 * 1024 * 1024) {
      showError('File is too large! Maximum size is 5MB before compression.');
      return;
    }

    setUploading(true);
    try {
      const { compressImage } = await import('../utils/imageCompression');
      const blob = await compressImage(rawFile, 400, 400, 0.6); // Compress to max 400x400 with 60% quality

      const formData = new FormData();
      formData.append('avatar', blob, rawFile.name.replace(/\.[^/.]+$/, "") + ".webp");
      const res = await fetch((import.meta.env.PROD ? '' : `http://${window.location.hostname}:4001`) + '/api/user/avatar', { credentials: 'include', 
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
      const res = await fetch((import.meta.env.PROD ? '' : `http://${window.location.hostname}:4001`) + '/api/user/avatar', { credentials: 'include', 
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

  let displayAvatar = user.avatarUrl;
  if (displayAvatar && !displayAvatar.startsWith('http')) {
    displayAvatar = (import.meta.env.PROD ? '' : `http://${window.location.hostname}:4001`) + displayAvatar;
  }

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 sm:p-6 fade-up">
      <div className="absolute inset-0 bg-slate-200 dark:bg-black/80 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md bg-white dark:bg-slate-900 border border-green-500/30 rounded-2xl shadow-[0_0_50px_rgba(34,197,94,0.15)] overflow-hidden flex flex-col">
        <div className="p-6 border-b border-slate-200 dark:border-white/10 flex justify-between items-center bg-slate-100 dark:bg-slate-950/50">
          <h2 className="text-xl font-black text-slate-900 dark:text-white tracking-wide uppercase">
            User Profile
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-slate-200 dark:hover:bg-white/10 rounded-full transition-colors">
            <svg className="w-5 h-5 text-slate-500 dark:text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-6 flex flex-col items-center gap-6 text-center">
          {errorMsg && (
            <div className="w-full p-3 bg-red-500/10 border border-red-500/20 rounded-xl flex items-center gap-3 animate-[pulse_2s_ease-in-out_infinite]">
              <svg className="w-5 h-5 text-red-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <span className="text-sm font-semibold text-red-400 text-left">{errorMsg}</span>
            </div>
          )}

          <div className="relative group cursor-pointer" onClick={() => !user.isGuest && fileInputRef.current?.click()}>
            <div className="w-24 h-24 rounded-full border-2 border-indigo-500/30 overflow-hidden bg-white/80 dark:bg-black/40 flex items-center justify-center relative">
              {displayAvatar ? (
                <img src={displayAvatar} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                <svg className="w-12 h-12 text-slate-400 dark:text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              )}
              {!user.isGuest && (
                <div className="absolute inset-0 bg-slate-200/80 dark:bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center">
                  <span className="text-[10px] font-bold text-slate-900 dark:text-white uppercase">Change</span>
                </div>
              )}
            </div>

            {!user.isGuest && (
              <>
                <div className="absolute bottom-0 right-0 bg-indigo-500 text-white p-1.5 rounded-full shadow-lg border-2 border-white dark:border-slate-900 hover:bg-indigo-600 transition-colors">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                </div>

                {user.avatarUrl && (
                  <button 
                    onClick={(e) => { e.stopPropagation(); handleAvatarRemove(); }} 
                    disabled={uploading}
                    className="absolute top-0 right-0 bg-slate-200 dark:bg-slate-700 text-red-500 p-1 rounded-full shadow-lg border-2 border-white dark:border-slate-900 hover:bg-red-500 hover:text-white transition-colors"
                    title="Remove Avatar"
                  >
                    <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                )}

                <input 
                  type="file" 
                  accept="image/*" 
                  ref={fileInputRef} 
                  onChange={handleAvatarUpload} 
                  className="hidden" 
                />
              </>
            )}
          </div>

          <div>
            <h3 className="text-2xl font-black text-slate-900 dark:text-white">{user.username}</h3>
            <p className="text-xs font-bold tracking-widest uppercase text-slate-400 dark:text-gray-500 mt-1">{user.isGuest ? 'Guest' : 'Registered User'}</p>
          </div>

          {/* Stats Section */}
          {!user.isGuest && (
            <div className="w-full bg-slate-200/50 dark:bg-black/20 border border-slate-200 dark:border-white/5 rounded-xl p-4 grid grid-cols-2 gap-4">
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
          )}
        </div>
      </div>
    </div>
  );
}
