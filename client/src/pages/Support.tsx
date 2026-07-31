import { useEffect, useRef, useState } from 'react';
import PageLayout from '../components/PageLayout';

/* ─── SVG Icons ─────────────────────────────────────────────── */
const IconCoffee = ({ className = 'w-5 h-5' }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
    <path d="M17 8h1a4 4 0 1 1 0 8h-1" />
    <path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z" fill="currentColor" fillOpacity="0.2" />
    <line x1="6" y1="2" x2="6" y2="4" /><line x1="10" y1="2" x2="10" y2="4" /><line x1="14" y1="2" x2="14" y2="4" />
  </svg>
);
const IconHeart = ({ className = 'w-4 h-4' }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" className={className} viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth={1.5}>
    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
  </svg>
);
const IconShield = ({ className = 'w-4 h-4' }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" fill="currentColor" fillOpacity="0.15" />
    <polyline points="9 12 11 14 15 10" />
  </svg>
);
const IconSparkles = ({ className = 'w-4 h-4' }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 3v1m0 16v1M4.22 4.22l.71.71m12.73 12.73.71.71M3 12h1m16 0h1M4.22 19.78l.71-.71M18.36 5.64l.71-.71" />
    <circle cx="12" cy="12" r="4" fill="currentColor" fillOpacity="0.15" />
  </svg>
);
const IconRocket = ({ className = 'w-4 h-4' }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
    <path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z" fill="currentColor" fillOpacity="0.2" />
    <path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z" fill="currentColor" fillOpacity="0.2" />
    <path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0" /><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5" />
  </svg>
);
const IconStar = ({ className = 'w-4 h-4' }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" className={className} viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth={1.2}>
    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
  </svg>
);
const IconMegaphone = ({ className = 'w-4 h-4' }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
    <path d="m3 11 18-5v12L3 14v-3z" fill="currentColor" fillOpacity="0.15" />
    <path d="M11.6 16.8a3 3 0 1 1-5.8-1.6" />
  </svg>
);
const IconBadge = ({ className = 'w-4 h-4' }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="8" r="6" fill="currentColor" fillOpacity="0.15" />
    <path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11" />
  </svg>
);
const IconServer = ({ className = 'w-4 h-4' }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="2" width="20" height="8" rx="2" fill="currentColor" fillOpacity="0.15" />
    <rect x="2" y="14" width="20" height="8" rx="2" fill="currentColor" fillOpacity="0.15" />
    <line x1="6" y1="6" x2="6.01" y2="6" strokeWidth={3} /><line x1="6" y1="18" x2="6.01" y2="18" strokeWidth={3} />
  </svg>
);
const IconArrowRight = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 12h14" /><path d="m12 5 7 7-7 7" />
  </svg>
);

/* ─── Data ───────────────────────────────────────────────────── */
type Perk = { icon: React.ReactNode; text: string };

const TIERS: {
  name: string; price: string; sub: string;
  perks: Perk[]; accentFrom: string; accentTo: string;
  borderIdle: string; borderHover: string; glowColor: string;
  badge: string | null; featured: boolean;
}[] = [
  {
    name: 'Espresso', price: '$3', sub: 'A quick sip of support',
    perks: [
      { icon: <IconHeart className="w-3.5 h-3.5 text-rose-400 shrink-0" />, text: 'Our eternal gratitude' },
      { icon: <IconSparkles className="w-3.5 h-3.5 text-emerald-400 shrink-0" />, text: 'Good vibes, guaranteed' },
    ],
    accentFrom: 'from-green-500/10', accentTo: 'to-emerald-500/5',
    borderIdle: 'border-green-500/20', borderHover: 'hover:border-green-400/60',
    glowColor: 'hover:shadow-[0_0_35px_rgba(52,211,153,0.15)]',
    badge: null, featured: false,
  },
  {
    name: 'Latte', price: '$5', sub: 'Fuel a whole feature sprint',
    perks: [
      { icon: <IconRocket className="w-3.5 h-3.5 text-green-400 shrink-0" />, text: 'Funds a feature sprint' },
      { icon: <IconShield className="w-3.5 h-3.5 text-emerald-400 shrink-0" />, text: 'Squashes real bugs' },
      { icon: <IconHeart className="w-3.5 h-3.5 text-rose-400 shrink-0" />, text: 'Name in our hearts' },
    ],
    accentFrom: 'from-green-400/20', accentTo: 'to-emerald-500/10',
    borderIdle: 'border-green-400/40', borderHover: 'hover:border-green-300/80',
    glowColor: 'hover:shadow-[0_0_40px_rgba(52,211,153,0.25)]',
    badge: 'Most Popular', featured: true,
  },
  {
    name: 'Cold Brew', price: '$10', sub: 'Go all-in on Chameleons',
    perks: [
      { icon: <IconServer className="w-3.5 h-3.5 text-sky-400 shrink-0" />, text: 'Server upgrade fund' },
      { icon: <IconStar className="w-3.5 h-3.5 text-teal-400 shrink-0" />, text: 'Feature request priority' },
      { icon: <IconMegaphone className="w-3.5 h-3.5 text-purple-400 shrink-0" />, text: 'Changelog shoutout' },
      { icon: <IconBadge className="w-3.5 h-3.5 text-emerald-400 shrink-0" />, text: 'VIP supporter badge' },
    ],
    accentFrom: 'from-emerald-500/10', accentTo: 'to-teal-600/5',
    borderIdle: 'border-emerald-500/20', borderHover: 'hover:border-emerald-400/60',
    glowColor: 'hover:shadow-[0_0_35px_rgba(16,185,129,0.15)]',
    badge: null, featured: false,
  },
];

