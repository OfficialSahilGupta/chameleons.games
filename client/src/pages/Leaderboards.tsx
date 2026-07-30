import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAvatarUrl } from '../utils/avatar';
import SidebarMenu from '../components/SidebarMenu';

const ROUND_OPTIONS = [5, 10, 15, 20] as const;
type RoundOption = typeof ROUND_OPTIONS[number];
type RoleFilter = 'all' | 'chameleon' | 'villager';

interface LeaderboardEntry {
  _id: string;
  username: string;
  avatarUrl?: string;
  leaderboard: {
    totalScore: number;
    asChameleon?: { score: number; wins: number; gamesPlayed: number };
    asVillager?: { score: number; wins: number; gamesPlayed: number };
    rounds5?: { score: number; wins: number; gamesPlayed: number };
    rounds10?: { score: number; wins: number; gamesPlayed: number };
    rounds15?: { score: number; wins: number; gamesPlayed: number };
    rounds20?: { score: number; wins: number; gamesPlayed: number };
  };
}

function getScore(entry: LeaderboardEntry, role: RoleFilter, rounds: RoundOption | null): number {
  const lb = entry.leaderboard || {};
  if (rounds !== null) return (lb[`rounds${rounds}` as keyof typeof lb] as any)?.score ?? 0;
  if (role === 'chameleon') return lb.asChameleon?.score ?? 0;
  if (role === 'agent') return lb.asVillager?.score ?? 0;
  return lb.totalScore ?? 0;
}
function getWins(entry: LeaderboardEntry, role: RoleFilter, rounds: RoundOption | null): number {
  const lb = entry.leaderboard || {};
  if (rounds !== null) return (lb[`rounds${rounds}` as keyof typeof lb] as any)?.wins ?? 0;
  if (role === 'chameleon') return lb.asChameleon?.wins ?? 0;
  if (role === 'agent') return lb.asVillager?.wins ?? 0;
  return (lb.asChameleon?.wins ?? 0) + (lb.asVillager?.wins ?? 0);
}
function getGames(entry: LeaderboardEntry, role: RoleFilter, rounds: RoundOption | null): number {
  const lb = entry.leaderboard || {};
  if (rounds !== null) return (lb[`rounds${rounds}` as keyof typeof lb] as any)?.gamesPlayed ?? 0;
  if (role === 'chameleon') return lb.asChameleon?.gamesPlayed ?? 0;
  if (role === 'agent') return lb.asVillager?.gamesPlayed ?? 0;
  return (lb.asChameleon?.gamesPlayed ?? 0) + (lb.asVillager?.gamesPlayed ?? 0);
}

/* ── SVG Icons ─────────────────────────────────────────── */
const IconTrophy = ({ className = '' }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/>
    <path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/>
    <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/>
    <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>
  </svg>
);
const IconChameleon = ({ className = '' }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 12c0-4 3-7 7-7h2c2.5 0 4.5 1.5 5 4l1 3c.5 1.5-.5 3-2 3h-1"/>
    <path d="M16 15c0 2.5-2 4-4 4H8c-2 0-4-1.5-4-3.5"/>
    <circle cx="8" cy="7" r="1" fill="currentColor" stroke="none"/>
    <path d="M17 9l3-3"/><path d="M17 11l4-1"/><path d="M17 13l3 1"/>
    <path d="M8 19l-1 3"/><path d="M11 19v3"/>
  </svg>
);
const IconAgent = ({ className = '' }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
    <circle cx="9" cy="7" r="4"/>
    <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
    <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
  </svg>
);
const IconRefresh = ({ className = '' }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/>
  </svg>
);
const IconStar = ({ className = '' }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
  </svg>
);
const IconShield = ({ className = '' }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
  </svg>
);
const IconGamepad = ({ className = '' }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="6" y1="12" x2="10" y2="12"/><line x1="8" y1="10" x2="8" y2="14"/>
    <line x1="15" y1="13" x2="15.01" y2="13"/><line x1="18" y1="11" x2="18.01" y2="11"/>
    <rect x="2" y="6" width="20" height="12" rx="2"/>
  </svg>
);
const IconInfo = ({ className = '' }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>
  </svg>
);

