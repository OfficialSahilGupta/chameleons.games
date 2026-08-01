import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

interface SidebarMenuProps {
  // empty for now
}

import { useUIStore } from '../store/uiStore';

export default function SidebarMenu({}: SidebarMenuProps = {}) {
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const path = location.pathname;
  const { toggleMessages, unreadCount, onlineCount, setOnlineCount } = useUIStore();

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const pingUrl = import.meta.env.PROD ? '/api/stats/ping' : `http://${window.location.hostname}:4001/api/stats/ping`;
        let sessionId = sessionStorage.getItem('visitor_session_id');
        if (!sessionId) {
          sessionId = 'sess_' + Math.random().toString(36).substr(2, 9);
          sessionStorage.setItem('visitor_session_id', sessionId);
        }
        await fetch(pingUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessionId })
        });

        const statsUrl = import.meta.env.PROD ? '/api/stats' : `http://${window.location.hostname}:4001/api/stats`;
        const res = await fetch(statsUrl, { cache: 'no-store' });
        const data = await res.json();
        if (typeof data.online === 'number') {
          setOnlineCount(data.online);
        }
      } catch (err) {
        // silently fail
      }
    };
    fetchStats();
    const interval = setInterval(fetchStats, 5000);
    return () => clearInterval(interval);
  }, []);

  return (
    <>
      {/* Backdrop for open state */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-slate-200/95 dark:bg-black/70 z-[60] transition-opacity" 
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar / Bottom Bar Container */}
      <div 
        className={`hidden md:fixed md:flex z-[70] transition-all duration-300 bg-white dark:bg-black/40 backdrop-blur-xl border-slate-200 dark:border-white/10
          left-0 top-0 h-full flex-col items-center py-8 border-r overflow-visible ${
          isOpen ? 'w-64' : 'w-20'
        }`}
        style={{ WebkitOverflowScrolling: 'touch', paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        {/* Top Header (Menu / Close) - Hidden on Mobile */}
        <div className="hidden md:flex h-24 items-center justify-center shrink-0">
          <button 
            onClick={() => setIsOpen(!isOpen)}
            className="text-slate-500 dark:text-gray-400 hover:text-slate-900 dark:hover:text-white hover:scale-110 transition-all p-3 rounded-xl hover:bg-slate-100 dark:hover:bg-white/5 shadow-[0_0_15px_rgba(255,255,255,0)] hover:shadow-[0_0_15px_rgba(255,255,255,0.1)]"
            aria-label="Toggle Menu"
          >
            {isOpen ? (
              /* X close — two crossing bold lines */
              <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
              </svg>
            ) : (
              /* Hamburger — three lines with varying widths for depth */
              <svg xmlns="http://www.w3.org/2000/svg" className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 6h16" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 12h10" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 18h13" />
              </svg>
            )}
          </button>
        </div>

        {/* Navigation Links */}
        <nav aria-label="Main navigation" className="flex flex-row md:flex-1 md:flex-col gap-0.5 sm:gap-1 md:gap-2 md:py-4 px-1 md:px-2 items-center w-max md:w-auto justify-start shrink-0">
          
          {/* Home — house with chimney + inner window */}
          <button aria-label="Home" aria-current={path === '/' || path === '/home' ? 'page' : undefined} onClick={() => navigate('/')} className={`flex items-center gap-4 px-2 sm:px-3 md:px-4 py-3 rounded-xl transition-all ${isOpen ? 'md:justify-start' : 'justify-center'} group ${path === '/' || path === '/home' ? 'bg-green-500/10' : 'hover:bg-green-500/5'} shrink-0`}>
            <div className="relative shrink-0">
              <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" className={`w-5 h-5 sm:w-6 sm:h-6 transition-transform group-hover:scale-110 ${path === '/' || path === '/home' ? 'text-green-500' : 'text-slate-500 dark:text-gray-400 group-hover:text-green-400'}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                {/* Roof fill */}
                <path d="M3 10.5L12 3l9 7.5" fill="currentColor" fillOpacity="0.15" stroke="none" />
                {/* House body fill */}
                <path d="M5 10.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-9.5" fill="currentColor" fillOpacity="0.25" stroke="none" />
                {/* Roof outline */}
                <path d="M3 10.5L12 3l9 7.5" />
                {/* Left wall */}
                <path d="M5 10.5V20a1 1 0 0 0 1 1h3" />
                {/* Right wall */}
                <path d="M19 10.5V20a1 1 0 0 1-1 1h-3" />
                {/* Door */}
                <rect x="9.5" y="14" width="5" height="7" rx="1" fill="currentColor" fillOpacity="0.4" stroke="currentColor" strokeWidth={1.6} />
                {/* Chimney */}
                <rect x="14" y="3.5" width="2.5" height="4" rx="0.5" fill="currentColor" fillOpacity="0.3" stroke="currentColor" strokeWidth={1.4} />
              </svg>
            </div>
            {isOpen && <span className={`font-bold tracking-wide text-sm whitespace-nowrap ${path === '/' || path === '/home' ? 'text-green-500' : 'text-slate-700 dark:text-gray-300 group-hover:text-green-400'}`}>Home</span>}
          </button>

          {/* Learn to play — open book with center spine + page lines */}
          <button aria-label="Learn to play" aria-current={path === '/rules' ? 'page' : undefined} onClick={() => navigate('/rules')} className={`flex items-center gap-4 px-2 sm:px-3 md:px-4 py-3 rounded-xl transition-all ${isOpen ? 'md:justify-start' : 'justify-center'} group ${path === '/rules' ? 'bg-blue-500/10' : 'hover:bg-blue-500/5'} shrink-0`}>
            <div className="relative shrink-0">
              <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" className={`w-5 h-5 sm:w-6 sm:h-6 transition-all group-hover:scale-110 ${path === '/rules' ? 'text-blue-500' : 'text-slate-500 dark:text-gray-400 group-hover:text-blue-400'}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                {/* Left page fill */}
                <path d="M2 4h8a2 2 0 0 1 2 2v13a1.5 1.5 0 0 0-1.5-1.5H2z" fill="currentColor" fillOpacity="0.2" stroke="none" />
                {/* Right page fill */}
                <path d="M22 4h-8a2 2 0 0 0-2 2v13a1.5 1.5 0 0 1 1.5-1.5H22z" fill="currentColor" fillOpacity="0.2" stroke="none" />
                {/* Left page outline */}
                <path d="M2 4h8a2 2 0 0 1 2 2v13a1.5 1.5 0 0 0-1.5-1.5H2z" />
                {/* Right page outline */}
                <path d="M22 4h-8a2 2 0 0 0-2 2v13a1.5 1.5 0 0 1 1.5-1.5H22z" />
                {/* Left text lines */}
                <line x1="5" y1="9" x2="9" y2="9" strokeWidth={1.4} />
                <line x1="5" y1="12" x2="9" y2="12" strokeWidth={1.4} />
                <line x1="5" y1="15" x2="8" y2="15" strokeWidth={1.4} />
                {/* Right text lines */}
                <line x1="15" y1="9" x2="19" y2="9" strokeWidth={1.4} />
                <line x1="15" y1="12" x2="19" y2="12" strokeWidth={1.4} />
                <line x1="15" y1="15" x2="18" y2="15" strokeWidth={1.4} />
              </svg>
            </div>
            {isOpen && <span className={`font-bold tracking-wide text-sm whitespace-nowrap ${path === '/rules' ? 'text-blue-500' : 'text-slate-700 dark:text-gray-300 group-hover:text-blue-400'}`}>Learn to play</span>}
          </button>

          {/* Leaderboards — podium with 1st 2nd 3rd steps + star */}
          <button aria-label="Leaderboards" aria-current={path === '/leaderboards' ? 'page' : undefined} onClick={() => navigate('/leaderboards')} className={`flex items-center gap-4 px-2 sm:px-3 md:px-4 py-3 rounded-xl transition-all ${isOpen ? 'md:justify-start' : 'justify-center'} group ${path === '/leaderboards' ? 'bg-yellow-500/10' : 'hover:bg-yellow-500/5'} shrink-0`}>
            <div className="relative shrink-0">
              <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" className={`w-5 h-5 sm:w-6 sm:h-6 transition-all group-hover:scale-110 ${path === '/leaderboards' ? 'text-yellow-500' : 'text-slate-500 dark:text-gray-400 group-hover:text-yellow-400'}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                {/* 2nd place block */}
                <rect x="1.5" y="12" width="6" height="9" rx="1" fill="currentColor" fillOpacity="0.2" />
                <rect x="1.5" y="12" width="6" height="9" rx="1" />
                {/* 1st place block — tallest */}
                <rect x="9" y="7" width="6" height="14" rx="1" fill="currentColor" fillOpacity="0.35" />
                <rect x="9" y="7" width="6" height="14" rx="1" />
                {/* 3rd place block */}
                <rect x="16.5" y="15" width="6" height="6" rx="1" fill="currentColor" fillOpacity="0.2" />
                <rect x="16.5" y="15" width="6" height="6" rx="1" />
                {/* Star on 1st */}
                <path d="M12 3.5l.8 1.6 1.7.25-1.25 1.2.3 1.7L12 7.4l-1.55.85.3-1.7L9.5 5.35l1.7-.25z" fill="currentColor" fillOpacity="0.9" strokeWidth={1} />
              </svg>
            </div>
            {isOpen && <span className={`font-bold tracking-wide text-sm whitespace-nowrap ${path === '/leaderboards' ? 'text-yellow-500' : 'text-slate-700 dark:text-gray-300 group-hover:text-yellow-400'}`}>Leaderboards</span>}
          </button>

          {/* Change log — scroll / document with clock overlay */}
          <button aria-label="Change log" aria-current={path === '/changelog' ? 'page' : undefined} onClick={() => navigate('/changelog')} className={`flex items-center gap-4 px-2 sm:px-3 md:px-4 py-3 rounded-xl transition-all ${isOpen ? 'md:justify-start' : 'justify-center'} group ${path === '/changelog' ? 'bg-purple-500/10' : 'hover:bg-purple-500/5'} shrink-0`}>
            <div className="relative shrink-0">
              <svg xmlns="http://www.w3.org/2000/svg" className={`w-5 h-5 sm:w-6 sm:h-6 transition-all group-hover:scale-110 ${path === '/changelog' ? 'text-purple-500' : 'text-slate-500 dark:text-gray-400 group-hover:text-purple-400'}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                {/* Page body */}
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h7" fill="currentColor" fillOpacity="0.2" stroke="none" />
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h7" />
                {/* Folded corner */}
                <path d="M14 2v5h5" />
                {/* Text lines */}
                <line x1="8" y1="10" x2="13" y2="10" strokeWidth={1.5} />
                <line x1="8" y1="13" x2="12" y2="13" strokeWidth={1.5} />
                {/* Clock circle (bottom-right overlay) */}
                <circle cx="18" cy="18" r="4" fill="currentColor" fillOpacity="0.25" />
                <circle cx="18" cy="18" r="4" />
                {/* Clock hands */}
                <path d="M18 16v2.5l1.5 1" strokeWidth={1.5} />
              </svg>
            </div>
            {isOpen && (
              <div className="flex items-center gap-3">
                <span className={`font-bold tracking-wide text-sm whitespace-nowrap ${path === '/changelog' ? 'text-purple-500' : 'text-slate-700 dark:text-gray-300 group-hover:text-purple-400'}`}>Change log</span>
                <span className="bg-purple-500/20 text-purple-300 text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider border border-purple-500/30 shadow-[0_0_10px_rgba(168,85,247,0.3)]">New</span>
              </div>
            )}
          </button>

          {/* About — person silhouette inside shield (trust/identity) */}
          <button aria-label="About" aria-current={path === '/about' ? 'page' : undefined} onClick={() => navigate('/about')} className={`flex items-center gap-4 px-2 sm:px-3 md:px-4 py-3 rounded-xl transition-all ${isOpen ? 'md:justify-start' : 'justify-center'} group ${path === '/about' ? 'bg-teal-500/10' : 'hover:bg-teal-500/5'} shrink-0`}>
            <div className="relative shrink-0">
              <svg xmlns="http://www.w3.org/2000/svg" className={`w-5 h-5 sm:w-6 sm:h-6 transition-all group-hover:scale-110 ${path === '/about' ? 'text-teal-500' : 'text-slate-500 dark:text-gray-400 group-hover:text-teal-400'}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                {/* Shield fill */}
                <path d="M12 2L4 6v6c0 5 3.6 9.3 8 10.9C16.4 21.3 20 17 20 12V6z" fill="currentColor" fillOpacity="0.18" />
                {/* Shield outline */}
                <path d="M12 2L4 6v6c0 5 3.6 9.3 8 10.9C16.4 21.3 20 17 20 12V6z" />
                {/* Head */}
                <circle cx="12" cy="9.5" r="2.2" fill="currentColor" fillOpacity="0.5" />
                {/* Shoulders arc */}
                <path d="M8.5 16c0-2 1.6-3.5 3.5-3.5s3.5 1.5 3.5 3.5" fill="currentColor" fillOpacity="0.3" strokeWidth={1.5} />
              </svg>
            </div>
            {isOpen && <span className={`font-bold tracking-wide text-sm whitespace-nowrap ${path === '/about' ? 'text-teal-500' : 'text-slate-700 dark:text-gray-300 group-hover:text-teal-400'}`}>About</span>}
          </button>

          {/* Support us — coffee cup with heart steam */}
          <button aria-label="Support us" aria-current={path === '/support' ? 'page' : undefined} onClick={() => navigate('/support')} className={`flex items-center gap-4 px-2 sm:px-3 md:px-4 py-3 rounded-xl transition-all ${isOpen ? 'md:justify-start' : 'justify-center'} group ${path === '/support' ? 'bg-amber-500/10' : 'hover:bg-amber-500/10'} shrink-0`}>
            <div className="relative shrink-0">
              <svg xmlns="http://www.w3.org/2000/svg" className={`w-5 h-5 sm:w-6 sm:h-6 transition-all group-hover:scale-110 ${path === '/support' ? 'text-amber-400' : 'text-slate-500 dark:text-gray-400 group-hover:text-amber-400'}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                {/* Cup body fill */}
                <path d="M4 9h13v8a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z" fill="currentColor" fillOpacity="0.25" />
                {/* Cup body outline */}
                <path d="M4 9h13v8a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z" />
                {/* Handle */}
                <path d="M17 9h1.5a2.5 2.5 0 0 1 0 5H17" />
                {/* Saucer */}
                <path d="M3 9h15" strokeWidth={2} />
                {/* Heart steam */}
                <path d="M9 5.5C9 4 10.5 3 11 4.5c.5-1.5 2-2.5 2-1 0 1.5-2 3-2 3S9 7 9 5.5z" fill="currentColor" fillOpacity="0.7" strokeWidth={1.2} />
              </svg>
            </div>
            {isOpen && <span className={`font-bold tracking-wide text-sm whitespace-nowrap ${path === '/support' ? 'text-amber-400' : 'text-slate-700 dark:text-gray-300 group-hover:text-amber-400'}`}>Support us</span>}
          </button>

        </nav>

        {/* Bottom Section */}
        <div className="flex flex-row md:flex-col gap-0.5 sm:gap-1 md:gap-2 md:pb-6 px-1 md:px-2 items-center justify-start md:justify-center shrink-0">
          
          {/* Messages — chat bubbles */}
          <button aria-label="Open messages" onClick={() => toggleMessages()} className={`flex items-center gap-4 px-2 sm:px-3 md:px-4 py-3 rounded-xl transition-all ${isOpen ? 'md:justify-start' : 'justify-center'} group hover:bg-indigo-500/10 shrink-0 relative`}>
            <div className="relative shrink-0 flex items-center justify-center">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 sm:w-6 sm:h-6 transition-all group-hover:scale-110 text-slate-500 dark:text-gray-400 group-hover:text-indigo-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" fill="currentColor" fillOpacity="0.2" stroke="none" />
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                <path d="M8 9h8" />
                <path d="M8 13h6" />
              </svg>
              {unreadCount > 0 && !isOpen && (
                <span className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-red-500 rounded-full flex items-center justify-center text-[9px] font-black text-white shadow-sm ring-2 ring-white dark:ring-black">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </div>
            {isOpen && (
              <div className="flex items-center gap-3">
                <span className="font-bold tracking-wide text-sm whitespace-nowrap text-slate-700 dark:text-gray-300 group-hover:text-indigo-400">Messages</span>
                {unreadCount > 0 && (
                  <span className="bg-red-500 text-white text-[10px] font-black px-1.5 py-0.5 rounded-full min-w-[20px] text-center shadow-sm">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </div>
            )}
          </button>
          {/* Online — signal / wifi bars */}
          <button aria-label="Online users" className={`flex items-center gap-4 px-2 sm:px-3 md:px-4 py-3 rounded-xl hover:bg-green-500/10 transition-all ${isOpen ? 'md:justify-start' : 'justify-center'} group shrink-0`}>
            <div className="relative shrink-0 flex flex-col items-center justify-center">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 sm:w-6 sm:h-6 text-slate-500 dark:text-gray-400 group-hover:text-green-400 group-hover:scale-110 transition-all" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                {/* Outer arc */}
                <path d="M1.5 9a13.5 13.5 0 0 1 21 0" />
                {/* Middle arc */}
                <path d="M5 12.5a9 9 0 0 1 14 0" />
                {/* Inner arc */}
                <path d="M8.5 16a4.5 4.5 0 0 1 7 0" />
                {/* Dot */}
                <circle cx="12" cy="19" r="1.2" fill="currentColor" fillOpacity="0.9" strokeWidth={0} />
                {/* Live green dot badge */}
                <circle cx="19" cy="6" r="3" fill="#22c55e" fillOpacity="0.9" strokeWidth={0} />
              </svg>
              {!isOpen && <span className="absolute -bottom-2 text-[8px] sm:text-[10px] font-black text-green-500 bg-slate-200 dark:bg-black px-1 rounded drop-shadow-[0_0_5px_rgba(34,197,94,0.8)]">{onlineCount ?? '...'}</span>}
            </div>
            {isOpen && (
              <div className="flex justify-between items-center w-full">
                <span className="font-bold text-slate-700 dark:text-gray-300 group-hover:text-green-400 tracking-wide text-sm whitespace-nowrap">Online</span>
                <span className="text-xs font-black text-green-500 bg-green-500/10 px-2 py-0.5 rounded-full drop-shadow-[0_0_5px_rgba(34,197,94,0.4)]">{onlineCount ?? '...'} Users</span>
              </div>
            )}
          </button>

          {/* Profile — user icon (to replace sliders) */}
          <button aria-label="Profile" aria-current={path === '/profile' ? 'page' : undefined} onClick={() => navigate('/profile')} className={`flex items-center gap-4 px-2 sm:px-3 md:px-4 py-3 rounded-xl hover:bg-slate-200/50 dark:hover:bg-gray-500/10 transition-all ${isOpen ? 'md:justify-start' : 'justify-center'} group shrink-0`}>
            <div className="relative shrink-0">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 sm:w-6 sm:h-6 text-slate-500 dark:text-gray-400 group-hover:text-slate-900 dark:group-hover:text-white transition-colors duration-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
            </div>

            {isOpen && <span className="font-bold text-slate-700 dark:text-gray-300 group-hover:text-slate-900 dark:group-hover:text-white tracking-wide text-sm whitespace-nowrap">Profile</span>}
          </button>

          {/* Discord */}
          <a href="https://discord.gg/XJ3r6zZG3c" target="_blank" rel="noreferrer" aria-label="Join Discord" className={`flex items-center gap-4 px-2 sm:px-3 md:px-4 py-3 rounded-xl hover:bg-[#5865F2]/10 transition-all ${isOpen ? 'md:justify-start' : 'justify-center'} group shrink-0`}>
            <div className="relative shrink-0">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 sm:w-6 sm:h-6 text-slate-500 dark:text-gray-400 group-hover:text-[#5865F2] transition-colors duration-300" fill="currentColor" viewBox="0 0 24 24">
                <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"/>
              </svg>
            </div>
            {isOpen && <span className="font-bold text-slate-700 dark:text-gray-300 group-hover:text-[#5865F2] tracking-wide text-sm whitespace-nowrap">Discord</span>}
          </a>
        </div>
      </div>
    </>
  );
}
