import PageLayout from '../components/PageLayout';

export default function About() {
  return (
    <PageLayout title="About Chameleons">
      <div className="w-full flex flex-col items-center pb-12 pt-8">
          <div className="w-32 h-32 rounded-full bg-green-500/10 flex items-center justify-center border border-green-500/30 shadow-[0_0_30px_rgba(34,197,94,0.2)] mb-4">
            <svg viewBox="0 0 100 100" className="w-20 h-20 text-green-400" fill="currentColor">
              <path d="M 85,25 C 50,5 15,10 10,50 C 5,85 40,95 70,85 C 85,80 90,65 75,60 C 60,55 50,65 55,75 C 60,80 70,80 70,75" fill="none" stroke="currentColor" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M 75,10 C 95,0 100,25 85,35 Z" fill="currentColor" />
              <circle cx="88" cy="18" r="4" fill="#050505" />
            </svg>
          </div>
          
          <h3 className="text-3xl md:text-4xl font-black text-slate-900 dark:text-white tracking-tight">The Ultimate Social Deduction Game</h3>
          <p className="text-lg md:text-xl text-slate-500 dark:text-gray-400 leading-relaxed max-w-2xl font-light">
            Chameleons is a fast-paced game of deception. Everyone knows the secret word except for the Chameleon. Blend in, manipulate the truth, or hunt down the liar.
          </p>
          
          <div className="w-full max-w-2xl text-center pt-12 mt-12 border-t border-slate-200 dark:border-white/5 flex flex-col gap-3">
            <p className="text-sm md:text-base font-bold text-slate-400 dark:text-gray-500 uppercase tracking-widest">Created with ❤️ by the Antigravity AI Team</p>
            <p className="text-xs font-medium text-gray-600 tracking-widest">VERSION 2.0.0</p>
          </div>
        {/* End of content */}
      </div>
    </PageLayout>
  );
}
