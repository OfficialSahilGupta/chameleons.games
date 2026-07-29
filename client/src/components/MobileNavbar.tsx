import { useNavigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { useUIStore } from '../store/uiStore';

export default function MobileNavbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const { token, user } = useAuthStore();
  const unreadCount = useUIStore((s) => s.unreadCount);
  const toggleMessages = useUIStore((s) => s.toggleMessages);
  const isMessagesOpen = useUIStore((s) => s.isMessagesOpen);

  const isActive = (path: string) => location.pathname === path;

  return (
    <nav aria-label="Mobile navigation" className="md:hidden fixed bottom-0 left-0 right-0 z-[100] border-t border-slate-200/80 dark:border-white/10 shadow-[0_-4px_30px_rgba(0,0,0,0.07)] dark:shadow-[0_-4px_30px_rgba(0,0,0,0.35)] bg-slate-50 dark:bg-slate-900" style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}>
      <div className="flex items-center justify-around px-1 py-1.5">
        {/* Home */}
        <button
          aria-label="Go to Home"
          aria-current={isActive('/') ? 'page' : undefined}
          onClick={() => { if(location.pathname === '/') { window.scrollTo({ top: 0, behavior: 'smooth' }) } else { navigate('/') } }}
          className={`flex flex-col items-center gap-0.5 px-3 py-2 rounded-xl transition-all active:scale-90 ${isActive('/') ? 'text-green-600 dark:text-green-400' : 'text-slate-500 dark:text-slate-400 hover:text-green-600 dark:hover:text-green-400'}`}
        >
          <svg aria-hidden="true" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg>
          <span className="text-[9px] font-bold tracking-wide">Home</span>
        </button>

        {/* Rules */}
        <button
          aria-label="Go to Rules"
          aria-current={isActive('/rules') ? 'page' : undefined}
          onClick={() => navigate('/rules')}
          className={`flex flex-col items-center gap-0.5 px-3 py-2 rounded-xl transition-all active:scale-90 ${isActive('/rules') ? 'text-green-600 dark:text-green-400' : 'text-slate-500 dark:text-slate-400 hover:text-green-600 dark:hover:text-green-400'}`}
        >
          <svg aria-hidden="true" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" /></svg>
          <span className="text-[9px] font-bold tracking-wide">Rules</span>
        </button>

        {/* PLAY */}
        <button
          aria-label="Go to Lobby to play"
          aria-current={isActive('/lobby') ? 'page' : undefined}
          onClick={() => navigate('/lobby')}
          className={`flex flex-col items-center gap-0.5 px-4 py-2 rounded-2xl text-white shadow-[0_0_20px_rgba(34,197,94,0.5)] -mt-3 transition-all active:scale-90 border-2 border-white dark:border-slate-900 ${isActive('/lobby') ? 'bg-green-600' : 'bg-green-500'}`}
        >
          <svg aria-hidden="true" className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
          <span className="text-[9px] font-black tracking-wider">PLAY</span>
        </button>

        {/* Scores */}
        <button
          aria-label="Go to Leaderboards"
          aria-current={isActive('/leaderboards') ? 'page' : undefined}
          onClick={() => navigate('/leaderboards')}
          className={`flex flex-col items-center gap-0.5 px-3 py-2 rounded-xl transition-all active:scale-90 ${isActive('/leaderboards') ? 'text-green-600 dark:text-green-400' : 'text-slate-500 dark:text-slate-400 hover:text-green-600 dark:hover:text-green-400'}`}
        >
          <svg aria-hidden="true" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" /></svg>
          <span className="text-[9px] font-bold tracking-wide">Scores</span>
        </button>

        {/* Chat */}
        {token && (
          <button
            aria-label={`Open chat${unreadCount > 0 ? `, ${unreadCount} unread messages` : ''}`}
            onClick={() => toggleMessages()}
            className={`relative flex flex-col items-center gap-0.5 px-3 py-2 rounded-xl transition-all active:scale-90 ${isMessagesOpen ? 'text-green-600 dark:text-green-400' : 'text-slate-500 dark:text-slate-400 hover:text-green-600 dark:hover:text-green-400'}`}
          >
            <svg aria-hidden="true" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" /></svg>
            <span className="text-[9px] font-bold tracking-wide">Chat</span>
            {unreadCount > 0 && (
              <span aria-hidden="true" className="absolute top-1 right-2 w-2.5 h-2.5 bg-red-500 rounded-full border border-white dark:border-slate-900"></span>
            )}
          </button>
        )}

        {/* Profile / Upgrade */}
        {token && user?.isGuest ? (
          <button
            aria-label="Save account — create a registered account"
            onClick={() => navigate('/login')}
            className={`relative flex flex-col items-center gap-0.5 px-3 py-2 rounded-xl transition-all active:scale-90 ${isActive('/login') ? 'text-green-600 dark:text-green-400' : 'text-slate-500 dark:text-slate-400 hover:text-green-600 dark:hover:text-green-400'}`}
          >
            <span aria-hidden="true" className="absolute top-1 right-2 flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500 border-2 border-white dark:border-slate-900"></span>
            </span>
            <svg aria-hidden="true" className="w-5 h-5 text-red-500 dark:text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
            <span className="text-[9px] font-bold tracking-wide">Save</span>
          </button>
        ) : (
          <button
            aria-label="Go to Profile"
            aria-current={isActive('/profile') ? 'page' : undefined}
            onClick={() => navigate('/profile')}
            className={`flex flex-col items-center gap-0.5 px-3 py-2 rounded-xl transition-all active:scale-90 ${isActive('/login') || isActive('/profile') ? 'text-green-600 dark:text-green-400' : 'text-slate-500 dark:text-slate-400 hover:text-green-600 dark:hover:text-green-400'}`}
          >
            <svg aria-hidden="true" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
            <span className="text-[9px] font-bold tracking-wide">Profile</span>
          </button>
        )}
      </div>
    </nav>
  );
}
