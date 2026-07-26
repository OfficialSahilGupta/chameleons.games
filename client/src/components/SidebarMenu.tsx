import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

interface SidebarMenuProps {
  // empty for now
}

export default function SidebarMenu({}: SidebarMenuProps = {}) {
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const path = location.pathname;

  return (
    <>
      {/* Backdrop for open state */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-slate-200 dark:bg-black/60 backdrop-blur-sm z-40 transition-opacity" 
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar Container */}
      <div 
        className={`fixed left-0 top-0 h-full bg-white dark:bg-black/40 backdrop-blur-xl border-r border-slate-200 dark:border-white/10 z-50 transition-all duration-300 flex flex-col items-center py-8 ${
          isOpen ? 'w-64' : 'w-16 md:w-20'
        }`}
      >
        {/* Top Header (Menu / Close) */}
        <div className="h-24 flex items-center justify-center shrink-0">
          <button 
            onClick={() => setIsOpen(!isOpen)}
            className="text-slate-500 dark:text-gray-400 hover:text-slate-900 dark:hover:text-white hover:scale-110 transition-all p-3 rounded-xl hover:bg-slate-100 dark:hover:bg-white/5 shadow-[0_0_15px_rgba(255,255,255,0)] hover:shadow-[0_0_15px_rgba(255,255,255,0.1)]"
            aria-label="Toggle Menu"
          >
            {isOpen ? (
              <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
              </svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            )}
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 flex flex-col gap-1 py-4 px-2">
          
          {/* Home */}
          <button onClick={() => navigate('/')} className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl transition-all ${isOpen ? 'justify-start' : 'justify-center'} group ${path === '/' ? 'bg-green-500/10' : 'hover:bg-green-500/5'}`}>
            <div className="relative shrink-0">
              <svg xmlns="http://www.w3.org/2000/svg" className={`w-6 h-6 transition-transform group-hover:scale-110 ${path === '/' ? 'text-green-500' : 'text-slate-500 dark:text-gray-400 group-hover:text-green-400'}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" fill="currentColor" fillOpacity="0.2" />
                <polyline points="9 22 9 12 15 12 15 22" />
              </svg>
            </div>
            {isOpen && <span className={`font-bold tracking-wide text-sm whitespace-nowrap ${path === '/' ? 'text-green-500' : 'text-slate-700 dark:text-gray-300 group-hover:text-green-400'}`}>Home</span>}
          </button>

          {/* Learn to play */}
          <button onClick={() => navigate('/rules')} className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl transition-all ${isOpen ? 'justify-start' : 'justify-center'} group ${path === '/rules' ? 'bg-blue-500/10' : 'hover:bg-blue-500/5'}`}>
            <div className="relative shrink-0">
              <svg xmlns="http://www.w3.org/2000/svg" className={`w-6 h-6 transition-all group-hover:scale-110 ${path === '/rules' ? 'text-blue-500' : 'text-slate-500 dark:text-gray-400 group-hover:text-blue-400'}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" fill="currentColor" fillOpacity="0.2" />
                <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" fill="currentColor" fillOpacity="0.2" />
              </svg>
            </div>
            {isOpen && <span className={`font-bold tracking-wide text-sm whitespace-nowrap ${path === '/rules' ? 'text-blue-500' : 'text-slate-700 dark:text-gray-300 group-hover:text-blue-400'}`}>Learn to play</span>}
          </button>

          {/* Leaderboards */}
          <button onClick={() => navigate('/leaderboards')} className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl transition-all ${isOpen ? 'justify-start' : 'justify-center'} group ${path === '/leaderboards' ? 'bg-yellow-500/10' : 'hover:bg-yellow-500/5'}`}>
            <div className="relative shrink-0">
              <svg xmlns="http://www.w3.org/2000/svg" className={`w-6 h-6 transition-all group-hover:scale-110 ${path === '/leaderboards' ? 'text-yellow-500' : 'text-slate-500 dark:text-gray-400 group-hover:text-yellow-400'}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <path d="M8 21h8" fill="currentColor" fillOpacity="0.2" />
                <path d="M12 17v4" />
                <path d="M7 4h10l3 13H4L7 4z" fill="currentColor" fillOpacity="0.2" />
              </svg>
            </div>
            {isOpen && <span className={`font-bold tracking-wide text-sm whitespace-nowrap ${path === '/leaderboards' ? 'text-yellow-500' : 'text-slate-700 dark:text-gray-300 group-hover:text-yellow-400'}`}>Leaderboards</span>}
          </button>

          {/* Change log */}
          <button onClick={() => navigate('/changelog')} className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl transition-all ${isOpen ? 'justify-start' : 'justify-center'} group ${path === '/changelog' ? 'bg-purple-500/10' : 'hover:bg-purple-500/5'}`}>
            <div className="relative shrink-0">
              <svg xmlns="http://www.w3.org/2000/svg" className={`w-6 h-6 transition-all group-hover:scale-110 ${path === '/changelog' ? 'text-purple-500' : 'text-slate-500 dark:text-gray-400 group-hover:text-purple-400'}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" fill="currentColor" fillOpacity="0.2" />
                <line x1="16" y1="2" x2="16" y2="6" />
                <line x1="8" y1="2" x2="8" y2="6" />
                <line x1="3" y1="10" x2="21" y2="10" />
                <path d="M8 14h.01" strokeWidth={3} />
                <path d="M12 14h.01" strokeWidth={3} />
                <path d="M16 14h.01" strokeWidth={3} />
                <path d="M8 18h.01" strokeWidth={3} />
                <path d="M12 18h.01" strokeWidth={3} />
                <path d="M16 18h.01" strokeWidth={3} />
              </svg>
            </div>
            {isOpen && (
              <div className="flex items-center gap-3">
                <span className={`font-bold tracking-wide text-sm whitespace-nowrap ${path === '/changelog' ? 'text-purple-500' : 'text-slate-700 dark:text-gray-300 group-hover:text-purple-400'}`}>Change log</span>
                <span className="bg-purple-500/20 text-purple-300 text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider border border-purple-500/30 shadow-[0_0_10px_rgba(168,85,247,0.3)]">New</span>
              </div>
            )}
          </button>

          {/* About */}
          <button onClick={() => navigate('/about')} className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl transition-all ${isOpen ? 'justify-start' : 'justify-center'} group ${path === '/about' ? 'bg-teal-500/10' : 'hover:bg-teal-500/5'}`}>
            <div className="relative shrink-0">
              <svg xmlns="http://www.w3.org/2000/svg" className={`w-6 h-6 transition-all group-hover:scale-110 ${path === '/about' ? 'text-teal-500' : 'text-slate-500 dark:text-gray-400 group-hover:text-teal-400'}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" fill="currentColor" fillOpacity="0.2" />
                <line x1="12" y1="16" x2="12" y2="12" />
                <line x1="12" y1="8" x2="12.01" y2="8" strokeWidth={3} />
              </svg>
            </div>
            {isOpen && <span className={`font-bold tracking-wide text-sm whitespace-nowrap ${path === '/about' ? 'text-teal-500' : 'text-slate-700 dark:text-gray-300 group-hover:text-teal-400'}`}>About</span>}
          </button>

          {/* Support / Buy me a coffee */}
          <button onClick={() => window.open('https://buymeacoffee.com', '_blank')} className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl hover:bg-[#FFDD00]/10 transition-all ${isOpen ? 'justify-start' : 'justify-center'} group`}>
            <div className="relative shrink-0">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6 text-slate-500 dark:text-gray-400 group-hover:text-[#FFDD00] group-hover:scale-110 transition-all" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <path d="M17 8h1a4 4 0 1 1 0 8h-1" />
                <path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z" fill="currentColor" fillOpacity="0.2" />
                <line x1="6" y1="2" x2="6" y2="4" />
                <line x1="10" y1="2" x2="10" y2="4" />
                <line x1="14" y1="2" x2="14" y2="4" />
              </svg>
            </div>
            {isOpen && <span className="font-bold text-slate-700 dark:text-gray-300 group-hover:text-[#FFDD00] tracking-wide text-sm whitespace-nowrap">Support us</span>}
          </button>
        </nav>

        {/* Bottom Section */}
        <div className="pb-6 px-2 flex flex-col gap-1">
          {/* Online */}
          <button className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl hover:bg-green-500/10 transition-all ${isOpen ? 'justify-start' : 'justify-center'} group`}>
            <div className="relative shrink-0 flex flex-col items-center justify-center">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6 text-slate-500 dark:text-gray-400 group-hover:text-green-400 group-hover:scale-110 transition-all" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" fill="currentColor" fillOpacity="0.2" />
                <circle cx="9" cy="7" r="4" fill="currentColor" fillOpacity="0.2" />
                <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
              {!isOpen && <span className="absolute -bottom-2 text-[10px] font-black text-green-500 bg-slate-200 dark:bg-black px-1 rounded drop-shadow-[0_0_5px_rgba(34,197,94,0.8)]">26</span>}
            </div>
            {isOpen && (
              <div className="flex justify-between items-center w-full">
                <span className="font-bold text-slate-700 dark:text-gray-300 group-hover:text-green-400 tracking-wide text-sm whitespace-nowrap">Online</span>
                <span className="text-xs font-black text-green-500 bg-green-500/10 px-2 py-0.5 rounded-full drop-shadow-[0_0_5px_rgba(34,197,94,0.4)]">26 Users</span>
              </div>
            )}
          </button>

          {/* Preferences */}
          <button onClick={() => navigate('/preferences')} className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl hover:bg-slate-200/50 dark:hover:bg-gray-500/10 transition-all ${isOpen ? 'justify-start' : 'justify-center'} group`}>
            <div className="relative shrink-0">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6 text-slate-500 dark:text-gray-400 group-hover:text-slate-900 dark:group-hover:text-white group-hover:rotate-90 transition-transform duration-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="3" fill="currentColor" fillOpacity="0.2" />
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
              </svg>
            </div>
            {isOpen && <span className="font-bold text-slate-700 dark:text-gray-300 group-hover:text-slate-900 dark:group-hover:text-white tracking-wide text-sm whitespace-nowrap">Preferences</span>}
          </button>
        </div>
      </div>
    </>
  );
}
