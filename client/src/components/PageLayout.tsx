import type { ReactNode } from 'react';
import SidebarMenu from './SidebarMenu';

interface PageLayoutProps {
  children: ReactNode;
  title?: string;
  fullWidth?: boolean;
}

export default function PageLayout({ children, title, fullWidth = false }: PageLayoutProps) {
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
      <div className="absolute top-[-20%] left-[-10%] w-[70vw] h-[70vw] bg-green-900/10 rounded-full blur-[150px] mix-blend-screen animate-camouflage pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[60vw] h-[60vw] bg-teal-900/10 rounded-full blur-[120px] mix-blend-screen pointer-events-none" />

      {title && (
        <header className="flex-none p-6 md:px-12 flex justify-between items-center z-20 border-b border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md">
          <div className="font-black text-2xl tracking-[0.2em] text-transparent bg-clip-text bg-gradient-to-r from-green-500 to-emerald-600 dark:from-green-400 dark:to-emerald-600 uppercase">
            {title}
          </div>
        </header>
      )}

      <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar z-10 px-4 md:px-12 py-8">
        <div className={`mx-auto fade-up ${fullWidth ? 'w-full max-w-7xl' : 'max-w-4xl'}`}>
          {children}
        </div>
      </div>
    </div>
  );
}
