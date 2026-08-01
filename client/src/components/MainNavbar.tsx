import { useNavigate, useLocation } from 'react-router-dom';
import UserMenu from './UserMenu';
import { useAuthStore } from '../store/authStore';

interface MainNavbarProps {
  title?: string;
}

export default function MainNavbar({ title }: MainNavbarProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { token } = useAuthStore();

  return (
    <header className="relative flex-none p-3 sm:p-4 md:px-8 flex justify-between items-center z-50 border-b border-slate-200 dark:border-white/5 bg-white/95 md:bg-white/80 dark:bg-[#0a0a0a]/95 md:dark:bg-[#0a0a0a]/80 md:backdrop-blur-xl shadow-sm">
      <div className="flex items-center gap-2 sm:gap-6">
        <div className="flex items-center gap-3 cursor-pointer group" onClick={() => navigate('/')}>
          <div className="flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 bg-gradient-to-br from-green-500 to-emerald-600 rounded-full shadow-[0_0_15px_rgba(34,197,94,0.4)]">
            <svg viewBox="0 0 100 100" className="w-[60%] h-[60%] text-white group-hover:-translate-y-0.5 transition-transform duration-300" fill="none" stroke="currentColor" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round">
              <path d="M 85,25 C 50,5 15,10 10,50 C 5,85 40,95 70,85 C 85,80 90,65 75,60 C 60,55 50,65 55,75 C 60,80 70,80 70,75"/>
              <path d="M 75,10 C 95,0 100,25 85,35 Z" fill="currentColor" stroke="none"/>
            </svg>
          </div>
          <div className={`font-display text-lg sm:text-xl tracking-[0.2em] text-transparent bg-clip-text bg-gradient-to-r from-slate-900 to-slate-600 dark:from-white dark:to-slate-300 uppercase ${title ? 'hidden md:block' : 'hidden md:block'}`}>
            CHAMELEONS
          </div>
          {title && (
            <>
              <div className="hidden md:block text-slate-300 dark:text-slate-600 font-light mx-1">/</div>
              <div className="font-display text-base sm:text-lg tracking-[0.15em] text-slate-700 dark:text-slate-200 uppercase">
                {title}
              </div>
            </>
          )}
        </div>
        
        {/* Separator */}
        <div className="hidden lg:block w-px h-8 bg-slate-300 dark:bg-white/10 mx-1" />
        
        {/* Navigation Links */}
        <nav className="hidden lg:flex items-center gap-1">
          {[['Rules', '/rules'], ['Leaderboard', '/leaderboards'], ['Changelog', '/changelog'], ['About', '/about'], ['Support', '/support'], ['Profile', '/profile']].map(([label, path]) => (
            <button 
              key={label} 
              onClick={() => navigate(path)} 
              className={`px-4 py-2 rounded-full text-sm font-bold transition-all duration-300 ${
                location.pathname === path 
                  ? 'bg-slate-100 dark:bg-white/10 text-slate-900 dark:text-white shadow-inner' 
                  : 'text-slate-500 dark:text-gray-400 hover:bg-slate-50 dark:hover:bg-white/5 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </nav>
      </div>
      
      <div className="flex items-center gap-3 z-20">
        {!token ? (
          <button 
            onClick={() => navigate('/login')}
            className="px-5 py-2 sm:px-6 sm:py-2.5 bg-green-500 hover:bg-green-400 text-slate-950 font-black text-xs sm:text-sm rounded-full transition-all shadow-[0_0_15px_rgba(34,197,94,0.3)] hover:shadow-[0_0_25px_rgba(34,197,94,0.5)]"
          >
            Log in / Play
          </button>
        ) : (
          <div className="flex items-center gap-3">
            <button onClick={() => navigate('/lobby')} className="px-5 py-2 bg-green-500 hover:bg-green-400 text-slate-950 rounded-full text-xs font-black tracking-widest shadow-[0_0_15px_rgba(34,197,94,0.3)] hidden sm:block">
              PLAY NOW
            </button>
            <UserMenu />
          </div>
        )}
      </div>
    </header>
  );
}
