import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import SidebarMenu from './SidebarMenu';

interface PageLayoutProps {
  children: ReactNode;
  title?: string;
  fullWidth?: boolean;
}

export default function PageLayout({ children, title, fullWidth = false }: PageLayoutProps) {
  const navigate = useNavigate();
  return (
    <div className="flex w-full h-[100dvh] bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white overflow-hidden relative font-sans pb-16 md:pb-0 md:pl-20 flex-col">
      <SidebarMenu />
      
      {/* Background styling for all pages */}
      <style>{`
        @keyframes camouflage {
          0%   { filter: hue-rotate(0deg)   brightness(1);   }
          25%  { filter: hue-rotate(90deg)  brightness(1.2); }
          50%  { filter: hue-rotate(180deg) brightness(0.9); }
          75%  { filter: hue-rotate(270deg) brightness(1.1); }
          100% { filter: hue-rotate(360deg) brightness(1);   }
        }
        .animate-camouflage {
          animation: camouflage 20s infinite alternate linear;
        }
        .fade-up {
          animation: fadeUp 0.5s ease-out forwards;
        }
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
      
      {/* ambient blobs */}
      <div className="absolute top-[-20%] left-[-10%] w-[70vw] h-[70vw] bg-green-900/10 rounded-full blur-[60px] md:blur-[150px] mix-blend-screen md:animate-camouflage pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[60vw] h-[60vw] bg-teal-900/10 rounded-full blur-[40px] md:blur-[120px] mix-blend-screen pointer-events-none" />

      {title && (
        <header className="relative flex-none p-4 md:p-6 lg:px-12 flex justify-between items-center z-20 border-b border-slate-200 dark:border-slate-700 bg-white/95 md:bg-white/80 dark:bg-slate-900/95 md:dark:bg-slate-900/80 md:backdrop-blur-md">
          <div className="flex flex-col cursor-pointer z-10" onClick={() => navigate('/')}>
            <div className="font-display text-xl sm:text-2xl tracking-[0.2em] text-slate-800 dark:text-slate-100 uppercase transition-colors hover:text-green-600 dark:hover:text-green-400">
              CHAMELEONS
            </div>
          </div>

          <div className="absolute left-1/2 -translate-x-1/2 z-10 pointer-events-none w-auto max-w-[50%] text-center hidden sm:block">
            <h1 className="font-display tracking-[0.25em] text-lg sm:text-2xl xl:text-3xl uppercase text-transparent bg-clip-text bg-gradient-to-r from-green-500 to-emerald-600 dark:from-green-400 dark:to-emerald-400 drop-shadow-sm truncate">
              {title}
            </h1>
          </div>
          
          <div className="sm:hidden z-10 ml-auto max-w-[50%] text-right pointer-events-none">
            <h1 className="font-display tracking-[0.1em] text-sm uppercase text-transparent bg-clip-text bg-gradient-to-r from-green-500 to-emerald-600 dark:from-green-400 dark:to-emerald-400 truncate">
              {title}
            </h1>
          </div>
        </header>
      )}

      <div className="flex-1 min-h-0 overflow-hidden z-10 px-4 md:px-8 py-4 md:py-8">
        <div className={`h-full flex flex-col fade-up ${fullWidth ? 'w-full' : 'mx-auto max-w-4xl'}`}>
          <div className="flex-1 w-full h-full overflow-y-auto no-scrollbar pb-4 pr-2">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
