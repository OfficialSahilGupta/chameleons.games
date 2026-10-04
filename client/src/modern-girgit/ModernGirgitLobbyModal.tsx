import { useState, useEffect, useMemo, useRef } from 'react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onCreateRoom: (settings: any) => void;
  defaultName?: string;
  isEditMode?: boolean;
  initialSettings?: any;
}



const GROUPS = [
  'All',
  'Animals & Nature',
  'Food',
  'Geography',
  'Entertainment',
  'Music',
  'Sports',
  'Tech',
  'People',
  'Objects',
  'Science',
  'Misc',
];

const CATEGORY_MAPPINGS: Record<string, string[]> = {
  'Animals & Nature': ['bird', 'pet', 'animal', 'marine', 'insect', 'reptile', 'nature', 'weather', 'flower', 'tree', 'dinosaur', 'dog', 'cat', 'fish'],
  'Food': ['food', 'fruit', 'vegetable', 'dessert', 'beverage', 'spice', 'cuisine', 'snack', 'breakfast', 'candy', 'cheese', 'ice cream', 'meat', 'dish'],
  'Geography': ['country', 'countries', 'state', 'city', 'cities', 'capital', 'landmark', 'ocean', 'mountain', 'river', 'geography', 'place'],
  'Entertainment': ['bollywood', 'hollywood', 'movie', 'tv show', 'anime', 'game', 'cartoon', 'superhero', 'disney', 'harry potter', 'star wars', 'marvel', 'dc', 'entertainment', 'actor'],
  'Music': ['music', 'instrument', 'singer', 'band', 'genre', 'composer', 'k-pop', 'hip hop', 'rock', 'pop', 'song'],
  'Sports': ['sport', 'athlete', 'olympic', 'football', 'basketball', 'soccer', 'tennis', 'cricket', 'baseball', 'hockey', 'team'],
  'Tech': ['tech', 'software', 'hardware', 'coding', 'internet', 'app', 'programming', 'website', 'social media', 'gadget', 'brand', 'computer'],
  'People': ['poet', 'actor', 'figure', 'profession', 'celebrity', 'politician', 'author', 'scientist', 'artist', 'musician', 'people', 'job'],
  'Objects': ['vehicle', 'furniture', 'tool', 'clothe', 'stationery', 'toy', 'kitchen', 'weapon', 'jewelry', 'car', 'object', 'item'],
  'Science': ['science', 'element', 'space', 'physics', 'biology', 'chemistry', 'anatomy', 'disease', 'medicine', 'math', 'planet'],
};

function getGroupForCategory(cat: string) {
  const lower = cat.toLowerCase();
  for (const [group, keywords] of Object.entries(CATEGORY_MAPPINGS)) {
    if (keywords.some((kw) => lower.includes(kw))) {
      return group;
    }
  }
  return 'Misc';
}

