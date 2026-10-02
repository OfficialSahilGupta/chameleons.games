import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useAuthStore } from '../store/authStore';
import UserProfileModal from './UserProfileModal';
import AvatarSelectionModal from './AvatarSelectionModal';
import { useNavigate } from 'react-router-dom';

export default function UserMenu() {
  const { user, token, setAuth, logout } = useAuthStore();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isEditNameOpen, setIsEditNameOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [isSavingName, setIsSavingName] = useState(false);
  const [isAvatarPickerOpen, setIsAvatarPickerOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (!user) return null;

  let displayAvatar = user.avatarUrl;
  if (displayAvatar && !displayAvatar.startsWith('http')) {
    displayAvatar = (import.meta.env.PROD ? '' : `http://${window.location.hostname}:4001`) + displayAvatar;
  }


  
  const handleAvatarSelect = async (url: string) => {
    setIsAvatarPickerOpen(false);
    try {
      const imageRes = await fetch(url);
      if (!imageRes.ok) throw new Error('Failed to fetch avatar image');
      const blob = await imageRes.blob();
      
      const formData = new FormData();
      formData.append('avatar', blob, 'avatar.svg');

      const res = await fetch((import.meta.env.PROD ? '' : `http://${window.location.hostname}:4001`) + '/api/user/avatar', {
        credentials: 'include',
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData
      });
      if (!res.ok) throw new Error('Update failed');
      const data = await res.json();
      setAuth(data.avatarUrl ? { ...user, avatarUrl: data.avatarUrl } : user, token);
    } catch (err) {
      console.error('Avatar update error', err);
      alert('Failed to update avatar');
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const handleEditName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setIsSavingName(true);
    setError(null);
    try {
      const res = await fetch((import.meta.env.PROD ? '' : `http://${window.location.hostname}:4001`) + '/api/user/username', { credentials: 'include', 
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ newUsername: newName }),
      });
      const data = await res.json();
      if (res.ok) {
        setAuth(data.token, data.user);
        setIsEditNameOpen(false);
        setNewName('');
      } else {
        setError(data.message || 'Failed to update name');
      }
    } catch {
      setError('Network error');
    } finally {
      setIsSavingName(false);
    }
  };

  return (
    <>
      <div className="relative z-50" ref={dropdownRef}>
        <button 
          onClick={() => setIsDropdownOpen(!isDropdownOpen)}
          aria-label={`User menu for ${user.username}`}
          aria-expanded={isDropdownOpen}
          aria-haspopup="menu"
          className={`flex items-center gap-2 sm:gap-3 p-1 sm:pr-4 rounded-full transition-all duration-300 border backdrop-blur-xl group ${
            isDropdownOpen 
              ? 'bg-slate-200/80 dark:bg-white/15 border-slate-300 dark:border-white/20 shadow-inner' 
              : 'bg-slate-100/50 dark:bg-white/5 border-slate-200 dark:border-white/10 hover:bg-slate-200/50 dark:hover:bg-white/10 shadow-[0_4px_20px_rgba(0,0,0,0.05)]'
          }`}
        >
          <div className="relative w-8 h-8 sm:w-9 sm:h-9 rounded-full p-[2px] bg-gradient-to-br from-green-400 to-emerald-600 shrink-0 group-hover:shadow-[0_0_15px_rgba(34,197,94,0.4)] transition-shadow">
            <div className="w-full h-full rounded-full overflow-hidden bg-slate-900 flex items-center justify-center relative">
              {displayAvatar ? (
                <img src={displayAvatar} alt={`${user.username}'s avatar`} className="w-full h-full object-cover relative z-10" />
              ) : (
                <svg aria-hidden="true" className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              )}
            </div>
          </div>
          <span className="text-sm font-bold text-slate-800 dark:text-gray-100 truncate max-w-[100px] sm:max-w-[150px] hidden sm:block">
            {user.username}
          </span>
          <svg aria-hidden="true" className={`w-3.5 h-3.5 text-slate-500 dark:text-gray-400 shrink-0 transition-transform duration-300 hidden sm:block ${isDropdownOpen ? 'rotate-180' : 'rotate-0'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
          </svg>
        </button>

        {isDropdownOpen && (
          <div role="menu" aria-label="User menu" className="absolute right-0 mt-2 w-48 bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-xl shadow-2xl overflow-hidden fade-up">
            <div className="p-3 border-b border-slate-200 dark:border-white/5 sm:hidden">
              <p className="text-xs text-slate-400 dark:text-gray-500 font-bold uppercase tracking-widest mb-1">
                {user.isGuest ? 'Playing as' : 'Signed in as'}
              </p>
              <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{user.username}</p>
            </div>
            {!user.isGuest && (
              <button 
                role="menuitem"
                onClick={() => { setIsDropdownOpen(false); navigate('/profile'); }}
                className="w-full flex items-center gap-3 px-4 py-3 text-sm font-bold text-slate-700 dark:text-gray-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 transition-colors text-left"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
                Profile & Stats
              </button>
            )}
            
            {user.isGuest && (
              <button 
                role="menuitem"
                onClick={() => { setIsDropdownOpen(false); setNewName(user.username); setError(null); setIsEditNameOpen(true); }}
                className="w-full flex items-center gap-3 px-4 py-3 text-sm font-bold text-slate-700 dark:text-gray-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 transition-colors text-left"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                </svg>
                Change Name
              </button>
            )}
            <button 
              role="menuitem"
              onClick={() => { setIsDropdownOpen(false); setIsAvatarPickerOpen(true); }}
              className="w-full flex items-center gap-3 px-4 py-3 text-sm font-bold text-slate-700 dark:text-gray-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 transition-colors text-left"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              Change Avatar
            </button>

            {!user.isGuest ? (
              <button 
                role="menuitem"
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-4 py-3 text-sm font-bold text-red-400 hover:text-red-300 hover:bg-red-500/10 transition-colors text-left border-t border-slate-200 dark:border-white/5"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
                Sign out
              </button>
            ) : (
              <button 
                role="menuitem"
                onClick={() => { logout(); navigate('/login'); }}
                className="w-full flex items-center gap-3 px-4 py-3 text-sm font-bold text-green-400 hover:text-green-300 hover:bg-green-500/10 transition-colors text-left border-t border-slate-200 dark:border-white/5"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                </svg>
                Create Account
              </button>
            )}
          </div>
        )}
      </div>

      {isEditNameOpen && createPortal(
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[9999] flex items-center justify-center p-4 fade-in" role="dialog" aria-modal="true" aria-labelledby="edit-name-title">
          <div className="bg-white dark:bg-slate-900 rounded-2xl w-full max-w-sm border border-slate-200 dark:border-white/10 shadow-2xl overflow-hidden p-6 relative fade-up">
            <button 
              onClick={() => setIsEditNameOpen(false)}
              aria-label="Close dialog"
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-white transition-colors"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
            <h2 id="edit-name-title" className="text-xl font-black text-slate-900 dark:text-white mb-2">Change Name</h2>
            <p className="text-sm text-slate-500 dark:text-gray-400 mb-6">Choose a new alias for your current session.</p>
            
            <form onSubmit={handleEditName} className="flex flex-col gap-4">
              {error && (
                <div className="flex items-start gap-2 p-3 rounded-lg border border-red-500/30 bg-red-500/10 text-red-400">
                  <svg className="w-4 h-4 shrink-0 mt-0.5 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                  <div className="text-xs font-bold">{error}</div>
                </div>
              )}
              <label htmlFor="new-name-input" className="sr-only">New Alias</label>
              <input 
                id="new-name-input"
                type="text" 
                value={newName} 
                onChange={e => setNewName(e.target.value.replace(/[^a-zA-Z0-9]/g, ''))}
                maxLength={15}
                required
                placeholder="New Alias"
                className="w-full px-4 py-3 rounded-xl bg-slate-100 dark:bg-black/40 border border-slate-300 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:border-green-500/50 focus:ring-2 focus:ring-green-500/20 transition-all"
              />
              <div className="flex gap-3 mt-2">
                <button 
                  type="button" 
                  onClick={() => setIsEditNameOpen(false)}
                  className="flex-1 py-3 font-bold text-slate-600 dark:text-gray-300 hover:bg-slate-100 dark:hover:bg-white/5 rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  disabled={isSavingName || !newName.trim()}
                  className="flex-1 py-3 font-bold text-slate-950 bg-green-500 hover:bg-green-400 disabled:opacity-50 rounded-xl transition-colors shadow-[0_0_15px_rgba(34,197,94,0.3)] flex items-center justify-center gap-2"
                >
                  {isSavingName ? (
                    <svg className="w-4 h-4 spin shrink-0" viewBox="0 0 24 24" fill="none">
                      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeDasharray="31" strokeDashoffset="10"/>
                    </svg>
                  ) : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      , document.body)}

      <UserProfileModal isOpen={isProfileModalOpen} onClose={() => setIsProfileModalOpen(false)} />
      <AvatarSelectionModal isOpen={isAvatarPickerOpen} onClose={() => setIsAvatarPickerOpen(false)} onSelect={handleAvatarSelect} currentUrl={displayAvatar} />
    </>
  );
}
