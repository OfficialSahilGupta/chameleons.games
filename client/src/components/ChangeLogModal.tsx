interface ChangeLogModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function ChangeLogModal({ isOpen, onClose }: ChangeLogModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 fade-up">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-2xl bg-slate-900 border border-green-500/30 rounded-2xl shadow-[0_0_50px_rgba(34,197,94,0.15)] overflow-hidden flex flex-col max-h-[85vh]">
        <div className="p-6 border-b border-white/10 flex justify-between items-center bg-slate-950/50">
          <h2 className="text-2xl font-black text-white tracking-wide">
            CHANGE LOG
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-6 space-y-8 no-scrollbar">
          
          <div className="relative pl-6 border-l-2 border-green-500">
            <div className="absolute -left-[9px] top-0 w-4 h-4 bg-green-500 rounded-full border-4 border-slate-900" />
            <h3 className="text-xl font-bold text-white mb-1">v2.0 - The Visual Overhaul</h3>
            <span className="text-sm font-bold text-green-400 uppercase tracking-widest">July 26, 2026</span>
            <ul className="mt-4 space-y-2 text-gray-300">
              <li className="flex items-start gap-2">
                <span className="text-green-500 mt-1">✦</span> Added fully responsive Sidebar Navigation with beautiful dual-tone SVGs.
              </li>
              <li className="flex items-start gap-2">
                <span className="text-green-500 mt-1">✦</span> Implemented Player Profiles directly in the Landing Page.
              </li>
              <li className="flex items-start gap-2">
                <span className="text-green-500 mt-1">✦</span> Global Leaderboards, Change Logs, and Preferences modals added.
              </li>
              <li className="flex items-start gap-2">
                <span className="text-green-500 mt-1">✦</span> Brand new transparent favicon with edge refinement.
              </li>
            </ul>
          </div>

          <div className="relative pl-6 border-l-2 border-gray-700">
            <div className="absolute -left-[9px] top-0 w-4 h-4 bg-gray-600 rounded-full border-4 border-slate-900" />
            <h3 className="text-xl font-bold text-gray-400 mb-1">v1.1 - Multiplayer Core</h3>
            <span className="text-sm font-bold text-gray-500 uppercase tracking-widest">July 10, 2026</span>
            <ul className="mt-4 space-y-2 text-gray-500">
              <li className="flex items-start gap-2">
                <span className="text-gray-600 mt-1">✦</span> WebSockets integrated for real-time multiplayer synchronization.
              </li>
              <li className="flex items-start gap-2">
                <span className="text-gray-600 mt-1">✦</span> Room creation and word category selection.
              </li>
            </ul>
          </div>

        </div>
      </div>
    </div>
  );
}
