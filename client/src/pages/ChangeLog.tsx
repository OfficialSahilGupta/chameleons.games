import { useState } from 'react';
import type { ReactNode } from 'react';
import PageLayout from '../components/PageLayout';

const icons: Record<string, ReactNode> = {
  whatsapp: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
      <line x1="9" y1="10" x2="9" y2="10" strokeWidth="2.5" />
      <line x1="12" y1="10" x2="12" y2="10" strokeWidth="2.5" />
      <line x1="15" y1="10" x2="15" y2="10" strokeWidth="2.5" />
    </svg>
  ),
  status: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" />
      <circle cx="19" cy="7" r="2.5" fill="currentColor" stroke="none" className="text-green-400" />
    </svg>
  ),
  mention: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6">
      <circle cx="12" cy="12" r="4" />
      <path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-3.92 7.94" />
    </svg>
  ),
  reaction: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6">
      <circle cx="12" cy="12" r="10" />
      <path d="M8 13s1.5 2 4 2 4-2 4-2" />
      <line x1="9" y1="9" x2="9.01" y2="9" strokeWidth="2.5" />
      <line x1="15" y1="9" x2="15.01" y2="9" strokeWidth="2.5" />
    </svg>
  ),
  reply: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6">
      <polyline points="9 17 4 12 9 7" />
      <path d="M20 18v-2a4 4 0 0 0-4-4H4" />
    </svg>
  ),
  design: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6">
      <circle cx="12" cy="12" r="10" />
      <circle cx="12" cy="12" r="3" />
      <line x1="12" y1="2" x2="12" y2="5" />
      <line x1="12" y1="19" x2="12" y2="22" />
      <line x1="2" y1="12" x2="5" y2="12" />
      <line x1="19" y1="12" x2="22" y2="12" />
    </svg>
  ),
  mobile: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6">
      <rect x="5" y="2" width="14" height="20" rx="2" ry="2" />
      <line x1="12" y1="18" x2="12.01" y2="18" strokeWidth="2.5" />
    </svg>
  ),
  profile: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  ),
  leaderboard: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6">
      <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
      <polyline points="17 6 23 6 23 12" />
    </svg>
  ),
  settings: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  ),
  multiplayer: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  ),
  room: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6">
      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <polyline points="9 22 9 12 15 12 15 22" />
    </svg>
  ),
};

const versions = [
  {
    version: 'v2.2 — Rankings Refined',
    date: 'July 27, 2026',
    active: true,
    color: 'green',
    items: [
      {
        icon: 'design',
        title: 'Dashboard Layout',
        desc: "The leaderboard now features a premium, full-screen layout that fits perfectly on one page without any awkward scrolling.",
      },
      {
        icon: 'profile',
        title: 'Guest Sessions',
        desc: "Guest scores are now strictly temporary and only exist for the duration of your current play session.",
      },
      {
        icon: 'leaderboard',
        title: 'Verified Rankings',
        desc: "The permanent global rankings are now exclusively reserved for signed-in players, keeping the competition fierce and fair.",
      },
      {
        icon: 'mobile',
        title: 'Responsive Fit',
        desc: "Whether you're on a massive monitor or a laptop, the rankings intuitively adapt to maximize your screen space.",
      },
    ],
  },
  {
    version: 'v2.1 — The Comms Update',
    date: 'July 26, 2026',
    active: false,
    color: 'gray',
    items: [
      {
        icon: 'whatsapp',
        title: 'WhatsApp-style Chat',
        desc: "Your messages now appear on the right side, everyone else's on the left — just like texting a friend.",
      },
      {
        icon: 'status',
        title: 'Live Player Status',
        desc: "Each player in the room shows a green dot when they're online and a red dot when they've left or lost connection.",
      },
      {
        icon: 'reaction',
        title: 'React to Messages',
        desc: 'Tap any message and add a quick emoji reaction — 👍 🔥 😂 and more. Everyone in the room sees it instantly.',
      },
      {
        icon: 'reply',
        title: 'Reply to Messages',
        desc: 'Hit reply on any message and your response will show exactly what you were replying to — no confusion.',
      },
      {
        icon: 'mention',
        title: 'Tag Your Teammates',
        desc: "Type @ followed by someone's name to mention them. Their name lights up in a clean green glow in the chat.",
      },
    ],
  },
  {
    version: 'v2.0 — The Big Glow-Up',
    date: 'July 26, 2026',
    active: false,
    color: 'gray',
    items: [
      {
        icon: 'design',
        title: 'Brand New Look',
        desc: 'The entire game got a sleek visual redesign — dark mode, smoother layouts, and a much more polished feel.',
      },
      {
        icon: 'mobile',
        title: 'Works on Any Device',
        desc: "Whether you're on a phone, tablet, or desktop — the game adapts and looks great everywhere.",
      },
      {
        icon: 'profile',
        title: 'Player Profiles',
        desc: 'You now have your own profile page where you can see your stats and customise your avatar.',
      },
      {
        icon: 'leaderboard',
        title: 'Leaderboards',
        desc: "See who's topping the charts across all games. Compete with everyone for the #1 spot.",
      },
      {
        icon: 'settings',
        title: 'Preferences Page',
        desc: 'Personalise your experience — toggle dark mode, adjust settings, and make the game feel like yours.',
      },
    ],
  },
  {
    version: 'v1.1 — Play Together',
    date: 'July 24, 2026',
    active: false,
    color: 'gray',
    items: [
      {
        icon: 'multiplayer',
        title: 'Real-Time Multiplayer',
        desc: 'Everything now syncs instantly across all players. No refreshing needed — when something happens, everyone sees it at the same time.',
      },
      {
        icon: 'room',
        title: 'Rooms & Categories',
        desc: 'Create a room, invite your friends with a code, and pick a word category to play in.',
      },
    ],
  },
];