const FUNDS = [
  { icon: <IconServer className="w-4 h-4 text-sky-400" />, color: 'text-sky-400', title: 'Server Costs', desc: 'Online 24/7' },
  { icon: <IconShield className="w-4 h-4 text-emerald-400" />, color: 'text-emerald-400', title: 'Security', desc: 'Patches & updates' },
  { icon: <IconSparkles className="w-4 h-4 text-purple-400" />, color: 'text-purple-400', title: 'New Features', desc: 'New game modes' },
  { icon: <IconCoffee className="w-4 h-4 text-green-400" />, color: 'text-green-400', title: 'Developer Fuel', desc: 'Late-night code' },
];

/* ─── Page ───────────────────────────────────────────────────── */
export default function Support() {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [showComingSoon, setShowComingSoon] = useState(false);

  const handleSupportClick = (e: React.MouseEvent) => {
    e.preventDefault();
    setShowComingSoon(true);
  };

  useEffect(() => {
    // Center the featured $5 card on mobile load
    if (scrollRef.current && window.innerWidth < 768) {
      const container = scrollRef.current;
      const centerCard = container.children[1] as HTMLElement; // $5 is the second item
      if (centerCard) {
        // Small delay ensures layout is fully rendered before scrolling
        setTimeout(() => {
          const scrollPos = centerCard.offsetLeft - (container.offsetWidth / 2) + (centerCard.offsetWidth / 2);
          container.scrollTo({ left: scrollPos, behavior: 'smooth' });
        }, 100);
      }
    }
  }, []);

  return (
    <PageLayout title="Support Us" fullWidth>
      <style>{`
        @keyframes steam {
          0%   { transform: translateY(0px) scale(1); opacity: 0.7; }
          100% { transform: translateY(-18px) scale(0.6); opacity: 0; }
        }
        .steam-1 { animation: steam 2s ease-in-out infinite; }
        .steam-2 { animation: steam 2s ease-in-out 0.35s infinite; }
        .steam-3 { animation: steam 2s ease-in-out 0.7s infinite; }

        @keyframes float-cup {
          0%, 100% { transform: translateY(0px); }
          50%       { transform: translateY(-5px); }
        }
        .float-cup { animation: float-cup 3.5s ease-in-out infinite; }

        @keyframes shine-sweep {
          0%   { background-position: -200% center; }
          100% { background-position: 200% center; }
        }
        .shine-cta {
          background: linear-gradient(90deg, #4ade80, #059669, #4ade80);
          background-size: 200% auto;
          animation: shine-sweep 2.8s linear infinite;
          text-shadow: 0 1px 2px rgba(0,0,0,0.2);
        }

        @keyframes glow-pulse {
          0%, 100% { box-shadow: 0 0 20px rgba(52,211,153,0.3); }
          50%       { box-shadow: 0 0 40px rgba(52,211,153,0.55); }
        }
        .featured-glow { animation: glow-pulse 2.5s ease-in-out infinite; }

        .tier-card { transition: transform 0.25s ease, box-shadow 0.25s ease, border-color 0.25s ease; }
        .tier-card:hover { transform: translateY(-2px); }
        @media (min-width: 768px) {
          .tier-card:hover { transform: translateY(-4px) scale(1.015); }
        }

        @keyframes modal-pop {
          0% { opacity: 0; transform: scale(0.95); }
          100% { opacity: 1; transform: scale(1); }
        }
        @keyframes fade-in {
          0% { opacity: 0; }
          100% { opacity: 1; }
        }
        .animate-modal-pop { animation: modal-pop 0.25s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        .animate-fade-in { animation: fade-in 0.2s ease-out forwards; }
      `}</style>

      {/* ── Outer shell — 3 flex zones ── */}
      <div className="flex flex-col gap-3 md:gap-5 h-full min-h-0 pb-2">

        {/* ════════════════════════════════════════════
            ZONE 1 — HERO STRIP
        ════════════════════════════════════════════ */}
        <div className="flex-none flex flex-col md:flex-row items-center justify-between gap-2.5 sm:gap-6 rounded-2xl border border-slate-200 dark:border-white/10 bg-white/60 dark:bg-white/5 backdrop-blur-sm px-4 pt-8 pb-3 sm:px-6 md:py-4">

          {/* Left: animated cup */}
          <div className="relative float-cup shrink-0">
            {/* steam wisps */}
            <div className="absolute -top-6 left-1/2 -translate-x-1/2 flex gap-1.5 pointer-events-none">
              <span className="steam-1 block w-0.5 h-4 rounded-full bg-gradient-to-t from-green-400/70 to-transparent" />
              <span className="steam-2 block w-0.5 h-5 rounded-full bg-gradient-to-t from-green-400/70 to-transparent" />
              <span className="steam-3 block w-0.5 h-4 rounded-full bg-gradient-to-t from-green-400/70 to-transparent" />
            </div>
            <div className="w-12 h-12 md:w-14 md:h-14 rounded-2xl bg-gradient-to-br from-green-500/25 to-emerald-600/15 border border-green-500/30 flex items-center justify-center shadow-[0_0_25px_rgba(52,211,153,0.2)]">
              <IconCoffee className="w-6 h-6 md:w-7 md:h-7 text-green-400" />
            </div>
          </div>

          {/* Center: headline */}
          <div className="flex-1 min-w-0 text-center md:text-left">
            <h1 className="text-xl md:text-2xl font-black tracking-tight text-slate-900 dark:text-white leading-tight">
              Keep Chameleons{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-emerald-500">
                Free &amp; Alive
              </span>
            </h1>
            <p className="text-[10px] md:text-sm text-slate-500 dark:text-gray-400 mt-0.5 font-medium">
              No ads · No fees · 100% community-supported
            </p>
          </div>

          {/* Right: CTA button */}
          <button
            onClick={handleSupportClick}
            className="shine-cta shrink-0 inline-flex items-center gap-2 px-4 py-2 md:px-5 md:py-2.5 rounded-xl font-black text-sm md:text-base text-slate-900 md:hover:scale-105 hover:-translate-y-0.5 transition-transform duration-200"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 md:w-5 md:h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
              <path d="M17 8h1a4 4 0 1 1 0 8h-1" />
              <path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z" fill="currentColor" fillOpacity="0.25" />
              <line x1="6" y1="2" x2="6" y2="4" /><line x1="10" y1="2" x2="10" y2="4" /><line x1="14" y1="2" x2="14" y2="4" />
            </svg>
            Buy Me a Coffee
          </button>
        </div>

        {/* ════════════════════════════════════════════
            ZONE 2 — TIER CARDS  (main visual focus)
        ════════════════════════════════════════════ */}
        <div ref={scrollRef} className="flex flex-row overflow-x-auto snap-x snap-mandatory no-scrollbar md:overflow-visible flex-1 min-h-0 gap-3 sm:gap-5 pb-1 scroll-smooth">
          {TIERS.map(({ name, price, sub, perks, accentFrom, accentTo, borderIdle, borderHover, glowColor, badge, featured }) => (
            <button
              key={name}
              onClick={handleSupportClick}
              className={`
                text-left shrink-0 snap-start w-[85%] sm:w-[60%] md:w-auto md:flex-1 tier-card group relative flex flex-col rounded-2xl border
                bg-gradient-to-b ${accentFrom} ${accentTo}
                ${borderIdle} ${borderHover} ${glowColor}
                ${featured ? 'featured-glow' : ''}
                backdrop-blur-sm p-4 sm:p-5 md:p-6 no-underline overflow-hidden
              `}
            >
              {/* "Most Popular" badge */}
              {badge && (
                <div className="absolute top-0 left-0 right-0 flex justify-center">
                  <span className="bg-gradient-to-r from-green-400 to-emerald-500 text-slate-900 text-xs font-black px-4 py-1 rounded-b-xl uppercase tracking-widest shadow-lg">
                    {badge}
                  </span>
                </div>
              )}

              {/* Decorative glow orb behind price */}
              <div className={`absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-32 h-32 rounded-full blur-3xl pointer-events-none ${featured ? 'bg-green-400/20' : 'bg-green-400/8'}`} />

              {/* Top: tier name + subtitle */}
              <div className={`flex flex-col gap-1 ${badge ? 'mt-5' : ''}`}>
                <span className="text-sm font-black uppercase tracking-widest text-green-500/80">{name}</span>
                <span className="text-sm text-slate-500 dark:text-gray-400 font-medium leading-tight">{sub}</span>
              </div>

              {/* Center: BIG price — visual anchor */}
              <div className="flex-1 flex flex-col items-center justify-center py-1 md:py-4 relative">
                <span className={`font-black tracking-tighter text-transparent bg-clip-text bg-gradient-to-b ${featured ? 'from-green-300 to-emerald-500' : 'from-green-400 to-emerald-600'} leading-none`}
                  style={{ fontSize: 'clamp(2.5rem, 6vw, 5.5rem)' }}>
                  {price}
                </span>
                <span className="text-[9px] md:text-sm text-slate-400 dark:text-gray-500 mt-0.5 md:mt-1 font-medium">per coffee</span>
              </div>

              {/* Perks list */}
              <ul className="flex flex-col gap-1.5 md:gap-2.5 mb-3 md:mb-5">
                {perks.map(({ icon, text }) => (
                  <li key={text} className="flex items-center gap-2 md:gap-2.5">
                    <span className="w-5 h-5 md:w-6 md:h-6 rounded-md md:rounded-lg bg-white/10 dark:bg-white/5 border border-white/10 flex items-center justify-center shrink-0">
                      {icon}
                    </span>
                    <span className="text-[10px] md:text-sm text-slate-600 dark:text-gray-300 font-medium">{text}</span>
                  </li>
                ))}
              </ul>

              {/* CTA row */}
              <div className={`flex items-center justify-between rounded-xl px-3 py-2 md:px-4 md:py-2.5 border transition-all duration-200 ${featured ? 'bg-green-400/20 border-green-400/30 group-hover:bg-green-400/30' : 'bg-white/5 border-white/10 group-hover:bg-white/10'}`}>
                <span className={`text-[10px] md:text-sm font-black uppercase tracking-wider ${featured ? 'text-green-400' : 'text-slate-500 dark:text-gray-400 group-hover:text-green-400'} transition-colors`}>
                  Support
                </span>
                <span className={`transition-all duration-200 group-hover:translate-x-1 ${featured ? 'text-green-400' : 'text-slate-400 dark:text-gray-500 group-hover:text-green-400'}`}>
                  <IconArrowRight />
                </span>
              </div>
            </button>
          ))}
        </div>

        {/* ════════════════════════════════════════════
            ZONE 3 — BOTTOM STRIP
        ════════════════════════════════════════════ */}
        <div className="flex-none flex flex-col md:flex-row items-stretch md:items-center gap-3 md:gap-0 rounded-2xl border border-slate-200 dark:border-white/10 bg-white/60 dark:bg-white/5 backdrop-blur-sm p-3 sm:p-5 md:px-5 md:py-3 md:divide-x divide-slate-200 dark:divide-white/10">

          <div className="flex flex-row overflow-x-auto snap-x no-scrollbar md:overflow-visible md:flex md:flex-row gap-3 md:gap-0 flex-1 pb-1 md:pb-0">
            {/* "Where it goes" items */}
            {FUNDS.map(({ icon, title, desc }) => (
              <div key={title} className="flex items-center gap-2.5 md:gap-3 shrink-0 snap-start md:flex-1 md:px-4 md:first:pl-0 md:last:pr-0">
                <div className="w-6 h-6 md:w-8 md:h-8 rounded-lg md:rounded-xl bg-white/10 border border-white/10 flex items-center justify-center shrink-0">
                {icon}
              </div>
              <div className="min-w-0">
                <p className="text-[11px] md:text-sm font-bold text-slate-800 dark:text-white leading-none">{title}</p>
                <p className="text-[9px] md:text-xs text-slate-400 dark:text-gray-500 mt-0.5 whitespace-nowrap">{desc}</p>
              </div>
            </div>
            ))}
          </div>

          {/* Thank-you note */}
          <div className="flex flex-col md:flex-row items-center justify-center md:justify-start gap-4 md:gap-6 md:pl-6 shrink-0 pt-3 md:pt-0 border-t border-slate-200 dark:border-white/10 md:border-t-0 md:border-l">
            <div className="flex items-center gap-2 md:gap-2.5">
              <IconHeart className="w-3 h-3 md:w-4 md:h-4 text-rose-400 shrink-0" />
              <p className="text-[10px] md:text-xs text-slate-400 dark:text-gray-500 leading-snug max-w-[140px]">
                Thanks for playing — with or without a coffee.
              </p>
            </div>
            <a href="https://discord.gg/XJ3r6zZG3c" target="_blank" rel="noreferrer" className="flex items-center gap-2 group border border-slate-200 dark:border-white/10 rounded-full px-3 py-1.5 hover:bg-[#5865F2]/10 hover:border-[#5865F2]/30 transition-all">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#5865F2] transition-colors" fill="currentColor" viewBox="0 0 24 24"><path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"/></svg>
              <span className="text-[10px] font-bold text-slate-500 group-hover:text-[#5865F2] uppercase tracking-wider transition-colors">Join Discord</span>
            </a>
          </div>
        </div>

      </div>

      {/* ── Coming Soon Modal ── */}
      {showComingSoon && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          {/* Backdrop */}
          <div 
            className="absolute inset-0 bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-md animate-fade-in" 
            onClick={() => setShowComingSoon(false)} 
          />
          
          {/* Modal Content */}
          <div className="relative w-full max-w-sm rounded-3xl border border-slate-200 dark:border-white/10 bg-white/90 dark:bg-slate-900/90 shadow-2xl p-6 sm:p-8 animate-modal-pop backdrop-blur-xl">
            <button 
              onClick={() => setShowComingSoon(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-white transition-colors"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
                <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
            
            <div className="flex flex-col items-center text-center gap-5">
              <div className="relative w-20 h-20 rounded-3xl bg-gradient-to-br from-green-500/20 to-emerald-600/10 border border-green-500/30 flex items-center justify-center shadow-[0_0_30px_rgba(52,211,153,0.2)] text-green-500 shrink-0">
                <div className="absolute -top-4 flex gap-1 pointer-events-none">
                  <span className="steam-1 block w-0.5 h-3 rounded-full bg-gradient-to-t from-green-400/70 to-transparent" />
                  <span className="steam-2 block w-0.5 h-4 rounded-full bg-gradient-to-t from-green-400/70 to-transparent" />
                  <span className="steam-3 block w-0.5 h-3 rounded-full bg-gradient-to-t from-green-400/70 to-transparent" />
                </div>
                <IconCoffee className="w-10 h-10" />
              </div>
              
              <div className="space-y-1.5">
                <h3 className="text-xl font-black tracking-tight text-slate-900 dark:text-white">
                  Brewing Soon...
                </h3>
                <p className="text-sm font-medium text-slate-500 dark:text-gray-400 leading-relaxed px-2">
                  We're currently setting up our payment integration. Hold onto that coffee for just a little bit longer!
                </p>
              </div>
              
              <button 
                onClick={() => setShowComingSoon(false)}
                className="mt-2 w-full py-3 rounded-xl bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-400 hover:to-emerald-500 text-white font-black tracking-widest uppercase text-sm shadow-[0_0_20px_rgba(52,211,153,0.3)] hover:shadow-[0_0_30px_rgba(52,211,153,0.4)] transition-all duration-200"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </PageLayout>
  );
}
