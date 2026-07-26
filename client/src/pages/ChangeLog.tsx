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
    version: 'v2.1 — The Comms Update',
    date: 'July 26, 2026',
    active: true,
    color: 'green',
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
  return (
    <PageLayout title="What's New">
      <div className="w-full space-y-14 pb-16 pt-4">
        {versions.map((v, vi) => (
          <div key={vi} className={`relative pl-8 border-l-2 ${v.active ? 'border-green-500' : 'border-slate-200 dark:border-gray-800'}`}>
            {/* Timeline dot */}
            <div className={`absolute -left-[11px] top-1 w-5 h-5 rounded-full border-4 border-white dark:border-slate-900 ${v.active ? 'bg-green-500 shadow-[0_0_12px_rgba(34,197,94,0.5)]' : 'bg-slate-400 dark:bg-gray-600'}`} />

            <h3 className={`text-2xl md:text-3xl font-black mb-1 tracking-wide ${v.active ? 'text-slate-900 dark:text-white' : 'text-slate-400 dark:text-gray-500'}`}>
              {v.version}
            </h3>
            <span className={`text-sm font-bold uppercase tracking-widest block mb-8 ${v.active ? 'text-green-400' : 'text-slate-400 dark:text-gray-600'}`}>
              {v.date}
            </span>

            <ul className="space-y-6">
              {v.items.map((item, ii) => (
                <li key={ii} className="flex items-start gap-4">
                  <span className={`shrink-0 mt-0.5 ${v.active ? 'text-green-500' : 'text-slate-400 dark:text-gray-600'}`}>
                    {icons[item.icon]}
                  </span>
                  <div>
                    <p className={`font-black text-base tracking-wide ${v.active ? 'text-slate-900 dark:text-white' : 'text-slate-400 dark:text-gray-500'}`}>
                      {item.title}
                    </p>
                    <p className={`text-sm font-light leading-relaxed mt-1 ${v.active ? 'text-slate-600 dark:text-gray-400' : 'text-slate-400 dark:text-gray-600'}`}>
                      {item.desc}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </PageLayout>
  );
}
