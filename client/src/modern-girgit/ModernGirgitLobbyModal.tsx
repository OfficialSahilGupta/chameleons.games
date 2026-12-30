import { useState, useEffect, useMemo } from 'react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onCreateRoom: (settings: any) => void;
  defaultName?: string;
  isEditMode?: boolean;
  initialSettings?: any;
}

function maxGirgitsFor(playerCount: number) {
  return Math.max(1, Math.floor((playerCount - 1) / 2));
}

function recommendedGirgitsFor(playerCount: number) {
  const n = Math.max(3, Number(playerCount) || 3);
  const maxG = maxGirgitsFor(n);
  const rec = n <= 6 ? 1 : n <= 10 ? 2 : n <= 14 ? 3 : Math.floor(n / 4);
  return Math.max(1, Math.min(maxG, rec));
}

export default function ModernGirgitLobbyModal({
  isOpen,
  onClose,
  onCreateRoom,
  defaultName = '',
  isEditMode = false,
  initialSettings = null,
}: Props) {
  const [categories, setCategories] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const baseSet = isEditMode && initialSettings ? initialSettings.settings : {};

  const [name, setName] = useState(
    isEditMode && initialSettings?.name ? initialSettings.name : defaultName || 'Girgit Room'
  );
  const [maxPlayers, setMaxPlayers] = useState(baseSet.maxPlayers || 12);
  const [roundCount, setRoundCount] = useState(baseSet.roundCount || 3);
  const [timerSeconds, setTimerSeconds] = useState(baseSet.timerSeconds || 30);
  const [discussionSeconds, setDiscussionSeconds] = useState(baseSet.discussionSeconds || 90);
  const [votingSeconds, setVotingSeconds] = useState(baseSet.votingSeconds || 30);
  const [enabledCategories, setEnabledCategories] = useState<string[]>(baseSet.enabledCategories || []);
  const [isPrivate, setIsPrivate] = useState(Boolean(baseSet.isPrivate));
  const [password, setPassword] = useState(baseSet.password || '');
  const [allowSpectators, setAllowSpectators] = useState(baseSet.allowSpectators ?? true);

  // Canonical free4talk Girgit rules:
  // - Always aware (multiple Girgits always see each other + encrypted Girgit Comms)
  // - No last-chance guess toggle (locked false)
  const [girgitCount, setGirgitCount] = useState(baseSet.girgitCount || 1);
  const [tieVote, setTieVote] = useState<'no_elimination' | 'revote'>(baseSet.tieVote || 'revote');

  useEffect(() => {
    if (!isEditMode && defaultName) setName(defaultName);
  }, [defaultName, isEditMode, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    setIsLoading(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  useEffect(() => {
    const base = import.meta.env.PROD ? '' : `http://${window.location.hostname}:4001`;
    fetch(`${base}/api/categories?mode=girgit`, { credentials: 'include' })
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setCategories(data);
          if (data.length > 0 && enabledCategories.length === 0) {
            setEnabledCategories(data.map((c: any) => c.name));
          }
        }
      })
      .catch(() => setError('Failed to load Girgit word-pair categories.'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const maxAllowedGirgits = maxGirgitsFor(Math.max(3, maxPlayers));
  const recGirgits = recommendedGirgitsFor(Math.max(3, maxPlayers));

  useEffect(() => {
    if (girgitCount > maxAllowedGirgits) setGirgitCount(maxAllowedGirgits);
  }, [maxAllowedGirgits, girgitCount]);

  const filteredCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return categories.filter((c) => !q || c.name.toLowerCase().includes(q));
  }, [categories, searchQuery]);

  const totalSelectedPairs = useMemo(
    () =>
      categories
        .filter((c) => enabledCategories.includes(c.name))
        .reduce((sum, c) => sum + (c.count || 0), 0),
    [categories, enabledCategories]
  );

  const clamp = (v: number, min: number, max: number) =>
    Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : min;

  const toggleCategory = (cat: string) => {
    setEnabledCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
    setError(null);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Room name is required.');
      return;
    }
    if (enabledCategories.length === 0) {
      setError('Select at least one category.');
      return;
    }
    setError(null);
    setIsLoading(true);

    const safeMax = clamp(maxPlayers, 3, 30);
    const settings = {
      name: name.trim(),
      gameMode: 'girgit',
      turnMode: 'sequential',
      maxPlayers: safeMax,
      minPlayers: 3,
      roundCount: clamp(roundCount, 1, 15),
      timerSeconds: clamp(timerSeconds, 10, 300),
      discussionSeconds: clamp(discussionSeconds, 15, 600),
      votingSeconds: clamp(votingSeconds, 15, 120),
      enabledCategories,
      isPrivate,
      password: isPrivate ? password : '',
      allowSpectators,
      girgitCount: clamp(girgitCount, 1, maxGirgitsFor(safeMax)),
      girgitAwareness: 'aware',
      girgitsKnowEachOther: true,
      wordCloseness: 'medium',
      girgitWordAssignment: 'same',
      tieVote,
      lastChanceGuess: false,
    };

    onCreateRoom(settings);
  };

  if (!isOpen) return null;

  const allSelected = categories.length > 0 && enabledCategories.length === categories.length;

  return (
    <div
      data-theme="girgit"
      className="fixed inset-0 z-[140] flex items-center justify-center p-4 text-[#f8fafc]"
      role="dialog"
      aria-modal="true"
    >
      <div className="absolute inset-0 bg-[#090b12]/88 backdrop-blur-sm" onClick={onClose} />

      <div className="relative w-full max-w-4xl max-h-[90dvh] rounded-2xl bg-[#121624] border border-[#a5b4fc]/20 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <header className="px-6 py-4 border-b border-[#a5b4fc]/14 bg-[#0d101b] flex items-center justify-between shrink-0">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.26em] text-[#a5b4fc]">
              Modern Girgit · No Word Board · Decoy Pair Engine
            </p>
            <h1 className="text-xl sm:text-2xl font-black text-[#f8fafc]">
              {isEditMode ? 'Update Girgit Settings' : 'Create Girgit Room'}
            </h1>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-9 h-9 rounded-xl bg-[#1a2033] hover:bg-[#242c44] border border-[#a5b4fc]/20 flex items-center justify-center text-[#94a3b8] hover:text-[#f8fafc]"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </header>

        {/* Body */}
        <form id="girgit-settings-form" onSubmit={handleCreate} className="flex-1 overflow-y-auto girgit-scroll p-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left: Room Name + 23 Curated Excel Categories */}
          <div className="flex flex-col gap-5">
            {error && (
              <div className="px-4 py-3 rounded-xl border border-[#fb7185]/45 bg-[#fb7185]/14 text-[#fda4af] text-sm font-bold">
                {error}
              </div>
            )}

            <div>
              <label className="block text-[10px] font-black uppercase tracking-widest text-[#94a3b8] mb-2">
                Room Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={40}
                placeholder="My Girgit Room"
                className="w-full px-4 py-3 rounded-xl bg-[#090b12] border border-[#a5b4fc]/20 text-[#f8fafc] font-bold focus:outline-none focus:border-[#6366f1]"
              />
            </div>

            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-[#94a3b8]">
                  Categories ({enabledCategories.length}/{categories.length} · {totalSelectedPairs.toLocaleString()} pairs)
                </label>
                <button
                  type="button"
                  onClick={() => setEnabledCategories(allSelected ? [] : categories.map((c) => c.name))}
                  className="text-[10px] font-black uppercase tracking-wider text-[#a5b4fc] hover:text-[#6366f1]"
                >
                  {allSelected ? 'Clear All' : 'Select All'}
                </button>
              </div>

              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search 23 curated categories..."
                className="w-full px-3.5 py-2 rounded-xl bg-[#090b12] border border-[#a5b4fc]/18 text-xs font-semibold text-[#f8fafc] placeholder:text-[#64748b] focus:outline-none focus:border-[#6366f1]"
              />

              <div className="flex flex-wrap gap-2 max-h-64 overflow-y-auto girgit-scroll p-3 rounded-xl bg-[#090b12]/70 border border-[#a5b4fc]/14">
                {filteredCategories.map((cat) => {
                  const active = enabledCategories.includes(cat.name);
                  return (
                    <button
                      key={cat.name}
                      type="button"
                      onClick={() => toggleCategory(cat.name)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                        active
                          ? 'bg-[#6366f1]/22 border-[#6366f1]/70 text-[#f8fafc]'
                          : 'bg-[#1a2033] border-[#a5b4fc]/14 text-[#94a3b8] hover:text-[#f8fafc]'
                      }`}
                    >
                      {cat.name}
                      {cat.count ? <span className="ml-1.5 text-[10px] text-[#a5b4fc]">{cat.count}</span> : null}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right: Free-type numeric inputs + Girgit Rules */}
          <div className="flex flex-col gap-5">
            <div className="grid grid-cols-2 gap-3.5">
              <NumField label="Rounds (1–15)" value={roundCount} min={1} max={15} onChange={setRoundCount} />
              <NumField label="Turn Timer (s)" value={timerSeconds} min={10} max={300} onChange={setTimerSeconds} />
              <NumField label="Discussion (s)" value={discussionSeconds} min={15} max={600} onChange={setDiscussionSeconds} />
              <NumField label="Voting (s)" value={votingSeconds} min={15} max={120} onChange={setVotingSeconds} />
              <NumField label="Max Players" value={maxPlayers} min={3} max={30} onChange={setMaxPlayers} />
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-[10px] font-black uppercase tracking-widest text-[#94a3b8]">
                    Girgits (1–{maxAllowedGirgits})
                  </label>
                  <button
                    type="button"
                    onClick={() => setGirgitCount(recGirgits)}
                    className="text-[10px] font-black text-[#a5b4fc] hover:underline"
                    title="Apply recommended count"
                  >
                    Rec: {recGirgits}
                  </button>
                </div>
                <input
                  type="number"
                  min={1}
                  max={maxAllowedGirgits}
                  value={girgitCount}
                  onChange={(e) => setGirgitCount(Number(e.target.value))}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#090b12] border border-[#a5b4fc]/20 text-[#f8fafc] font-bold tabular-nums focus:outline-none focus:border-[#6366f1]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-black uppercase tracking-widest text-[#94a3b8] mb-2">
                Tie Breaker
              </label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { value: 'revote' as const, label: '15s Revote' },
                  { value: 'no_elimination' as const, label: 'No Elimination' },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setTieVote(opt.value)}
                    className={`py-2.5 px-3 rounded-xl text-xs font-extrabold border transition-colors ${
                      tieVote === opt.value
                        ? 'bg-[#6366f1] border-[#6366f1] text-[#ffffff]'
                        : 'bg-[#1a2033] border-[#a5b4fc]/18 text-[#cbd5e1] hover:bg-[#242c44]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl bg-[#6366f1]/12 border border-[#6366f1]/35 px-4 py-3 text-xs text-[#cbd5e1] leading-relaxed">
              No word board · Exact secret/decoy pairs · Multiple Girgits always see each other &amp; unlock Girgit Comms · Exact-word clue = Instant Win · Ready to Vote roster (no Call Vote Early).
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[#1a2033] border border-[#a5b4fc]/14 cursor-pointer">
                <input type="checkbox" checked={isPrivate} onChange={(e) => setIsPrivate(e.target.checked)} className="accent-[#6366f1] w-4 h-4" />
                <span className="text-xs font-bold text-[#f8fafc]">Private Room</span>
              </label>
              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[#1a2033] border border-[#a5b4fc]/14 cursor-pointer">
                <input type="checkbox" checked={allowSpectators} onChange={(e) => setAllowSpectators(e.target.checked)} className="accent-[#6366f1] w-4 h-4" />
                <span className="text-xs font-bold text-[#f8fafc]">Allow Spectators</span>
              </label>
            </div>

            {isPrivate && (
              <input
                type="text"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Room password..."
                maxLength={20}
                className="w-full px-4 py-2.5 rounded-xl bg-[#090b12] border border-[#a5b4fc]/20 text-sm font-mono text-[#f8fafc] focus:outline-none focus:border-[#6366f1]"
              />
            )}
          </div>
        </form>

        {/* Footer */}
        <footer className="px-6 py-4 border-t border-[#a5b4fc]/14 bg-[#0d101b] flex items-center justify-end gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl border border-[#a5b4fc]/20 text-xs font-bold uppercase tracking-wider text-[#cbd5e1] hover:bg-[#1a2033]"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="girgit-settings-form"
            disabled={isLoading}
            className="px-7 py-2.5 rounded-xl bg-[#6366f1] hover:bg-[#4f46e5] active:bg-[#4338ca] text-[#ffffff] text-xs font-black uppercase tracking-wider disabled:opacity-50 transition-colors"
          >
            {isEditMode ? 'Save Settings' : 'Create Room'}
          </button>
        </footer>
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
      <label className="block text-[10px] font-black uppercase tracking-widest text-[#94a3b8] mb-1.5">
        {label}
      </label>
      <input
        type="number"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full px-3 py-2.5 rounded-xl bg-[#090b12] border border-[#a5b4fc]/20 text-[#f8fafc] font-bold tabular-nums focus:outline-none focus:border-[#6366f1]"
      />
    </div>
  );
}