/* ── Medal SVGs ─────────────────────────────────────────── */
const MedalGold = () => (
  <svg viewBox="0 0 40 40" className="w-10 h-10" fill="none">
    <circle cx="20" cy="20" r="18" fill="url(#g1)"/>
    <defs><radialGradient id="g1" cx="35%" cy="30%" r="70%"><stop offset="0%" stopColor="#fef08a"/><stop offset="60%" stopColor="#eab308"/><stop offset="100%" stopColor="#a16207"/></radialGradient></defs>
    <text x="50%" y="56%" dominantBaseline="middle" textAnchor="middle" fontSize="16" fontWeight="900" fill="#78350f" fontFamily="monospace">1</text>
  </svg>
);
const MedalSilver = () => (
  <svg viewBox="0 0 40 40" className="w-10 h-10" fill="none">
    <circle cx="20" cy="20" r="18" fill="url(#g2)"/>
    <defs><radialGradient id="g2" cx="35%" cy="30%" r="70%"><stop offset="0%" stopColor="#f1f5f9"/><stop offset="60%" stopColor="#94a3b8"/><stop offset="100%" stopColor="#475569"/></radialGradient></defs>
    <text x="50%" y="56%" dominantBaseline="middle" textAnchor="middle" fontSize="16" fontWeight="900" fill="#1e293b" fontFamily="monospace">2</text>
  </svg>
);
const MedalBronze = () => (
  <svg viewBox="0 0 40 40" className="w-10 h-10" fill="none">
    <circle cx="20" cy="20" r="18" fill="url(#g3)"/>
    <defs><radialGradient id="g3" cx="35%" cy="30%" r="70%"><stop offset="0%" stopColor="#fed7aa"/><stop offset="60%" stopColor="#f97316"/><stop offset="100%" stopColor="#9a3412"/></radialGradient></defs>
    <text x="50%" y="56%" dominantBaseline="middle" textAnchor="middle" fontSize="16" fontWeight="900" fill="#431407" fontFamily="monospace">3</text>
  </svg>
);
const MEDALS = [<MedalGold />, <MedalSilver />, <MedalBronze />];

const RANK_CARD = [
  'border-yellow-500/40 bg-gradient-to-r from-yellow-500/10 via-yellow-500/5 to-transparent shadow-[0_0_30px_rgba(234,179,8,0.1)]',
  'border-slate-400/30 bg-gradient-to-r from-slate-400/8 via-slate-400/3 to-transparent',
  'border-orange-500/30 bg-gradient-to-r from-orange-500/8 via-orange-500/3 to-transparent',
];
const SCORE_COLOR = ['text-yellow-400', 'text-slate-300', 'text-orange-400'];

/* ── Shimmer skeleton ────────────────────────────────────── */
function SkeletonRow({ delay }: { delay: number }) {
  return (
    <div className="flex items-center gap-4 p-4 rounded-2xl border border-slate-200 dark:border-white/5 overflow-hidden relative h-[76px]" style={{ animationDelay: `${delay}ms` }}>
      <div className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-green-500/8 to-transparent animate-[shimmer_1.8s_infinite_linear]" style={{ willChange: 'transform' }} />
    </div>
  );
}