export default function ChangeLog() {
  const [activeVersion, setActiveVersion] = useState(0);

  const selected = versions[activeVersion];

  return (
    <PageLayout title="What's New" fullWidth>
      <div className="flex flex-col lg:flex-row gap-8 lg:gap-12 h-full w-full pt-4">
        
        {/* ── LEFT: Version History Sidebar ── */}
        <div className="w-full lg:w-80 shrink-0 flex flex-col gap-2 sm:gap-3">
          <div className="text-[10px] sm:text-xs font-black tracking-[0.2em] uppercase text-slate-400 dark:text-gray-500 mb-1 lg:mb-2 pl-2">
            Update History
          </div>
          <div className="flex flex-row lg:flex-col overflow-x-auto lg:overflow-y-auto lg:overflow-x-hidden no-scrollbar gap-3 pb-2 lg:pb-8 snap-x snap-mandatory">
            {versions.map((v, vi) => {
              const isActive = vi === activeVersion;
              return (
                <button
                  key={vi}
                  onClick={() => setActiveVersion(vi)}
                  className={`relative shrink-0 snap-start w-[220px] sm:w-[260px] lg:w-full flex flex-col items-start p-3 sm:p-4 rounded-2xl border transition-all duration-300 text-left ${
                    isActive 
                      ? 'bg-green-500/10 dark:bg-green-500/10 border-green-500/30 dark:border-green-400/30 shadow-[0_0_20px_rgba(34,197,94,0.1)]' 
                      : 'bg-white/40 dark:bg-slate-800/20 border-slate-200/50 dark:border-white/5 hover:bg-white/60 dark:hover:bg-slate-800/40 hover:border-slate-300 dark:hover:border-white/10'
                  }`}
                >
                  {isActive && (
                    <div className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-1.5 lg:left-0 lg:top-1/2 lg:-translate-y-1/2 lg:-translate-x-0 lg:w-1.5 lg:h-8 bg-green-500 rounded-b-full lg:rounded-r-full shadow-[0_0_10px_rgba(34,197,94,0.8)]" />
                  )}
                  <h4 className={`font-black text-lg tracking-wide transition-colors ${
                    isActive ? 'text-green-600 dark:text-green-400' : 'text-slate-700 dark:text-gray-300'
                  }`}>
                    {v.version.split(' — ')[0]}
                  </h4>
                  <div className={`text-xs font-bold uppercase tracking-widest mt-1 ${
                    isActive ? 'text-green-700/70 dark:text-green-300/70' : 'text-slate-400 dark:text-gray-500'
                  }`}>
                    {v.date}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* ── RIGHT: Selected Version Details ── */}
        <div className="flex-1 min-w-0 h-full flex flex-col">
          <div className="mb-4 sm:mb-8">
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-black tracking-wide text-transparent bg-clip-text bg-gradient-to-r from-green-600 to-emerald-400 dark:from-green-400 dark:to-emerald-300 mb-2">
              {selected.version}
            </h2>
            <p className="text-sm font-bold uppercase tracking-[0.15em] text-slate-500 dark:text-gray-400">
              Released {selected.date}
            </p>
          </div>

          <div className="flex-1 overflow-y-auto no-scrollbar pb-16">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5 fade-up" key={activeVersion}>
              {selected.items.map((item, ii) => (
                <div key={ii} className="group flex flex-col sm:flex-row items-start gap-3 sm:gap-5 p-4 sm:p-6 rounded-2xl sm:rounded-3xl border border-slate-200/60 dark:border-white/5 bg-white/40 dark:bg-slate-800/30 backdrop-blur-md transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-green-500/5 hover:border-green-500/30">
                  
                  <div className="shrink-0 w-10 h-10 sm:w-14 sm:h-14 flex items-center justify-center rounded-xl sm:rounded-2xl transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3 bg-gradient-to-br from-green-400 to-emerald-500 text-white shadow-lg shadow-green-500/20">
                    {icons[item.icon]}
                  </div>
                  
                  <div className="flex-1 min-w-0 pt-1">
                    <h4 className="font-black text-lg tracking-wide mb-2 text-slate-900 dark:text-white transition-colors duration-300 group-hover:text-green-600 dark:group-hover:text-green-400">
                      {item.title}
                    </h4>
                    <p className="text-sm leading-relaxed text-slate-600 dark:text-gray-400 font-medium">
                      {item.desc}
                    </p>
                  </div>

                </div>
              ))}
            </div>
          </div>
        </div>

      </div>
    </PageLayout>
  );
}