export default function ModernGirgitLobbyModal({
  isOpen,
  onClose,
  onCreateRoom,
  defaultName = '',
  isEditMode = false,
  initialSettings = null,
}: Props) {
  const [visible, setVisible] = useState(false);
  const [categories, setCategories] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Settings
  const baseSet = isEditMode && initialSettings ? initialSettings.settings : {};
  
  const [name, setName] = useState(
    isEditMode && initialSettings?.name ? initialSettings.name : (defaultName || (isEditMode ? 'Settings' : 'Girgit Room'))
  );

  // Sync default name if user changes their username
  useEffect(() => {
    if (!isEditMode && defaultName) {
      setName(defaultName);
    }
  }, [defaultName, isEditMode, isOpen]);
  const [maxPlayers, setMaxPlayers] = useState(baseSet.maxPlayers || 12);
  const [roundCount, setRoundCount] = useState(baseSet.roundCount || 5);
  const [timerSeconds, setTimerSeconds] = useState(baseSet.timerSeconds || 30);
  const [discussionSeconds, setDiscussionSeconds] = useState(baseSet.discussionSeconds || 60);
  const [votingSeconds, setVotingSeconds] = useState(baseSet.votingSeconds || 30);
  const [enabledCategories, setEnabledCategories] = useState<string[]>(baseSet.enabledCategories || []);
  const [isPrivate, setIsPrivate] = useState(baseSet.isPrivate || false);
  const [password, setPassword] = useState('');
  const [allowSpectators, setAllowSpectators] = useState(baseSet.allowSpectators ?? true);

  // Girgit Rules
  const [girgitCount, setGirgitCount] = useState(baseSet.girgitCount || 1);
  const [girgitAwareness, setGirgitAwareness] = useState<'blind' | 'aware'>(baseSet.girgitAwareness || 'aware');
  const [girgitsKnowEachOther, setGirgitsKnowEachOther] = useState(baseSet.girgitsKnowEachOther ?? true);
  const [wordCloseness, setWordCloseness] = useState<'easy' | 'medium' | 'hard'>(baseSet.wordCloseness || 'easy');
  const [girgitWordAssignment, setGirgitWordAssignment] = useState<'same' | 'different'>(baseSet.girgitWordAssignment || 'same');
  const [tieVote, setTieVote] = useState<'no_elimination' | 'revote'>(baseSet.tieVote || 'no_elimination');
  const [lastChanceGuess, setLastChanceGuess] = useState(baseSet.lastChanceGuess || false);

  // Category UI State
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('All');

  useEffect(() => {
    if (!isOpen) {
      setVisible(false);
      return;
    }
    
    // Sync default name when opening, in case user profile loaded after mount
    if (!isEditMode && defaultName && name === 'Girgit Room') {
      setName(defaultName);
    }
    
    const t = setTimeout(() => setVisible(true), 20);
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);

    // Load persisted settings
    const saved = localStorage.getItem('girgit_room_settings');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.maxPlayers) setMaxPlayers(parsed.maxPlayers);
        if (parsed.roundCount) setRoundCount(parsed.roundCount);
        if (parsed.timerSeconds) setTimerSeconds(parsed.timerSeconds);
        if (parsed.discussionSeconds) setDiscussionSeconds(parsed.discussionSeconds);
        if (parsed.votingSeconds) setVotingSeconds(parsed.votingSeconds);
        if (parsed.girgitCount) setGirgitCount(parsed.girgitCount);
        if (parsed.girgitAwareness) setGirgitAwareness(parsed.girgitAwareness);
        if (parsed.girgitsKnowEachOther !== undefined) setGirgitsKnowEachOther(parsed.girgitsKnowEachOther);
        if (parsed.wordCloseness) setWordCloseness(parsed.wordCloseness);
        if (parsed.girgitWordAssignment) setGirgitWordAssignment(parsed.girgitWordAssignment);
        if (parsed.tieVote) setTieVote(parsed.tieVote);
        if (parsed.lastChanceGuess !== undefined) setLastChanceGuess(parsed.lastChanceGuess);
        if (parsed.allowSpectators !== undefined) setAllowSpectators(parsed.allowSpectators);
      } catch (e) {}
    }

    return () => {
      clearTimeout(t);
      document.removeEventListener('keydown', handleKey);
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    fetch((import.meta.env.PROD ? '' : `http://${window.location.hostname}:4001`) + '/api/categories')
      .then((r) => r.json())
      .then((data) => {
        setCategories(data);
        if (data.length > 0 && enabledCategories.length === 0) {
          // Pre-select ALL categories on first load (Mix All)
          setEnabledCategories(data.map((c: any) => c.name));
        }
      })
      .catch(() => setError('Failed to load categories.'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync girgit count constraints
  useEffect(() => {
    const maxAllowed = Math.max(1, Math.floor((maxPlayers - 1) / 2));
    if (girgitCount > maxAllowed) setGirgitCount(maxAllowed);
  }, [maxPlayers, girgitCount]);

  // Sync girgitsKnowEachOther rules — always ON when multiple girgits + aware mode
  useEffect(() => {
    if (girgitAwareness === 'blind' || girgitCount === 1) {
      setGirgitsKnowEachOther(false);
    } else if (girgitCount > 1 && girgitAwareness !== 'blind') {
      setGirgitsKnowEachOther(true);
    }
  }, [girgitAwareness, girgitCount]);

  const toggleCategory = (cat: string) => {
    setEnabledCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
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

    const settings = {
      maxPlayers,
      minPlayers: 3,
      roundCount,
      timerSeconds,
      discussionSeconds,
      votingSeconds,
      enabledCategories,
      isPrivate,
      password: isPrivate ? password : undefined,
      allowSpectators,
      turnMode: 'sequential',
      gameMode: 'girgit',
      girgitCount,
      girgitAwareness,
      girgitsKnowEachOther,
      wordCloseness,
      girgitWordAssignment,
      tieVote,
      lastChanceGuess,
    };

    localStorage.setItem('girgit_room_settings', JSON.stringify({
      maxPlayers, roundCount, timerSeconds, discussionSeconds, votingSeconds,
      girgitCount, girgitAwareness, girgitsKnowEachOther, wordCloseness,
      girgitWordAssignment, tieVote, lastChanceGuess, allowSpectators
    }));

    onCreateRoom({ name: name.trim(), ...settings });
  };

  const filteredCategories = useMemo(() => {
    return categories.filter((c) => {
      const matchesSearch = c.name.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesTab = activeTab === 'All' || getGroupForCategory(c.name) === activeTab;
      return matchesSearch && matchesTab;
    });
  }, [categories, searchQuery, activeTab]);

  const maxAllowedGirgits = Math.max(1, Math.floor((maxPlayers - 1) / 2));
  const recommendedGirgits = Math.max(1, Math.round(maxPlayers / 4.5));
  const estimatedMins = Math.ceil((roundCount * (maxPlayers * timerSeconds + discussionSeconds + votingSeconds + 20)) / 60);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[140] flex flex-col overflow-hidden" role="dialog" aria-modal="true">
            {/* ── BACKGROUND ── */}
      <div className="absolute inset-0 bg-girgit-bg pointer-events-none" />
      {/* Symmetrical Emerald glows in all 4 corners so the green is everywhere */}
      <div className="absolute -top-1/4 -left-1/4 w-[60%] h-[60%] rounded-full bg-girgit-surface-2  blur-[120px] pointer-events-none" />
      <div className="absolute -top-1/4 -right-1/4 w-[60%] h-[60%] rounded-full bg-girgit-surface-2  blur-[120px] pointer-events-none" />
      <div className="absolute -bottom-1/4 -left-1/4 w-[60%] h-[60%] rounded-full bg-girgit-surface-2  blur-[120px] pointer-events-none" />
      <div className="absolute -bottom-1/4 -right-1/4 w-[60%] h-[60%] rounded-full bg-girgit-surface-2  blur-[120px] pointer-events-none" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[80%] h-[80%] rounded-full bg-girgit-surface-2/50 blur-[150px] pointer-events-none" />

      <div
        className="absolute inset-0 opacity-[0.02] pointer-events-none"
        style={{
          backgroundImage:
            'linear-gradient(var(--girgit-muted, #594D99) 1px, transparent 1px), linear-gradient(90deg, var(--girgit-muted, #594D99) 1px, transparent 1px)',
          backgroundSize: '40px 40px',
        }}
      />

      <div
        className="relative z-10 flex flex-col h-full transition-all duration-400"
        style={{ opacity: visible ? 1 : 0, transform: visible ? 'none' : 'translateY(20px)' }}
      >
        {/* ── HEADER ── */}
        <header className="shrink-0 px-6 sm:px-10 pt-6 pb-4 flex items-center justify-between border-b border-girgit-border bg-girgit-surface/50">
          <div>
            <p className="text-[9px] text-girgit-accent font-black tracking-[0.4em] uppercase mb-1">
              {isEditMode ? 'Modern Edition · Edit Room' : 'Modern Edition · New Room'}
            </p>
            <h1 className="text-2xl font-black text-white tracking-tight">
              {isEditMode ? 'Update ' : 'Create '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-girgit-muted to-girgit-accent">
                Girgit Room
              </span>
            </h1>
          </div>
          <button
            onClick={onClose}
            className="w-10 h-10 rounded-2xl bg-girgit-surface hover:bg-girgit-surface-2 border border-girgit-border flex items-center justify-center text-girgit-accent hover:text-white transition-all"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </header>

        {/* ── MAIN TWO-COLUMN LAYOUT ── */}
        <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-y-auto lg:overflow-hidden">
          {/* LEFT: Name & Categories */}
          <div className="flex-1 p-6 lg:p-10 flex flex-col gap-8 lg:overflow-y-auto girgit-scroll">
            {/* Error Strip */}
            {error && (
              <div className="flex items-center gap-2.5 px-4 py-3 rounded-xl border border-red-500/30 bg-red-500/10 text-red-300 text-sm font-bold shrink-0">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                {error}
              </div>
            )}

            {/* Room Name */}
            <div className="shrink-0">
              <label className="block text-[10px] text-girgit-accent/80 font-black tracking-[0.35em] uppercase mb-2">
                Room Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="My Girgit Room"
                maxLength={40}
                className="w-full px-4 py-3.5 rounded-xl font-bold text-base text-girgit-text placeholder:text-girgit-text-muted focus:outline-none transition-all border border-girgit-border bg-girgit-surface-2  focus:border-girgit-accent focus:bg-girgit-surface-2  focus:shadow-[0_0_15px_var(--girgit-accent-glow)]"
              />
            </div>

            {/* Word Category */}
            <div className="flex flex-col flex-1 min-h-0">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-3 shrink-0 gap-2">
                <label className="block text-[10px] text-girgit-accent/80 font-black tracking-[0.35em] uppercase">
                  Word Categories
                </label>
                <div className="flex items-center gap-3">
                  <span className="text-[10px] font-bold text-girgit-accent bg-girgit-surface px-2 py-0.5 rounded-full">
                    {enabledCategories.length} selected
                  </span>
                  {enabledCategories.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setEnabledCategories([])}
                      className="text-[10px] font-bold text-girgit-accent hover:text-girgit-accent uppercase tracking-wider"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              {/* Selected Chips */}
              <div className="flex flex-wrap gap-2 mb-4 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const allCatNames = categories.map((c) => c.name);
                    setEnabledCategories(enabledCategories.length === allCatNames.length ? [] : allCatNames);
                  }}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-black tracking-widest uppercase transition-all ${
                    enabledCategories.length === categories.length && categories.length > 0
                      ? 'bg-girgit-surface-2 border-girgit-accent text-white shadow-[0_0_15px_var(--girgit-accent-glow)]'
                      : 'bg-girgit-surface border-girgit-border text-girgit-text hover:bg-girgit-surface-2'
                  } border`}
                >
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
                  </svg> Mix All
                </button>
                {enabledCategories.map((cat) => (
                  <div
                    key={`sel-${cat}`}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-black tracking-widest uppercase bg-girgit-surface-2 border border-girgit-accent text-white shadow-[0_0_15px_var(--girgit-accent-glow)]"
                  >
                    {cat}
                    <button
                      type="button"
                      onClick={() => toggleCategory(cat)}
                      className="text-girgit-accent hover:text-girgit-accent"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>

              {/* Toolbar */}
              <div className="flex flex-col sm:flex-row gap-3 mb-4 shrink-0">
                <div className="relative w-full sm:w-64 shrink-0">
                  <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                  <input
                    type="text"
                    placeholder="Search categories..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-4 py-2.5 rounded-xl font-bold text-xs text-girgit-text placeholder:text-girgit-text-muted focus:outline-none transition-all border border-girgit-border bg-girgit-surface focus:border-girgit-accent focus:bg-girgit-surface-2 focus:shadow-[0_0_15px_var(--girgit-accent-glow)]"
                  />
                </div>
                <div className="flex-1 overflow-x-auto girgit-scroll no-scrollbar mask-fade-edges pb-1 snap-x snap-mandatory">
                  <div className="flex gap-2">
                    {GROUPS.map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setActiveTab(g)}
                        className={`shrink-0 px-3 py-1.5 rounded-lg text-[10px] font-bold tracking-widest uppercase transition-all snap-center ${
                          activeTab === g
                            ? 'bg-girgit-accent text-[#0F1340] shadow-md border border-transparent'
                            : 'bg-transparent text-girgit-accent hover:text-white/70 hover:bg-girgit-surface border border-transparent'
                        }`}
                      >
                        {g}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Grid */}
              <div className="flex-1 overflow-y-auto girgit-scroll pr-2 pb-8 rounded-xl border border-girgit-border bg-girgit-surface/50 p-4">
                {filteredCategories.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-sm font-bold text-white/20">
                    No categories found.
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {filteredCategories.map((cat) => {
                      const isActive = enabledCategories.includes(cat.name);
                      return (
                        <button
                          key={cat.name}
                          type="button"
                          onClick={() => toggleCategory(cat.name)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border ${
                            isActive
                              ? 'bg-girgit-surface-2 border-girgit-accent text-white shadow-[0_0_15px_var(--girgit-accent-glow)]'
                              : 'bg-girgit-surface border-girgit-border text-girgit-text hover:bg-girgit-surface-2 hover:border-girgit-border'
                          }`}
                        >
                          {cat.name}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* RIGHT: Settings */}
          <div className="w-full lg:w-[500px] p-6 lg:p-10 border-l border-girgit-border flex flex-col min-h-0 gap-8 lg:overflow-y-auto girgit-scroll">
            {/* Game Settings */}
            <SectionCard title="Game Settings">
              <SettingRow label="Rounds" helper="Total number of rounds to play">
                <Stepper min={1} max={20} value={roundCount} onChange={setRoundCount} />
              </SettingRow>
              <SettingRow label="Clue Timer" helper="Seconds each player has to give a clue">
                <Stepper min={10} max={120} step={5} value={timerSeconds} suffix="s" onChange={setTimerSeconds} />
              </SettingRow>
              <SettingRow label="Discussion" helper="Time to debate before voting">
                <Stepper min={30} max={300} step={15} value={discussionSeconds} suffix="s" onChange={setDiscussionSeconds} />
              </SettingRow>
              <SettingRow label="Voting" helper="Time allowed to cast a vote">
                <Stepper min={10} max={120} step={5} value={votingSeconds} suffix="s" onChange={setVotingSeconds} />
              </SettingRow>
              <SettingRow label="Max Players" helper="Lobby size limit">
                <Stepper min={3} max={30} value={maxPlayers} onChange={setMaxPlayers} />
              </SettingRow>
            </SectionCard>

            {/* Girgit Rules */}
            <SectionCard title="Girgit Rules">
              <SettingRow
                label="Number of Girgits"
                helper={girgitCount === recommendedGirgits ? 'Recommended for this lobby size' : girgitCount > recommendedGirgits + 1 ? 'Warning: Hard for agents to win' : ''}
              >
                <div className="flex items-center gap-3">
                  {girgitCount === recommendedGirgits && (
                    <span className="text-[9px] font-black text-girgit-accent uppercase tracking-wider bg-girgit-surface-2  px-1.5 py-0.5 rounded">
                      Rec
                    </span>
                  )}
                  <Stepper min={1} max={maxAllowedGirgits} value={girgitCount} onChange={setGirgitCount} />
                </div>
              </SettingRow>

              <SettingRow label="Girgit Awareness" helper="Do Girgits know they are the Girgit?">
                <SegmentedControl
                  options={[
                    { 
                      label: <div className="flex items-center gap-2"><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" /></svg> Blind</div>, 
                      value: 'blind' 
                    }, 
                    { 
                      label: <div className="flex items-center gap-2"><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg> Aware</div>, 
                      value: 'aware' 
                    }
                  ]}
                  value={girgitAwareness}
                  onChange={setGirgitAwareness as any}
                />
              </SettingRow>

              <SettingRow label="Girgits Know Each Other" helper="Can multiple girgits see who their allies are?">
                <Toggle
                  checked={girgitsKnowEachOther}
                  onChange={setGirgitsKnowEachOther}
                  disabled={girgitAwareness === 'blind' || girgitCount === 1}
                />
              </SettingRow>

              <SettingRow label="Word Closeness" helper={wordCloseness === 'easy' ? 'Very distinct (Sparrow vs Eagle)' : wordCloseness === 'hard' ? 'Extremely similar (Sparrow vs Finch)' : 'Balanced difficulty'}>
                <SegmentedControl
                  options={['easy', 'medium', 'hard']}
                  value={wordCloseness}
                  onChange={setWordCloseness as any}
                  format={(v) => String(v).charAt(0).toUpperCase() + String(v).slice(1)}
                />
              </SettingRow>

              {girgitCount > 1 && (
                <SettingRow label="Multiple Girgits Get" helper="Do they get the same decoy word?">
                  <SegmentedControl
                    options={[{ label: 'Same', value: 'same' }, { label: 'Different', value: 'different' }]}
                    value={girgitWordAssignment}
                    onChange={setGirgitWordAssignment as any}
                  />
                </SettingRow>
              )}

              <SettingRow label="Tie Vote" helper="What happens on a tied vote?">
                <SegmentedControl
                  options={[{ label: 'Revote', value: 'revote' }, { label: 'No elimination', value: 'no_elimination' }]}
                  value={tieVote}
                  onChange={setTieVote as any}
                />
              </SettingRow>

            </SectionCard>

            {/* Access */}
            <SectionCard title="Access">
              <SettingRow label="Private Room" helper="Requires password to join">
                <Toggle checked={isPrivate} onChange={setIsPrivate} />
              </SettingRow>
              {isPrivate && (
                <div className="pt-1 pb-4 px-5">
                  <input
                    type="text"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Set a password…"
                    maxLength={20}
                    className="w-full px-4 py-3 rounded-xl font-bold text-sm text-girgit-text placeholder:text-girgit-text-muted focus:outline-none transition-all border border-girgit-border bg-girgit-surface focus:border-girgit-accent focus:bg-girgit-surface-2 focus:shadow-[0_0_15px_var(--girgit-accent-glow)]"
                  />
                </div>
              )}
              <SettingRow label="Allow Spectators" helper="Spectators and eliminated players share ghost chat">
                <Toggle checked={allowSpectators} onChange={setAllowSpectators} />
              </SettingRow>
            </SectionCard>
          </div>
        </div>

        {/* ── STICKY BOTTOM SUMMARY STRIP ── */}
        <div className="shrink-0 border-t border-girgit-border bg-girgit-surface-2 px-4 sm:px-10 py-3.5 flex flex-wrap items-center justify-center gap-x-4 sm:gap-x-6 gap-y-2 text-xs sm:text-sm font-medium text-white/70">
          <span className="flex items-center gap-1 sm:gap-2">
            <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-girgit-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
            </svg>
            {maxPlayers} <span className="hidden sm:inline">max</span> players
          </span>
          <span className="text-white/20">•</span>
          <span className="flex items-center gap-1 sm:gap-2">
            <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-girgit-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M7 21V10a5 5 0 0110 0v11l-2-2-2 2-2-2-2 2-2-2z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 10h.01M15 10h.01" />
            </svg>
            {girgitCount} girgit{girgitCount > 1 ? 's' : ''}
          </span>
          <span className="text-white/20">•</span>
          <span className="flex items-center gap-1 sm:gap-2">
            <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-girgit-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            {roundCount} <span className="hidden sm:inline">rounds</span>
          </span>
          <span className="text-white/20 hidden sm:inline">•</span>
          <span className="items-center gap-1 sm:gap-2 hidden sm:flex">
            <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-girgit-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            ~{estimatedMins} min
          </span>
        </div>

        {/* ── FOOTER ── */}
        <footer className="shrink-0 border-t border-girgit-border px-4 sm:px-10 py-4 flex flex-col-reverse sm:flex-row items-center justify-between gap-3 sm:gap-4 bg-girgit-surface-2 safe-bottom">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-girgit-border hover:border-girgit-border hover:bg-girgit-surface text-white/50 hover:text-white text-sm font-bold tracking-wider transition-all"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
            Back
          </button>

          <div className="hidden lg:flex items-center gap-2 text-[9px] text-white/20 font-bold tracking-widest uppercase">
            <kbd className="px-1.5 py-0.5 rounded bg-girgit-surface border border-girgit-border font-mono text-white/30">ESC</kbd>
            to close
          </div>

          <button
            type="submit"
            onClick={handleCreate}
            disabled={isLoading}
            className={`w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-black text-sm tracking-widest uppercase text-white transition-all duration-200 ${
              isLoading ? 'opacity-70 cursor-not-allowed scale-[0.98]' : 'hover:scale-[1.03] active:scale-[0.98]'
            }`}
            style={{
              background: 'linear-gradient(135deg, var(--girgit-muted, #594D99), var(--girgit-accent, #BCA6FF))',
              boxShadow: isLoading ? 'none' : '0 0 24px var(--girgit-accent-glow, rgba(188,166,255,0.35))',
              color: 'var(--girgit-on-accent, #0F1340)'
            }}
          >
            {isLoading ? (
              <span className="w-4 h-4 border-2 border-[#0F1340]/30 border-t-[#0F1340] rounded-full animate-spin" />
            ) : (
              <>{isEditMode ? 'Save Settings' : 'Create Room'}<svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                </svg>
              </>
            )}
          </button>
        </footer>
      </div>
    </div>
  );
}