export default function Leaderboards() {
  const navigate = useNavigate();
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState<RoleFilter>('all');
  const [rounds, setRounds] = useState<RoundOption | null>(null);

  const BASE = import.meta.env.PROD ? '' : `http://${window.location.hostname}:4001`;

  const fetchLeaderboard = () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (role !== 'all' && rounds === null) params.set('role', role);
    if (rounds !== null) params.set('rounds', String(rounds));
    fetch(`${BASE}/api/user/leaderboard?${params.toString()}`)
      .then(r => r.json())
      .then(data => { setEntries(Array.isArray(data) ? data : []); setLoading(false); })
      .catch(() => setLoading(false));
  };

  useEffect(() => { fetchLeaderboard(); }, [role, rounds]);

  const activeLabel =
    rounds !== null ? `${rounds}-Round Games`
    : role === 'chameleon' ? 'As Chameleon'
    : role === 'agent' ? 'As Agent'
    : 'Overall';

  return (
    <div className="flex w-full h-[100dvh] bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white overflow-hidden relative font-sans pb-16 md:pb-0 md:pl-20 flex-col">
      <SidebarMenu />

      <style>{`
        @keyframes shimmer { 0%{transform:translateX(-100%)} 100%{transform:translateX(100%)} }
        @keyframes camouflage {
          0%   { filter: hue-rotate(0deg)   brightness(1);   }
          25%  { filter: hue-rotate(90deg)  brightness(1.2); }
          50%  { filter: hue-rotate(180deg) brightness(0.9); }
          75%  { filter: hue-rotate(270deg) brightness(1.1); }
          100% { filter: hue-rotate(360deg) brightness(1);   }
        }
        .animate-camouflage { animation: camouflage 20s infinite linear; }
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        @keyframes fadeUp { from{opacity:0;transform:translateY(14px)} to{opacity:1;transform:translateY(0)} }
        .fade-row { animation: fadeUp 0.35s ease-out both; }
        @keyframes pulse-dot { 0%,100%{opacity:.5;transform:scale(1)} 50%{opacity:1;transform:scale(1.3)} }
        .pulse-dot { animation: pulse-dot 2.5s ease-in-out infinite; }
      `}</style>

      {/* watermark */}
      <div className="absolute bottom-10 right-10 pointer-events-none" style={{ opacity: 0.04 }}>
        <svg width="400" height="400" viewBox="0 0 200 220" fill="none" className="md:animate-camouflage">
          <ellipse cx="74" cy="128" rx="17" ry="19" fill="#14532d"/>
          <ellipse cx="74" cy="128" rx="13" ry="15" fill="#166534"/>
          <ellipse cx="74" cy="128" rx="9" ry="11" fill="#15803d"/>
          <ellipse cx="74" cy="128" rx="3" ry="9" fill="#020a02"/>
          <ellipse cx="77" cy="123" rx="2.5" ry="3.5" fill="white" opacity="0.35"/>
        </svg>
      </div>

      {/* ── HEADER ───────────────────────────────────────────── */}
      <header className="relative flex-none p-4 md:p-6 lg:px-12 flex justify-between items-center z-20 border-b border-slate-200 dark:border-slate-700 bg-white/95 md:bg-white/80 dark:bg-slate-900/95 md:dark:bg-slate-900/80 md:backdrop-blur-md">
        <div className="flex flex-col cursor-pointer z-10" onClick={() => navigate('/')}>
          <div className="font-display text-xl sm:text-2xl tracking-[0.2em] text-slate-800 dark:text-slate-100 uppercase transition-colors hover:text-green-600 dark:hover:text-green-400">
            CHAMELEONS
          </div>
        </div>

        <div className="absolute left-1/2 -translate-x-1/2 z-10 pointer-events-none w-auto max-w-[50%] text-center hidden sm:block">
          <h1 className="font-display tracking-[0.25em] text-lg sm:text-2xl xl:text-3xl uppercase text-transparent bg-clip-text bg-gradient-to-r from-green-500 to-emerald-600 dark:from-green-400 dark:to-emerald-400 drop-shadow-sm truncate">
            LEADERBOARD
          </h1>
        </div>
        
        <div className="sm:hidden z-10 ml-auto max-w-[50%] text-right pointer-events-none">
          <h1 className="font-display tracking-[0.1em] text-sm uppercase text-transparent bg-clip-text bg-gradient-to-r from-green-500 to-emerald-600 dark:from-green-400 dark:to-emerald-400 truncate">
            LEADERBOARD
          </h1>
        </div>
      </header>

      {/* ── MAIN ─────────────────────────────────────────────── */}
      <div className="flex-1 min-h-0 overflow-hidden z-10 px-2 sm:px-6 md:px-12 py-2 sm:py-4 md:py-8">
        <div className="max-w-7xl mx-auto h-full flex flex-col lg:flex-row gap-3 sm:gap-6 lg:gap-8 items-start">

          {/* ── RIGHT SIDEBAR (Filters moved to top for mobile) ───────────────────────────────── */}
          <div className="w-full lg:w-80 h-auto lg:h-full flex flex-col gap-2 lg:gap-5 shrink-0 overflow-visible lg:overflow-y-auto no-scrollbar lg:pb-4">

            {/* Filter Card */}
            <div className="relative rounded-xl lg:rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 md:bg-white/80 md:dark:bg-slate-800/40 md:backdrop-blur-xl overflow-hidden shrink-0">
              <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-green-500/60 to-transparent" />
              <div className="p-2 sm:p-4 lg:p-5 flex flex-col gap-2 lg:gap-5">

                {/* Role filter */}
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5">
                    <IconShield className="w-3 h-3 text-slate-400 dark:text-gray-500" />
                    <span className="text-[9px] font-black tracking-[0.2em] uppercase text-slate-400 dark:text-gray-500">Role</span>
                  </div>
                  <div className="flex flex-row lg:flex-col gap-1.5 lg:gap-2 overflow-x-auto no-scrollbar pb-1 lg:pb-0 snap-x">
                    {([
                      { id: 'all' as RoleFilter, label: 'All Players', icon: <IconTrophy className="w-3 h-3 lg:w-4 lg:h-4 shrink-0" /> },
                      { id: 'chameleon' as RoleFilter, label: 'Chameleon', icon: <IconChameleon className="w-3 h-3 lg:w-4 lg:h-4 shrink-0" /> },
                      { id: 'agent' as RoleFilter, label: 'Agent', icon: <IconAgent className="w-3 h-3 lg:w-4 lg:h-4 shrink-0" /> },
                    ]).map(({ id, label, icon }) => {
                      const active = role === id && rounds === null;
                      return (
                        <button
                          key={id}
                          onClick={() => { setRole(id); setRounds(null); }}
                          className={`w-auto shrink-0 snap-start flex items-center justify-center lg:justify-start gap-1.5 lg:gap-3 px-3 lg:px-4 py-1.5 lg:py-2.5 rounded-lg lg:rounded-xl text-[9px] lg:text-xs font-black tracking-wider uppercase transition-all duration-200 ${
                            active
                              ? 'bg-green-500 text-black shadow-[0_0_20px_rgba(34,197,94,0.3)]'
                              : 'bg-slate-100 dark:bg-slate-800/60 text-slate-600 dark:text-gray-400 border border-slate-200 dark:border-white/8 hover:border-green-500/40 hover:text-green-500 dark:hover:text-green-400'
                          }`}
                        >
                          {icon}{label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Round type filter */}
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5">
                    <IconGamepad className="w-3 h-3 text-slate-400 dark:text-gray-500" />
                    <span className="text-[9px] font-black tracking-[0.2em] uppercase text-slate-400 dark:text-gray-500">Round Type</span>
                  </div>
                  <div className="flex flex-row lg:grid lg:grid-cols-2 gap-1.5 lg:gap-2 overflow-x-auto no-scrollbar pb-1 lg:pb-0 snap-x">
                    <button
                      onClick={() => setRounds(null)}
                      className={`shrink-0 snap-start w-auto px-3 py-1.5 lg:py-2.5 rounded-lg lg:rounded-xl text-[9px] lg:text-xs font-black tracking-wider uppercase transition-all duration-200 lg:col-span-2 flex items-center justify-center ${
                        rounds === null
                          ? 'bg-green-500 text-black shadow-[0_0_20px_rgba(34,197,94,0.3)]'
                          : 'bg-slate-100 dark:bg-slate-800/60 text-slate-600 dark:text-gray-400 border border-slate-200 dark:border-white/8 hover:border-green-500/40 hover:text-green-500 dark:hover:text-green-400'
                      }`}
                    >
                      Any Round Count
                    </button>
                    {ROUND_OPTIONS.map(n => (
                      <button
                        key={n}
                        onClick={() => setRounds(n)}
                        className={`shrink-0 snap-start w-auto px-3 py-1.5 lg:py-2.5 rounded-lg lg:rounded-xl text-[9px] lg:text-xs font-black tracking-wider uppercase transition-all duration-200 flex items-center justify-center ${
                          rounds === n
                            ? 'bg-green-500 text-black shadow-[0_0_15px_rgba(34,197,94,0.3)]'
                            : 'bg-slate-100 dark:bg-slate-800/60 text-slate-600 dark:text-gray-400 border border-slate-200 dark:border-white/8 hover:border-green-500/40 hover:text-green-500 dark:hover:text-green-400'
                        }`}
                      >
                        {n} Rounds
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Point System Card */}
            <div className="hidden lg:block relative rounded-2xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800/40 backdrop-blur-xl overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-green-500/40 to-transparent" />
              <div className="p-4 sm:p-5 space-y-4">
                <div className="flex items-center gap-2">
                  <IconTrophy className="w-4 h-4 text-green-400" />
                  <span className="text-[10px] font-black tracking-[0.2em] uppercase text-slate-500 dark:text-gray-400">Point System</span>
                </div>
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-green-500/5 border border-green-500/15">
                    <div className="flex items-center gap-2">
                      <IconChameleon className="w-5 h-5 text-green-400 shrink-0" />
                      <span className="text-xs font-bold text-slate-700 dark:text-gray-300">Chameleon wins</span>
                    </div>
                    <span className="font-black text-green-400 text-base font-mono shrink-0">+100</span>
                  </div>
                  <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-emerald-500/5 border border-emerald-500/15">
                    <div className="flex items-center gap-2">
                      <IconAgent className="w-5 h-5 text-emerald-400 shrink-0" />
                      <span className="text-xs font-bold text-slate-700 dark:text-gray-300">Agents win</span>
                    </div>
                    <span className="font-black text-emerald-400 text-base font-mono shrink-0">+50</span>
                  </div>
                </div>
              </div>
            </div>

          </div>

          {/* ── LEFT: Leaderboard list ──────────────────────── */}
          <div className="flex-1 w-full min-h-0 flex flex-col gap-2 lg:gap-4 pb-2">

            {/* Section header */}
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-green-500/10 border border-green-500/20 flex items-center justify-center">
                  <IconTrophy className="w-4 h-4 text-green-400" />
                </div>
                <div>
                  <h2 className="text-xl font-black tracking-wider text-slate-900 dark:text-white uppercase">
                    Rankings
                  </h2>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <div className="w-1.5 h-1.5 rounded-full bg-green-500 pulse-dot" />
                    <span className="text-[10px] font-bold tracking-widest uppercase text-slate-400 dark:text-gray-500">
                      {activeLabel}
                    </span>
                  </div>
                </div>
              </div>

              <button
                onClick={fetchLeaderboard}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold tracking-wider uppercase border border-slate-200 dark:border-white/10 hover:border-green-500/40 text-slate-500 dark:text-gray-400 hover:text-green-400 bg-white/60 dark:bg-slate-800/30 transition-all"
              >
                <IconRefresh className="w-3.5 h-3.5" />
                Refresh
              </button>
            </div>

            {/* Board */}
            <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar pr-1 lg:pr-2">
              {loading ? (
              <div className="space-y-2.5">
                {[...Array(8)].map((_, i) => <SkeletonRow key={i} delay={i * 60} />)}
              </div>
            ) : entries.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-32 gap-5 border border-dashed border-slate-200 dark:border-white/8 rounded-2xl bg-white/30 dark:bg-slate-800/10">
                <div className="w-20 h-20 rounded-2xl bg-slate-100 dark:bg-slate-800/40 border border-slate-200 dark:border-white/5 flex items-center justify-center">
                  <IconTrophy className="w-10 h-10 text-slate-300 dark:text-slate-600" />
                </div>
                <div className="text-center space-y-1">
                  <div className="font-black tracking-widest text-slate-500 dark:text-gray-400 uppercase">No Rankings Yet</div>
                  <div className="text-xs text-slate-400 dark:text-gray-600 tracking-wide">Play games to appear here!</div>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                {entries.map((entry, i) => {
                  const score = getScore(entry, role, rounds);
                  const wins = getWins(entry, role, rounds);
                  const games = getGames(entry, role, rounds);
                  const isTop = i < 3;
                  const cardCls = RANK_CARD[i] ?? 'border-slate-200 dark:border-white/5 bg-white/50 dark:bg-slate-800/20';
                  const winRate = games > 0 ? Math.round((wins / games) * 100) : 0;

                  return (
                    <div
                      key={entry._id}
                      className={`relative flex items-center gap-3 sm:gap-4 px-3 sm:px-5 py-3 sm:py-4 rounded-2xl border transition-all duration-300 hover:scale-[1.005] fade-row ${cardCls}`}
                      style={{ animationDelay: `${i * 35}ms` }}
                    >
                      {/* #1 top accent */}
                      {i === 0 && <div className="absolute top-0 left-0 right-0 h-[2px] rounded-t-2xl bg-gradient-to-r from-transparent via-yellow-400/80 to-transparent" />}

                      {/* Medal / rank */}
                      <div className="shrink-0 w-10 flex items-center justify-center">
                        {isTop ? MEDALS[i] : (
                          <span className="font-black text-base text-slate-400 dark:text-slate-600 font-mono w-10 text-center">#{i + 1}</span>
                        )}
                      </div>

                      {/* Avatar */}
                      <div className={`relative shrink-0 ${isTop ? 'w-12 h-12' : 'w-10 h-10'}`}>
                        <div className={`w-full h-full rounded-full overflow-hidden border-2 bg-white/5 ${i === 0 ? 'border-yellow-400/60' : i === 1 ? 'border-slate-400/40' : i === 2 ? 'border-orange-500/40' : 'border-white/10'}`}>
                          <img src={getAvatarUrl(entry.avatarUrl) || `https://api.dicebear.com/7.x/avataaars/svg?seed=${entry.username}`} alt={entry.username} className="w-full h-full object-cover" />
                        </div>
                        {i === 0 && (
                          <div className="absolute -top-1 -right-1 w-4 h-4 bg-yellow-400 rounded-full flex items-center justify-center">
                            <IconStar className="w-2.5 h-2.5 text-yellow-900" />
                          </div>
                        )}
                      </div>

                      {/* Name + games */}
                      <div className="flex-1 min-w-0">
                        <div className={`font-black truncate tracking-wide ${isTop ? 'text-lg text-slate-900 dark:text-white' : 'text-base text-slate-800 dark:text-gray-200'}`}>
                          {entry.username}
                        </div>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <IconGamepad className="w-3 h-3 text-slate-400 dark:text-gray-600" />
                          <span className="text-[10px] text-slate-400 dark:text-gray-500 font-mono">{games} game{games !== 1 ? 's' : ''}</span>
                        </div>
                      </div>

                      {/* Win rate bar */}
                      <div className="hidden md:flex flex-col gap-1.5 w-32 shrink-0">
                        <div className="flex justify-between items-center">
                          <span className="text-[9px] font-bold tracking-widest uppercase text-slate-400 dark:text-gray-500">Win Rate</span>
                          <span className="text-[10px] font-black font-mono text-slate-600 dark:text-gray-400">{winRate}%</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-700/60 overflow-hidden">
                          <div className="h-full rounded-full bg-gradient-to-r from-green-500 to-emerald-400 transition-all duration-700" style={{ width: `${winRate}%` }} />
                        </div>
                      </div>

                      {/* Wins */}
                      <div className="hidden sm:flex flex-col items-end shrink-0">
                        <span className="text-[9px] font-black tracking-widest uppercase text-slate-400 dark:text-gray-500">Wins</span>
                        <span className="font-black text-lg font-mono text-slate-800 dark:text-gray-200">{wins}</span>
                      </div>

                      {/* Score & Mobile Stats */}
                      <div className="flex flex-col items-end shrink-0">
                        <span className="text-[9px] font-black tracking-widest uppercase text-slate-400 dark:text-gray-500">Score</span>
                        <span className={`font-black text-lg sm:text-xl font-mono ${SCORE_COLOR[i] ?? 'text-green-400'}`}>
                          {score.toLocaleString()}
                        </span>
                        <div className="flex sm:hidden items-center gap-1.5 mt-0.5 text-[9px] font-bold text-slate-500 dark:text-gray-400">
                          <span>{wins}W</span>
                          <span className="opacity-50">•</span>
                          <span className={winRate >= 50 ? 'text-green-500' : ''}>{winRate}%</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            </div>

            {/* Guest notice */}
            <div className="shrink-0 flex items-start gap-2 sm:gap-3 p-3 sm:p-4 mt-2 w-full bg-slate-100 dark:bg-slate-800/20 border border-slate-200 dark:border-white/5 rounded-xl">
              <IconInfo className="w-4 h-4 text-slate-400 dark:text-gray-500 shrink-0 mt-0.5" />
              <p className="text-xs text-slate-500 dark:text-gray-500 leading-relaxed text-left">
                <span className="font-bold text-slate-700 dark:text-gray-300">Signed-in players only.</span>{' '}
                Guest scores exist only for that session and are not saved to this leaderboard.
              </p>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
