interface RulesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function RulesModal({ isOpen, onClose }: RulesModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-md" onClick={onClose} />
      
      {/* Modal */}
      <div className="relative w-full max-w-lg bg-slate-900/60 border border-slate-700/50 rounded-2xl shadow-[0_0_80px_rgba(15,23,42,0.8),inset_0_1px_0_rgba(255,255,255,0.05)] backdrop-blur-2xl flex flex-col max-h-[90vh] transform transition-all fade-up">
        {/* Top accent line */}
        <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-green-500/80 to-transparent" />

        <div className="p-6 border-b border-white/5 flex justify-between items-center shrink-0 relative">
          <h2 className="text-xl font-black tracking-[0.2em] text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-emerald-600 uppercase flex items-center gap-3">
            <svg className="w-5 h-5 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            HOW TO PLAY
          </h2>
          <button aria-label="Close rules" onClick={onClose} className="text-gray-500 hover:text-white hover:bg-white/5 p-2 rounded-full transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-6 overflow-y-auto flex-1 custom-scrollbar text-gray-300 space-y-6 text-sm md:text-base leading-relaxed">
          
          <div className="flex items-start gap-4">
            <div className="w-8 h-8 rounded-full bg-green-500/20 text-green-400 flex items-center justify-center shrink-0 font-black border border-green-500/30">1</div>
            <div>
              <strong className="text-white block mb-1">The Secret Word</strong>
              Everyone in the room receives a secret word, except for one person: <strong className="text-green-500">The Chameleon</strong>.
            </div>
          </div>

          <div className="flex items-start gap-4">
            <div className="w-8 h-8 rounded-full bg-green-500/20 text-green-400 flex items-center justify-center shrink-0 font-black border border-green-500/30">2</div>
            <div>
              <strong className="text-white block mb-1">Prove You Know It</strong>
              Going around the room, each player says exactly <strong className="text-white">one word</strong> related to the secret word to prove they aren't the Chameleon.
            </div>
          </div>

          <div className="flex items-start gap-4">
            <div className="w-8 h-8 rounded-full bg-green-500/20 text-green-400 flex items-center justify-center shrink-0 font-black border border-green-500/30">3</div>
            <div>
              <strong className="text-white block mb-1">Blend In</strong>
              If you are the Chameleon, listen carefully to the other words, figure out the secret word, and say something convincing to blend in!
            </div>
          </div>

          <div className="flex items-start gap-4">
            <div className="w-8 h-8 rounded-full bg-green-500/20 text-green-400 flex items-center justify-center shrink-0 font-black border border-green-500/30">4</div>
            <div>
              <strong className="text-white block mb-1">Vote & Reveal</strong>
              After everyone speaks, the group votes on who they think is the Chameleon. If the Chameleon is caught, they have one final chance to steal the win by guessing the secret word!
            </div>
          </div>

        </div>

        <div className="p-6 border-t border-slate-700/50 bg-slate-900/60 flex justify-end shrink-0">
          <button 
            onClick={onClose}
            className="w-full px-8 py-3 rounded-xl font-bold tracking-widest uppercase text-xs bg-green-500 hover:bg-green-400 text-black shadow-[0_0_20px_rgba(34,197,94,0.3)] hover:shadow-[0_0_30px_rgba(74,222,128,0.5)] transition-all hover:scale-[1.02] active:scale-[0.98]"
          >
            GOT IT
          </button>
        </div>
      </div>
    </div>
  );
}
