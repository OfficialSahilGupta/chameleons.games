import { useState } from 'react';
import { createPortal } from 'react-dom';

const FEMALE_AVATARS = Array.from({ length: 20 }, (_, i) => `/avatars/female/${i + 1}.webp`);
const MALE_AVATARS = Array.from({ length: 20 }, (_, i) => `/avatars/male/${i + 1}.webp`);

interface AvatarSelectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (url: string) => void;
  currentUrl: string | null;
}

export default function AvatarSelectionModal({ isOpen, onClose, onSelect, currentUrl }: AvatarSelectionModalProps) {
  const [selected, setSelected] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'female' | 'male'>('female');

  if (!isOpen) return null;

  const currentAvatars = activeTab === 'female' ? FEMALE_AVATARS : MALE_AVATARS;

  return createPortal(
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[9999] flex items-center justify-center p-4 fade-in" role="dialog" aria-modal="true">
      <div className="bg-slate-900 rounded-2xl w-full max-w-lg border border-white/10 shadow-2xl overflow-hidden p-6 relative fade-up flex flex-col max-h-[90vh]">
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white transition-colors"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
        <h2 className="text-xl font-black text-white mb-2">Choose Avatar</h2>
        <p className="text-sm text-slate-400 mb-4">Select a premium avatar for your profile.</p>

        {/* Tabs */}
        <div className="flex gap-2 mb-4">
          <button
            onClick={() => setActiveTab('female')}
            className={`flex-1 py-2 font-bold rounded-lg transition-colors ${activeTab === 'female' ? 'bg-emerald-500 text-[#010608] shadow-[0_0_10px_rgba(16,185,129,0.3)]' : 'bg-white/5 text-slate-300 hover:bg-white/10'}`}
          >
            Women
          </button>
          <button
            onClick={() => setActiveTab('male')}
            className={`flex-1 py-2 font-bold rounded-lg transition-colors ${activeTab === 'male' ? 'bg-emerald-500 text-[#010608] shadow-[0_0_10px_rgba(16,185,129,0.3)]' : 'bg-white/5 text-slate-300 hover:bg-white/10'}`}
          >
            Men
          </button>
        </div>

        <div className="grid grid-cols-4 sm:grid-cols-5 gap-3 overflow-y-auto pr-2 flex-1 min-h-0">
          {currentAvatars.map(url => {
            const isSelected = selected === url || (!selected && currentUrl === url);
            return (
              <button
                key={url}
                onClick={() => setSelected(url)}
                className={`aspect-square rounded-2xl p-1 sm:p-2 border-2 transition-all duration-300 overflow-hidden ${isSelected ? 'border-emerald-500 bg-emerald-500/10 scale-105 shadow-[0_0_15px_rgba(16,185,129,0.3)]' : 'border-white/5 bg-white/5 hover:border-white/20 hover:bg-white/10'}`}
              >
                <img src={url} alt="avatar" className="w-full h-full object-cover rounded-xl drop-shadow-md" />
              </button>
            );
          })}
        </div>

        <div className="flex gap-3 mt-6 pt-2">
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
