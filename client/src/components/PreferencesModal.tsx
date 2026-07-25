import { useState } from 'react';

interface PreferencesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function PreferencesModal({ isOpen, onClose }: PreferencesModalProps) {
  const [sfx, setSfx] = useState(true);
  const [music, setMusic] = useState(true);
  const [animations, setAnimations] = useState(true);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 fade-up">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md bg-slate-900 border border-green-500/30 rounded-2xl shadow-[0_0_50px_rgba(34,197,94,0.15)] overflow-hidden flex flex-col">
        <div className="p-6 border-b border-white/10 flex justify-between items-center bg-slate-950/50">
          <h2 className="text-xl font-black text-white tracking-wide">
            PREFERENCES
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="p-8 space-y-6">
          
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-white text-lg">Sound Effects</h3>
              <p className="text-sm text-gray-500">UI clicks and game alerts</p>
            </div>
            <button 
              onClick={() => setSfx(!sfx)} 
              className={`w-12 h-6 rounded-full transition-colors relative ${sfx ? 'bg-green-500' : 'bg-gray-700'}`}
            >
              <div className={`w-4 h-4 rounded-full bg-white absolute top-1 transition-transform ${sfx ? 'translate-x-7' : 'translate-x-1'}`} />
            </button>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-white text-lg">Music</h3>
              <p className="text-sm text-gray-500">Background ambiance</p>
            </div>
            <button 
              onClick={() => setMusic(!music)} 
              className={`w-12 h-6 rounded-full transition-colors relative ${music ? 'bg-green-500' : 'bg-gray-700'}`}
            >
              <div className={`w-4 h-4 rounded-full bg-white absolute top-1 transition-transform ${music ? 'translate-x-7' : 'translate-x-1'}`} />
            </button>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-white text-lg">Animations</h3>
              <p className="text-sm text-gray-500">Smooth visual transitions</p>
            </div>
            <button 
              onClick={() => setAnimations(!animations)} 
              className={`w-12 h-6 rounded-full transition-colors relative ${animations ? 'bg-green-500' : 'bg-gray-700'}`}
            >
              <div className={`w-4 h-4 rounded-full bg-white absolute top-1 transition-transform ${animations ? 'translate-x-7' : 'translate-x-1'}`} />
            </button>
          </div>

        </div>
      </div>
    </div>
  );
}
