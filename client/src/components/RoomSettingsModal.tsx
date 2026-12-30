import { useState, useEffect } from 'react';

interface RoomSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (settings: any) => void;
  initialSettings?: any;
  isCreateMode?: boolean;
}

export default function RoomSettingsModal({
  isOpen,
  onClose,
  onSave,
  initialSettings,
  isCreateMode = false,
}: RoomSettingsModalProps) {
  const [categories, setCategories] = useState<any[]>([]);

  const [name, setName] = useState('');
  const [maxPlayers, setMaxPlayers] = useState(12);
  const [roundCount, setRoundCount] = useState(3);
  const [timerSeconds, setTimerSeconds] = useState(45);
  const [discussionSeconds, setDiscussionSeconds] = useState(90);
  const [votingSeconds, setVotingSeconds] = useState(30);
  const [enabledCategories, setEnabledCategories] = useState<string[]>([]);
  const [isPrivate, setIsPrivate] = useState(false);
  const [password, setPassword] = useState('');
  const [allowSpectators, setAllowSpectators] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const base = import.meta.env.PROD ? '' : `http://${window.location.hostname}:4001`;
    fetch(`${base}/api/categories?mode=classic`, { credentials: 'include' })
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setCategories(data);
          if (isCreateMode && data.length > 0 && enabledCategories.length === 0) {
            setEnabledCategories(data.map((c: any) => c.name));
          }
        }
      })
      .catch(() => setError('Failed to load categories.'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (initialSettings) {
      if (initialSettings.name) setName(initialSettings.name);
      if (initialSettings.settings) {
        setMaxPlayers(initialSettings.settings.maxPlayers || 12);
        setRoundCount(initialSettings.settings.roundCount || 3);
        setTimerSeconds(initialSettings.settings.timerSeconds || 45);
        setDiscussionSeconds(initialSettings.settings.discussionSeconds || 90);
        setVotingSeconds(initialSettings.settings.votingSeconds || 30);
        setEnabledCategories(initialSettings.settings.enabledCategories || []);
        setIsPrivate(Boolean(initialSettings.settings.isPrivate));
        setPassword(initialSettings.settings.password || '');
        setAllowSpectators(Boolean(initialSettings.settings.allowSpectators));
      }
    }
  }, [initialSettings, isOpen]);

  if (!isOpen) return null;

  const clamp = (v: number, min: number, max: number) =>
    Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : min;

  const toggleCategory = (catName: string) => {
    setEnabledCategories((prev) =>
      prev.includes(catName) ? prev.filter((c) => c !== catName) : [...prev, catName]
    );
    setError(null);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (enabledCategories.length === 0) {
      setError('Please select at least one category.');
      return;
    }

    onSave({
      name: name.trim() || 'Classic Room',
      gameMode: 'classic',
      turnMode: 'simultaneous',
      maxPlayers: clamp(maxPlayers, 3, 20),
      roundCount: clamp(roundCount, 1, 15),
      timerSeconds: clamp(timerSeconds, 10, 300),
      discussionSeconds: clamp(discussionSeconds, 15, 600),
      votingSeconds: clamp(votingSeconds, 15, 120),
      enabledCategories,
      isPrivate,
      password,
      allowSpectators,
    });
  };

  const allSelected = categories.length > 0 && enabledCategories.length === categories.length;

  return (
    <div
      data-theme="classic"
      className="fixed inset-0 z-[110] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="room-settings-title"
    >
      <div className="absolute inset-0 bg-[#060b12]/85 backdrop-blur-sm" onClick={onClose} />

      <div className="relative w-full max-w-2xl bg-[#0f172a] border border-[#94a3b8]/25 rounded-2xl shadow-2xl flex flex-col max-h-[90dvh] overflow-hidden text-[#f8fafc]">
        <div className="px-6 py-4 border-b border-[#94a3b8]/15 flex justify-between items-center shrink-0">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.22em] text-[#86efac]">
              Classic Chameleon · 3×3 Grid
            </p>
            <h2 id="room-settings-title" className="text-xl font-black tracking-wide text-[#f8fafc]">
              {isCreateMode ? 'Create Room' : 'Room Settings'}
            </h2>
          </div>
          <button
            aria-label="Close settings"
            onClick={onClose}
            className="text-[#94a3b8] hover:text-[#f8fafc] hover:bg-[#1e293b] p-2 rounded-lg transition-colors"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-6 overflow-y-auto flex-1">
          {error && (
            <div className="mb-5 p-3 rounded-xl border border-[#fb7185]/40 bg-[#f43f5e]/15 text-[#fda4af] text-sm font-bold">
              {error}
            </div>
          )}

          <form id="room-settings-form" onSubmit={handleSave} className="flex flex-col gap-6">
            <div>
              <label htmlFor="room-name-input" className="block text-[10px] text-[#94a3b8] font-black tracking-widest uppercase mb-2">
                Room Name
              </label>
              <input
                id="room-name-input"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                maxLength={30}
                className="w-full bg-[#060b12] border border-[#94a3b8]/25 rounded-xl px-4 py-3 focus:outline-none focus:border-[#22c55e] text-[#f8fafc] font-bold"
                placeholder="e.g. Emerald Lounge"
              />
            </div>

            {/* Free-typeable numeric inputs (matching free4talk/) */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <NumField label="Rounds (1–15)" value={roundCount} min={1} max={15} onChange={setRoundCount} />
              <NumField label="Clue Timer (s)" value={timerSeconds} min={10} max={300} onChange={setTimerSeconds} />
              <NumField label="Discussion (s)" value={discussionSeconds} min={15} max={600} onChange={setDiscussionSeconds} />
              <NumField label="Voting (s)" value={votingSeconds} min={15} max={120} onChange={setVotingSeconds} />
              <NumField label="Max Players" value={maxPlayers} min={3} max={20} onChange={setMaxPlayers} />
            </div>

            <div className="rounded-xl bg-[#10b981]/10 border border-[#34d399]/30 px-4 py-3 text-xs text-[#cbd5e1]">
              Simultaneous clues · 1 random Agent hint peek always active for the Chameleon · 30s final word guess if caught · Voting opens when all players are Ready to Vote or timer expires.
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="flex items-center gap-3 p-3.5 rounded-xl bg-[#1e293b]/50 border border-[#94a3b8]/20 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPrivate}
                  onChange={(e) => setIsPrivate(e.target.checked)}
                  className="accent-[#22c55e] w-4 h-4"
                />
                <span className="text-sm font-bold text-[#f8fafc]">Private Room</span>
              </label>

              <label className="flex items-center gap-3 p-3.5 rounded-xl bg-[#1e293b]/50 border border-[#94a3b8]/20 cursor-pointer">
                <input
                  type="checkbox"
                  checked={allowSpectators}
                  onChange={(e) => setAllowSpectators(e.target.checked)}
                  className="accent-[#22c55e] w-4 h-4"
                />
                <span className="text-sm font-bold text-[#f8fafc]">Allow Spectators</span>
              </label>
            </div>

            {isPrivate && (
              <input
                type="text"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Room password..."
                maxLength={20}
                className="w-full bg-[#060b12] border border-[#94a3b8]/25 rounded-xl px-4 py-3 focus:outline-none focus:border-[#22c55e] text-[#f8fafc] font-mono text-sm"
              />
            )}

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-[10px] text-[#94a3b8] font-black tracking-widest uppercase">
                  Categories ({enabledCategories.length}/{categories.length})
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEnabledCategories(allSelected ? [] : categories.map((c) => c.name))}
                    className="text-[10px] font-black uppercase tracking-wider text-[#6ee7b7] hover:text-[#22c55e]"
                  >
                    {allSelected ? 'Clear All' : 'Mix All'}
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {categories.map((cat) => {
                  const selected = enabledCategories.includes(cat.name);
                  return (
                    <button
                      key={cat.name}
                      type="button"
                      onClick={() => toggleCategory(cat.name)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                        selected
                          ? 'bg-[#10b981]/18 border-[#34d399]/60 text-[#6ee7b7]'
                          : 'bg-[#1e293b]/50 border-[#94a3b8]/20 text-[#cbd5e1] hover:border-[#94a3b8]/45'
                      }`}
                    >
                      {cat.name}
                    </button>
                  );
                })}
              </div>
            </div>
          </form>
        </div>

        <div className="px-6 py-4 border-t border-[#94a3b8]/15 bg-[#0b121e] flex justify-end gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl font-bold uppercase tracking-wider text-xs border border-[#94a3b8]/25 text-[#cbd5e1] hover:bg-[#1e293b]"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="room-settings-form"
            className="px-7 py-2.5 rounded-xl font-black uppercase tracking-wider text-xs bg-[#22c55e] hover:bg-[#16a34a] active:bg-[#15803d] text-[#04140c] transition-colors"
          >
            {isCreateMode ? 'Create Room' : 'Save Settings'}
          </button>
        </div>
      </div>
    </div>
  );
}

function NumField({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (n: number) => void;
}) {
  return (
    <div>
      <label className="block text-[10px] text-[#94a3b8] font-black tracking-widest uppercase mb-1.5">
        {label}
      </label>
      <input
        type="number"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full bg-[#060b12] border border-[#94a3b8]/25 rounded-xl px-3 py-2.5 text-[#f8fafc] font-bold tabular-nums focus:outline-none focus:border-[#22c55e]"
      />
    </div>
  );
}
