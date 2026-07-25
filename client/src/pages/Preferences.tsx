import { useState } from 'react';
import PageLayout from '../components/PageLayout';

export default function Preferences() {
  const [sfx, setSfx] = useState(true);
  const [music, setMusic] = useState(true);
  const [animations, setAnimations] = useState(true);

  return (
    <PageLayout title="Preferences">
      <div className="bg-slate-900 border border-green-500/30 rounded-3xl shadow-[0_0_50px_rgba(34,197,94,0.1)] overflow-hidden max-w-2xl mx-auto">
        <div className="p-8 md:p-12 space-y-10">
          
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-black text-white text-xl md:text-2xl tracking-wide">Sound Effects</h3>
              <p className="text-sm md:text-base text-gray-500 mt-1">UI clicks and game alerts</p>
            </div>
            <button 
              onClick={() => setSfx(!sfx)} 
              className={`w-14 h-7 rounded-full transition-colors relative ${sfx ? 'bg-green-500 shadow-[0_0_15px_rgba(34,197,94,0.4)]' : 'bg-gray-700'}`}
            >
              <div className={`w-5 h-5 rounded-full bg-white absolute top-1 transition-transform ${sfx ? 'translate-x-8' : 'translate-x-1'}`} />
            </button>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-black text-white text-xl md:text-2xl tracking-wide">Music</h3>
              <p className="text-sm md:text-base text-gray-500 mt-1">Background ambiance</p>
            </div>
            <button 
              onClick={() => setMusic(!music)} 
              className={`w-14 h-7 rounded-full transition-colors relative ${music ? 'bg-green-500 shadow-[0_0_15px_rgba(34,197,94,0.4)]' : 'bg-gray-700'}`}
            >
              <div className={`w-5 h-5 rounded-full bg-white absolute top-1 transition-transform ${music ? 'translate-x-8' : 'translate-x-1'}`} />
            </button>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-black text-white text-xl md:text-2xl tracking-wide">Animations</h3>
              <p className="text-sm md:text-base text-gray-500 mt-1">Smooth visual transitions</p>
            </div>
            <button 
              onClick={() => setAnimations(!animations)} 
              className={`w-14 h-7 rounded-full transition-colors relative ${animations ? 'bg-green-500 shadow-[0_0_15px_rgba(34,197,94,0.4)]' : 'bg-gray-700'}`}
            >
              <div className={`w-5 h-5 rounded-full bg-white absolute top-1 transition-transform ${animations ? 'translate-x-8' : 'translate-x-1'}`} />
            </button>
          </div>

        </div>
      </div>
    </PageLayout>
  );
}
