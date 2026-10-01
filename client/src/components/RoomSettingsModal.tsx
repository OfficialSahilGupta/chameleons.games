import { useState, useEffect } from 'react';

interface RoomSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (settings: any) => void;
  initialSettings?: any;
  isCreateMode?: boolean;
}

export default function RoomSettingsModal({ isOpen, onClose, onSave, initialSettings, isCreateMode = false }: RoomSettingsModalProps) {
  const [categories, setCategories] = useState<any[]>([]);
  
  const [name, setName] = useState('');
  const [maxPlayers, setMaxPlayers] = useState(8);
  const [roundCount, setRoundCount] = useState(5);
  const [timerSeconds, setTimerSeconds] = useState(30);
  const [discussionSeconds, setDiscussionSeconds] = useState(180);
  const [votingSeconds, setVotingSeconds] = useState(30);
  const [turnMode, setTurnMode] = useState('simultaneous');
  const [enabledCategories, setEnabledCategories] = useState<string[]>([]);
  const [isPrivate, setIsPrivate] = useState(false);
  const [password, setPassword] = useState('');
  const [allowSpectators, setAllowSpectators] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch((import.meta.env.PROD ? "" : `http://${window.location.hostname}:4001`) + '/api/categories')
      .then(res => res.json(), { credentials: 'include' })
      .then(data => {
        const sortedData = data.sort((a: any, b: any) => {
          if (a.name === 'Marvel') return 1;
          if (b.name === 'Marvel') return -1;
          return 0;
        });
        setCategories(sortedData);
        if (isCreateMode && sortedData.length > 0 && enabledCategories.length === 0) {
          // Pre-select first category by default
          setEnabledCategories([sortedData[0].name]);
        }
      })
      .catch(() => setError('Failed to load categories.'));
  }, []);

  useEffect(() => {
    if (initialSettings) {
      if (initialSettings.name) setName(initialSettings.name);
      if (initialSettings.settings) {
        setMaxPlayers(initialSettings.settings.maxPlayers || 8);
        setRoundCount(initialSettings.settings.roundCount || 5);
        setTimerSeconds(initialSettings.settings.timerSeconds || 30);
        setDiscussionSeconds(initialSettings.settings.discussionSeconds || 180);
        setVotingSeconds(initialSettings.settings.votingSeconds || 30);
        setTurnMode(initialSettings.settings.turnMode || 'simultaneous');
        setEnabledCategories(initialSettings.settings.enabledCategories || []);
        setIsPrivate(initialSettings.settings.isPrivate || false);
        setPassword(initialSettings.settings.password || '');
        setAllowSpectators(initialSettings.settings.allowSpectators || false);
      }
    }
  }, [initialSettings, isOpen]);

  if (!isOpen) return null;

  const handleToggleCategory = (catName: string) => {
    setEnabledCategories([catName]);
    setError(null);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (enabledCategories.length === 0) {
      setError("Please select at least one category.");
      return;
    }
    
    onSave({
      name,
      maxPlayers,
      roundCount,
      timerSeconds,
      discussionSeconds,
      votingSeconds,
      turnMode,
      enabledCategories,
      isPrivate,
      password,
      allowSpectators,
    });
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="room-settings-title">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-slate-100/90 dark:bg-slate-950/90" onClick={onClose} />
      
      {/* Modal */}
      <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 md:dark:bg-slate-900/60 border border-slate-700/50 rounded-2xl shadow-[0_0_80px_rgba(15,23,42,0.8),inset_0_1px_0_rgba(255,255,255,0.05)] md:backdrop-blur-2xl flex flex-col max-h-[90dvh] overflow-hidden transform transition-all">
        {/* Top accent line */}
        <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-green-500/80 to-transparent" />

        <div className="p-6 border-b border-slate-200 dark:border-white/5 flex justify-between items-center shrink-0 relative">
          <h2 id="room-settings-title" className="text-xl font-black tracking-[0.2em] text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-emerald-600 uppercase flex items-center gap-3">
            <svg className="w-5 h-5 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            {isCreateMode ? 'CREATE ROOM' : 'ROOM SETTINGS'}
          </h2>
          <button aria-label="Close settings" onClick={onClose} className="text-slate-400 dark:text-gray-500 hover:text-slate-900 dark:text-white hover:bg-slate-100 dark:hover:bg-white/5 p-2 rounded-full transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-6 overflow-y-auto flex-1 custom-scrollbar">
          {error && (
            <div className="mb-6 flex items-start gap-2 p-3 rounded-lg border border-red-500/30 bg-red-500/10 text-red-400">
              <svg className="w-5 h-5 shrink-0 mt-0.5 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <div className="text-sm font-bold">{error}</div>
            </div>
          )}
          <form id="room-settings-form" onSubmit={handleSave} className="flex flex-col gap-8">
            
            {/* Room Name */}
            <div>
              <label htmlFor="room-name-input" className="block text-[10px] text-slate-500 dark:text-gray-400 font-bold tracking-widest uppercase mb-2">Room Name</label>
              <div className="relative">
                <input 
                  id="room-name-input"
                  type="text" 
                  value={name}
                  onChange={e => setName(e.target.value)}
                  required
                  maxLength={30}
                  className="w-full bg-slate-100 dark:bg-slate-800/40 border border-slate-600/30 rounded-xl p-4 focus:outline-none focus:border-green-500 focus:bg-slate-100 dark:focus:bg-slate-800/60 text-slate-900 dark:text-white font-mono text-lg transition-all peer"
                  placeholder="e.g. ALPHA SITE"
                />
                <div className="absolute inset-0 rounded-xl pointer-events-none border border-green-500/0 peer-focus:border-green-500/50 peer-focus:shadow-[inset_0_0_15px_rgba(34,197,94,0.1)] transition-all" />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Max Players */}
              <div>
                <label htmlFor="capacity-slider" className="block text-[10px] text-slate-500 dark:text-gray-400 font-bold tracking-widest uppercase mb-2">Capacity (2-20)</label>
                <div className="relative">
                  <input 
                    id="capacity-slider"
                    type="range" 
                    min="3" max="20" 
                    value={maxPlayers}
                    onChange={e => setMaxPlayers(parseInt(e.target.value))}
                    className="w-full accent-green-500 h-2 bg-slate-100 dark:bg-slate-800/50 rounded-lg appearance-none cursor-pointer"
                  />
                  <div className="text-slate-900 dark:text-white text-xs mt-2">{maxPlayers} players</div>
                </div>
              </div>

              {/* Rounds */}
              <div>
                <label className="block text-[10px] text-slate-500 dark:text-gray-400 font-bold tracking-widest uppercase mb-2">Number of Rounds</label>
                <div className="grid grid-cols-4 gap-2">
                  {[3, 5, 10, 15].map(n => (
                    <button
                      key={n}
                      type="button"
                      aria-pressed={roundCount === n}
                      onClick={() => setRoundCount(n)}
                      className={`py-3 rounded-xl font-black text-lg font-mono transition-all border ${
                        roundCount === n
                          ? 'bg-green-500/20 border-green-500 text-green-400 shadow-[0_0_12px_rgba(34,197,94,0.3)]'
                          : 'bg-slate-100 dark:bg-slate-800/40 border-slate-600/30 text-slate-700 dark:text-gray-300 hover:border-green-500/50 hover:bg-slate-200 dark:hover:bg-slate-800/60'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>


              {/* Timer */}
              <div>
                <label className="block text-[10px] text-slate-500 dark:text-gray-400 font-bold tracking-widest uppercase mb-2">Clue Writing Timer</label>
                <div className="flex bg-slate-100 dark:bg-slate-800/40 p-1.5 rounded-xl border border-slate-600/30 gap-1">
                  {[15, 30, 45, 60].map(val => (
                    <button
                      key={val}
                      type="button"
                      aria-pressed={timerSeconds === val}
                      onClick={() => setTimerSeconds(val)}
                      className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all ${
                        timerSeconds === val 
                          ? 'bg-green-500 text-slate-900 shadow-[0_0_10px_rgba(34,197,94,0.3)]' 
                          : 'text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-700/50'
                      }`}
                    >
                      {val}s
                    </button>
                  ))}
                </div>
              </div>

              {/* Discussion Timer */}
              <div>
                <label className="block text-[10px] text-slate-500 dark:text-gray-400 font-bold tracking-widest uppercase mb-2">Discussion Timer</label>
                <div className="flex bg-slate-100 dark:bg-slate-800/40 p-1.5 rounded-xl border border-slate-600/30 gap-1">
                  {[120, 180, 240, 300].map(val => (
                    <button
                      key={val}
                      type="button"
                      aria-pressed={discussionSeconds === val}
                      onClick={() => setDiscussionSeconds(val)}
                      className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all ${
                        discussionSeconds === val 
                          ? 'bg-green-500 text-slate-900 shadow-[0_0_10px_rgba(34,197,94,0.3)]' 
                          : 'text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-700/50'
                      }`}
                    >
                      {val}s
                    </button>
                  ))}
                </div>
              </div>

              {/* Voting Timer */}
              <div>
                <label className="block text-[10px] text-slate-500 dark:text-gray-400 font-bold tracking-widest uppercase mb-2">Voting Timer</label>
                <div className="flex bg-slate-100 dark:bg-slate-800/40 p-1.5 rounded-xl border border-slate-600/30 gap-1">
                  {[15, 30, 45, 60].map(val => (
                    <button
                      key={val}
                      type="button"
                      aria-pressed={votingSeconds === val}
                      onClick={() => setVotingSeconds(val)}
                      className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all ${
                        votingSeconds === val 
                          ? 'bg-green-500 text-slate-900 shadow-[0_0_10px_rgba(34,197,94,0.3)]' 
                          : 'text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-700/50'
                      }`}
                    >
                      {val}s
                    </button>
                  ))}
                </div>
              </div>

              {/* Turn Mode */}
              <div>
                <label className="block text-[10px] text-slate-500 dark:text-gray-400 font-bold tracking-widest uppercase mb-2">Turn Mode</label>
                <div className="flex bg-slate-100 dark:bg-slate-800/40 p-1.5 rounded-xl border border-slate-600/30 gap-1">
                  {[
                    { id: 'simultaneous', label: 'Simultaneous' },
                    { id: 'sequential', label: 'Turn by Turn' }
                  ].map(mode => (
                    <button
                      key={mode.id}
                      type="button"
                      aria-pressed={turnMode === mode.id}
                      onClick={() => setTurnMode(mode.id)}
                      className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all ${
                        turnMode === mode.id 
                          ? 'bg-green-500 text-slate-900 shadow-[0_0_10px_rgba(34,197,94,0.3)]' 
                          : 'text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-700/50'
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Privacy Checkboxes */}
            <div className="grid grid-cols-2 gap-2 sm:gap-4">
              <div className="flex flex-col bg-slate-100 dark:bg-slate-800/20 p-3 sm:p-5 rounded-xl border border-slate-200 dark:border-white/5 relative">
                <div className="flex flex-col gap-3 sm:gap-4 h-full">
                  <label className="relative flex items-center gap-2 sm:gap-4 cursor-pointer group">
                    <input 
                      type="checkbox"
                      checked={isPrivate}
                      onChange={e => setIsPrivate(e.target.checked)}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10 m-0"
                    />
                    <div className={`w-6 h-6 shrink-0 rounded flex items-center justify-center transition-all ${isPrivate ? 'bg-green-500 border-green-500 shadow-[0_0_15px_rgba(34,197,94,0.4)]' : 'bg-slate-100 dark:bg-slate-800/60 border border-slate-600/50 group-hover:border-green-500/50'}`}>
                      {isPrivate && <svg className="w-4 h-4 text-black" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>}
                    </div>
                    <span className="text-slate-900 dark:text-white text-xs sm:text-base font-bold tracking-wider group-hover:text-green-100 transition-colors leading-tight">Private Room</span>
                  </label>
                  {isPrivate && (
                    <div className="relative mt-2 sm:mt-auto">
                      <input 
                        type="text" 
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        placeholder="PASSWORD..."
                        className="w-full bg-slate-100 dark:bg-slate-800/40 border border-slate-600/30 rounded-lg p-3 focus:outline-none focus:border-green-500 text-slate-900 dark:text-white font-mono text-sm tracking-widest uppercase transition-all peer"
                      />
                      <div className="absolute inset-0 rounded-lg pointer-events-none border border-green-500/0 peer-focus:border-green-500/50 peer-focus:shadow-[inset_0_0_10px_rgba(34,197,94,0.1)] transition-all" />
                    </div>
                  )}
                </div>
              </div>
              
              <div className="flex flex-col bg-slate-100 dark:bg-slate-800/20 p-3 sm:p-5 rounded-xl border border-slate-200 dark:border-white/5">
                <label className="relative flex items-center gap-2 sm:gap-4 cursor-pointer group">
                  <input 
                    type="checkbox"
                    checked={allowSpectators}
                    onChange={e => setAllowSpectators(e.target.checked)}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10 m-0"
                  />
                  <div className={`w-6 h-6 shrink-0 rounded flex items-center justify-center transition-all ${allowSpectators ? 'bg-green-500 border-green-500 shadow-[0_0_15px_rgba(34,197,94,0.4)]' : 'bg-slate-100 dark:bg-slate-800/60 border border-slate-600/50 group-hover:border-green-500/50'}`}>
                    {allowSpectators && <svg className="w-4 h-4 text-black" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>}
                  </div>
                  <span className="text-slate-900 dark:text-white text-xs sm:text-base font-bold tracking-wider group-hover:text-green-100 transition-colors leading-tight">Allow Spectators</span>
                </label>
              </div>
            </div>

            <div>
              <label className="block text-[10px] text-slate-500 dark:text-gray-400 font-bold tracking-widest uppercase mb-3">Categories</label>
              <div className="flex flex-wrap gap-2 sm:gap-3">
                {categories.length === 0 && <div className="text-slate-400 dark:text-gray-500 italic text-sm">Loading categories...</div>}
                {categories.map(cat => {
                  const isSelected = enabledCategories.includes(cat.name);
                  return (
                    <label 
                      key={cat.name} 
                      className={`relative flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all ${isSelected ? 'bg-green-500/10 border-green-500/50 hover:bg-green-500/20' : 'bg-slate-100 dark:bg-slate-800/30 border-slate-600/30 hover:border-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800/50'}`}
                    >
                      <input 
                        type="radio"
                        name="categorySelect"
                        checked={isSelected}
                        onChange={() => handleToggleCategory(cat.name)}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10 m-0"
                      />
                      <div className={`w-5 h-5 rounded-full flex flex-shrink-0 items-center justify-center transition-all ${isSelected ? 'border border-green-400' : 'border border-slate-300 dark:border-gray-600'}`}>
                        {isSelected && <div className="w-2.5 h-2.5 rounded-full bg-green-400 shadow-[0_0_8px_rgba(74,222,128,1)]" />}
                      </div>
                      <span className={`font-bold tracking-wider truncate ${isSelected ? 'text-green-300' : 'text-slate-700 dark:text-gray-300'}`}>{cat.name}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          </form>
        </div>

        <div className="p-6 border-t border-slate-700/50 bg-white dark:bg-slate-900/60 flex justify-end gap-4 shrink-0">
          <button 
            type="button" 
            onClick={onClose}
            className="px-6 py-3 rounded-xl font-bold tracking-widest uppercase text-xs border border-slate-200 dark:border-white/10 hover:border-slate-300 dark:border-white/30 hover:bg-slate-100 dark:hover:bg-white/5 text-slate-700 dark:text-gray-300 transition-all"
          >
            Cancel
          </button>
          <button 
            type="submit" 
            form="room-settings-form"
            className="px-8 py-3 rounded-xl font-bold tracking-widest uppercase text-xs bg-green-500 hover:bg-green-400 text-black shadow-[0_0_20px_rgba(34,197,94,0.3)] hover:shadow-[0_0_30px_rgba(74,222,128,0.5)] transition-all hover:scale-[1.02] active:scale-[0.98]"
          >
            {isCreateMode ? 'CREATE ROOM' : 'SAVE SETTINGS'}
          </button>
        </div>
      </div>
    </div>
  );
}
