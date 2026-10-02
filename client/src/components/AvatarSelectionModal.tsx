import { useState } from 'react';
import { createPortal } from 'react-dom';

const PRESET_SEEDS = [
  'Felix', 'Luna', 'Jasper', 'Max', 
  'Milo', 'Ruby', 'Cleo', 'Simba', 
  'Nala', 'Loki', 'Bella', 'Charlie',
  'Lily', 'Lucy', 'Oliver', 'Shadow'
];

interface AvatarSelectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (url: string) => void;
  currentUrl: string | null;
}

export default function AvatarSelectionModal({ isOpen, onClose, onSelect, currentUrl }: AvatarSelectionModalProps) {
  const [selected, setSelected] = useState<string | null>(null);

  if (!isOpen) return null;

  return createPortal(
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[9999] flex items-center justify-center p-4 fade-in" role="dialog" aria-modal="true">
      <div className="bg-slate-900 rounded-2xl w-full max-w-lg border border-white/10 shadow-2xl overflow-hidden p-6 relative fade-up">
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white transition-colors"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
        <h2 className="text-xl font-black text-white mb-2">Choose Avatar</h2>
        <p className="text-sm text-slate-400 mb-6">Select a premium avatar for your profile.</p>

        <div className="grid grid-cols-4 gap-4 max-h-[60vh] overflow-y-auto pr-2">
          {PRESET_SEEDS.map(seed => {
            const url = `https://api.dicebear.com/9.x/micah/svg?seed=${seed}&backgroundColor=transparent`;
            const isSelected = selected === url || (!selected && currentUrl === url);
            return (
              <button
                key={seed}
                onClick={() => setSelected(url)}
                className={`aspect-square rounded-2xl p-2 border-2 transition-all duration-300 ${isSelected ? 'border-emerald-500 bg-emerald-500/10 scale-105 shadow-[0_0_15px_rgba(16,185,129,0.3)]' : 'border-white/5 bg-white/5 hover:border-white/20 hover:bg-white/10'}`}
              >
                <img src={url} alt={seed} className="w-full h-full object-contain drop-shadow-md" />
              </button>
            );
          })}
        </div>

        <div className="flex gap-3 mt-6">
          <button 
            onClick={onClose}
            className="flex-1 py-3 font-bold text-gray-300 hover:bg-white/5 rounded-xl transition-colors"
          >
            Cancel
          </button>
          <button 
            onClick={() => selected && onSelect(selected)}
            disabled={!selected}
            className="flex-1 py-3 font-bold text-[#010608] bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 rounded-xl transition-colors shadow-[0_0_15px_rgba(16,185,129,0.3)]"
          >
            Save Avatar
          </button>
        </div>
      </div>
    </div>
  , document.body);
}
