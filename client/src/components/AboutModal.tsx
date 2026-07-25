interface AboutModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function AboutModal({ isOpen, onClose }: AboutModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 fade-up">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-lg bg-slate-900 border border-green-500/30 rounded-2xl shadow-[0_0_50px_rgba(34,197,94,0.15)] overflow-hidden flex flex-col">
        <div className="p-6 border-b border-white/10 flex justify-between items-center bg-slate-950/50">
          <h2 className="text-2xl font-black text-white tracking-wide">
            ABOUT CHAMELEONS
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="p-8 space-y-6 text-center flex flex-col items-center">
          <div className="w-24 h-24 rounded-full bg-green-500/10 flex items-center justify-center border border-green-500/30 shadow-[0_0_20px_rgba(34,197,94,0.2)] mb-2">
            <svg viewBox="0 0 100 100" className="w-14 h-14 text-green-400" fill="currentColor">
              <path d="M 85,25 C 50,5 15,10 10,50 C 5,85 40,95 70,85 C 85,80 90,65 75,60 C 60,55 50,65 55,75 C 60,80 70,80 70,75" fill="none" stroke="currentColor" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M 75,10 C 95,0 100,25 85,35 Z" fill="currentColor" />
              <circle cx="88" cy="18" r="4" fill="#050505" />
            </svg>
          </div>
          
          <h3 className="text-xl font-bold text-white">The Ultimate Social Deduction Game</h3>
          <p className="text-gray-400 leading-relaxed max-w-sm">
            Chameleons is a fast-paced game of deception. Everyone knows the secret word except for the Chameleon. Blend in, manipulate the truth, or hunt down the liar.
          </p>
          
          <div className="w-full pt-6 border-t border-white/5 mt-4 flex flex-col gap-2">
            <p className="text-sm font-bold text-gray-500">Created with ❤️ by the Antigravity AI Team</p>
            <p className="text-xs text-gray-600">Version 2.0.0</p>
          </div>
        </div>
      </div>
    </div>
  );
}