// ── REUSABLE UI COMPONENTS ──

function SectionCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="shrink-0 rounded-2xl border border-girgit-border bg-white/[0.02] overflow-hidden backdrop-blur-sm">
      <div className="px-5 py-4 border-b border-girgit-border bg-white/[0.02]">
        <h2 className="text-xs text-white/90 font-bold tracking-[0.15em] uppercase">
          {title}
        </h2>
      </div>
      <div className="flex flex-col divide-y divide-white/5 p-1">
        {children}
      </div>
    </div>
  );
}

function SettingRow({ label, helper, children }: { label: string; helper?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 hover:bg-white/[0.02] transition-colors rounded-xl">
      <div className="flex flex-col gap-1.5 pr-4 flex-1">
        <span className="text-sm text-white/90 font-semibold">{label}</span>
        {helper && <span className="text-xs text-white/50 font-medium leading-relaxed">{helper}</span>}
      </div>
      <div className="shrink-0 flex items-center justify-end">
        {children}
      </div>
    </div>
  );
}

function SegmentedControl<T extends string | number>({
  options,
  value,
  onChange,
  suffix = '',
  format,
}: {
  options: (T | { label: React.ReactNode; value: T })[];
  value: T;
  onChange: (val: T) => void;
  suffix?: string;
  format?: (val: T) => string;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-girgit-surface-2 border border-girgit-border backdrop-blur-md">
      {options.map((opt) => {
        const val = typeof opt === 'object' ? opt.value : opt;
        const label = typeof opt === 'object' ? opt.label : format ? format(val) : `${val}${suffix}`;
        const active = value === val;
        return (
          <button
            key={String(val)}
            type="button"
            onClick={() => onChange(val)}
            className={`flex-1 min-w-[70px] sm:min-w-0 px-2 sm:px-4 py-2 rounded-lg text-xs font-semibold transition-all duration-200 whitespace-nowrap ${
              active
                ? 'bg-girgit-accent text-[#0F1340] shadow-[0_2px_10px_var(--girgit-accent-glow)]'
                : 'text-white/60 hover:text-white hover:bg-girgit-surface'
            }`}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}

function Stepper({ min, max, value, step = 1, suffix = '', onChange }: { min: number; max: number; value: number; step?: number; suffix?: string; onChange: (v: number) => void }) {
  return (
    <div className="flex items-center gap-2 p-1 rounded-xl bg-girgit-surface-2 border border-girgit-border backdrop-blur-md">
      <button
        type="button"
        disabled={value <= min}
        onClick={() => onChange(Math.max(min, value - step))}
        className="w-8 h-8 rounded-lg bg-girgit-surface hover:bg-girgit-surface-2 flex items-center justify-center text-white/70 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-all"
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M20 12H4" /></svg>
      </button>
      <div className="flex items-center justify-center min-w-[2.5rem] px-1">
        <span className="text-sm font-bold text-white whitespace-nowrap">{value}{suffix}</span>
      </div>
      <button
        type="button"
        disabled={value >= max}
        onClick={() => onChange(Math.min(max, value + step))}
        className="w-8 h-8 rounded-lg bg-girgit-surface hover:bg-girgit-surface-2 flex items-center justify-center text-white/70 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-all"
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
      </button>
    </div>
  );
}

function Toggle({ checked, onChange, disabled }: { checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative w-12 h-6 rounded-full transition-all duration-300 ${
        disabled ? 'opacity-30 cursor-not-allowed' : ''
      } ${
        checked
          ? 'bg-girgit-accent'
          : 'bg-white/10'
      }`}
    >
      <div
        className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all duration-300 ${
          checked ? 'left-7 shadow-sm' : 'left-1'
        }`}
      />
    </button>
  );
}
