import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import SidebarMenu from './SidebarMenu';
import MainNavbar from './MainNavbar';

interface PageLayoutProps {
  theme?: 'classic' | 'girgit';
  children: ReactNode;
  title?: string;
  fullWidth?: boolean;
}

export default function PageLayout({ children, title, fullWidth = false, theme = 'classic' }: PageLayoutProps) {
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
      {theme === 'classic' ? (
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute top-[-20%] left-[-10%] w-[70vw] h-[70vw] bg-green-900/10 rounded-full blur-[60px] md:blur-[150px] mix-blend-screen md:animate-camouflage" />
          <div className="absolute bottom-[-20%] right-[-10%] w-[60vw] h-[60vw] bg-teal-900/10 rounded-full blur-[40px] md:blur-[120px] mix-blend-screen" />
        </div>
      ) : (
        <div data-theme="girgit" className="absolute inset-0 pointer-events-none overflow-hidden bg-girgit-bg">
          <div className="absolute -top-1/4 -left-1/4 w-[60vw] h-[60vw] bg-girgit-surface-2 opacity-35 rounded-full blur-[130px]" />
          <div className="absolute -bottom-1/4 -right-1/4 w-[60vw] h-[60vw] bg-girgit-muted opacity-20 rounded-full blur-[130px]" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[70vw] h-[70vw] bg-girgit-accent-glow opacity-20 rounded-full blur-[150px]" />
        </div>
      )}

      <MainNavbar title={title} />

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
