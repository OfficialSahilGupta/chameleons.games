import { useEffect, useState } from 'react';
import { MODERN_GIRGIT_ENABLED } from '../config/features';


interface ModernGirgitPreviewProps {
  isOpen: boolean;
  onClose: () => void;
  onCreateRoom?: () => void;
}


const TEASERS = [
  {
    emoji: '⚡',
    title: 'Dynamic Roles',
    desc: 'Roles evolve mid-game. Allies flip. Nothing stays the same round to round.',
    color: 'from-yellow-500/20 to-orange-500/10',
    border: 'border-yellow-500/20',
    glow: 'rgba(234,179,8,0.15)',
    textColor: 'text-yellow-300',
  },
  {
    emoji: '🗺️',
    title: 'New Map System',
    desc: 'Hidden zones shift between rounds. Control the territory or get exposed.',
    color: 'from-cyan-500/20 to-blue-500/10',
    border: 'border-cyan-500/20',
    glow: 'rgba(6,182,212,0.15)',
    textColor: 'text-cyan-300',
  },
  {
    emoji: '👁️',
    title: 'Spectator Missions',
    desc: 'Spectators get secret objectives. They can influence the game invisibly.',
    color: 'from-rose-500/20 to-pink-500/10',
    border: 'border-rose-500/20',
    glow: 'rgba(244,63,94,0.15)',
    textColor: 'text-rose-300',
  },
  {
    emoji: '🎁',
    title: 'Power Tokens',
    desc: 'Earn rare tokens through gameplay. Spend them to flip the round entirely.',
    color: 'from-emerald-500/20 to-teal-500/10',
    border: 'border-girgit-border',
    glow: 'rgba(16,185,129,0.15)',
    textColor: 'text-girgit-text',
  },
  {
    emoji: '🔮',
    title: 'Omen Cards',
    desc: 'Draw a card that secretly changes your win condition mid-accusation.',
    color: 'from-emerald-500/20 to-cyan-500/10',
    border: 'border-girgit-border',
    glow: 'rgba(168,85,247,0.15)',
    textColor: 'text-girgit-text',
  },
  {
    emoji: '🌀',
    title: 'Chaos Mode',
    desc: 'An optional mode where the word category shifts every 90 seconds.',
    color: 'from-teal-500/20 to-pink-500/10',
    border: 'border-teal-500/20',
    glow: 'rgba(217,70,239,0.15)',
    textColor: 'text-teal-300',
  },
];

export default function ModernGirgitPreview({ isOpen, onClose, onCreateRoom }: ModernGirgitPreviewProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!isOpen) { setVisible(false); return; }
    const t = setTimeout(() => setVisible(true), 20);
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => {
      clearTimeout(t);
      document.removeEventListener('keydown', handleKey);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      data-theme="girgit"
      className="fixed inset-0 z-[130] flex flex-col overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Modern Girgit Preview"
    >
      {/* ── CINEMATIC BACKGROUND ── */}
            {/* ── BACKGROUND ── */}
      <div className="absolute inset-0 bg-girgit-bg" />
      
      {/* Symmetrical Emerald glows in all 4 corners so the green is everywhere */}
      <div className="absolute -top-1/4 -left-1/4 w-[60%] h-[60%] rounded-full bg-girgit-surface-2 opacity-15 blur-[120px] pointer-events-none animate-[pulse_8s_ease-in-out_infinite]" />
      <div className="absolute -top-1/4 -right-1/4 w-[60%] h-[60%] rounded-full bg-girgit-surface-2 opacity-15 blur-[120px] pointer-events-none animate-[pulse_10s_ease-in-out_2s_infinite]" />
      <div className="absolute -bottom-1/4 -left-1/4 w-[60%] h-[60%] rounded-full bg-girgit-surface-2 opacity-15 blur-[120px] pointer-events-none animate-[pulse_9s_ease-in-out_1s_infinite]" />
      <div className="absolute -bottom-1/4 -right-1/4 w-[60%] h-[60%] rounded-full bg-girgit-surface-2 opacity-15 blur-[120px] pointer-events-none animate-[pulse_11s_ease-in-out_3s_infinite]" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[80%] h-[80%] rounded-full bg-girgit-surface-2 opacity-5 blur-[150px] pointer-events-none" />

      {/* Pixel grid */}
      <div
        className="absolute inset-0 opacity-[0.02] pointer-events-none"
        style={{
          backgroundImage:
            'linear-gradient(var(--girgit-muted, #594D99) 1px, transparent 1px), linear-gradient(90deg, var(--girgit-muted, #594D99) 1px, transparent 1px)',
          backgroundSize: '40px 40px',
        }}
      />

      {/* Scanlines */}
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.2]"
        style={{
          backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 3px, var(--girgit-muted, #594D99) 3px, var(--girgit-muted, #594D99) 4px)',
        }}
      />

      {/* Content wrapper */}
      <div
        className="relative z-10 flex flex-col h-full transition-all duration-500"
        style={{
          opacity: visible ? 1 : 0,
          transform: visible ? 'translateY(0)' : 'translateY(24px)',
        }}
      >
        {/* ── HEADER ── */}
        <header className="shrink-0 px-6 sm:px-12 pt-8 pb-6 flex items-start justify-between border-b border-white/5">
          <div className="flex items-center gap-5">
            {/* Logo glyph */}
            <div
              className="w-14 h-14 rounded-2xl flex items-center justify-center shrink-0"
              style={{
                background: 'linear-gradient(135deg, var(--girgit-muted, #594D99), var(--girgit-surface-2, #282366))',
                boxShadow: '0 0 30px var(--girgit-accent-glow, rgba(188,166,255,0.35)), inset 0 1px 0 rgba(255,255,255,0.1)',
              }}
            >
              <svg viewBox="0 0 100 100" className="w-8 h-8 text-white" fill="none" stroke="currentColor" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="50,8 92,32 92,68 50,92 8,68 8,32" fill="rgba(255,255,255,0.12)" stroke="currentColor" strokeWidth="7" />
                <circle cx="50" cy="50" r="10" fill="currentColor" stroke="none" />
                <line x1="50" y1="8" x2="50" y2="40" />
                <line x1="50" y1="60" x2="50" y2="92" />
                <line x1="92" y1="32" x2="64" y2="48" />
                <line x1="36" y1="52" x2="8" y2="68" />
                <line x1="92" y1="68" x2="64" y2="52" />
                <line x1="36" y1="48" x2="8" y2="32" />
              </svg>
            </div>

            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-[9px] text-girgit-accent font-black tracking-[0.4em] uppercase">Modern Edition · 2025</span>
                <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-girgit-surface-2 opacity-15 border border-girgit-border">
                  <span className="flex h-1.5 w-1.5 relative">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-60" />
                    <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-400" />
                  </span>
                  <span className="text-[9px] text-girgit-text font-bold tracking-widest uppercase">In Dev</span>
                </div>
              </div>
              <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-white leading-none">
                Modern{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-girgit-muted to-girgit-accent">
                  Girgit
                </span>
              </h1>
            </div>
          </div>

          <button
            onClick={onClose}
            aria-label="Close"
            className="group w-11 h-11 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/25 flex items-center justify-center text-white/40 hover:text-white transition-all duration-200 mt-1 shrink-0"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </header>

        {/* ── BODY ── */}
        <div className="flex-1 min-h-0 overflow-y-auto px-6 sm:px-12 py-8">
          <div className="max-w-5xl mx-auto flex flex-col gap-10">

            {/* ── HERO TAGLINE ── */}
            <div className="text-center">
              <p className="text-base sm:text-lg text-white/50 leading-relaxed max-w-2xl mx-auto">
                A <span className="text-girgit-text font-bold">complete reimagining</span> of Classic Chameleons — more deception,
                more strategy, more chaos. A whole new beast is being born.
              </p>
            </div>

            {/* ── FEATURE GRID ── */}
            <div>
              <div className="flex items-center gap-4 mb-6">
                <div className="h-px flex-1 bg-gradient-to-r from-transparent to-emerald-500/30" />
                <h2 className="text-[11px] text-girgit-accent font-black tracking-[0.4em] uppercase">What's Coming</h2>
                <div className="h-px flex-1 bg-gradient-to-l from-transparent to-emerald-500/30" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {TEASERS.map((t, i) => (
                  <div
                    key={t.title}
                    className={`group relative rounded-2xl p-5 border bg-gradient-to-br ${t.color} ${t.border} overflow-hidden transition-all duration-300 hover:scale-[1.02]`}
                    style={{
                      boxShadow: `0 4px 24px ${t.glow}`,
                      transitionDelay: `${i * 40}ms`,
                    }}
                  >
                    {/* corner accent */}
                    <div className="absolute top-0 right-0 w-16 h-16 rounded-bl-full bg-white/[0.02] pointer-events-none" />

                    <div className="text-3xl mb-3">{t.emoji}</div>
                    <h3 className={`text-base font-black text-white mb-1.5 tracking-wide`}>{t.title}</h3>
                    <p className="text-xs text-white/45 leading-relaxed">{t.desc}</p>

                    {/* bottom line */}
                    <div className={`absolute bottom-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent ${t.textColor.replace('text-', 'via-').replace('-300', '-500/60')} to-transparent opacity-0 group-hover:opacity-100 transition-opacity`} />
                  </div>
                ))}
              </div>
            </div>

            {/* ── PROGRESS SECTION ── */}
            <div className="rounded-2xl border border-girgit-border bg-white/[0.02] p-6">
              <div className="flex items-start justify-between mb-4 flex-wrap gap-2">
                <div>
                  <h3 className="text-sm font-black text-white tracking-wide mb-0.5">Development Progress</h3>
                  <p className="text-xs text-white/30">Core mechanics & game loop · Engine v2</p>
                </div>
                <span
                  className="text-xs font-black px-3 py-1.5 rounded-full"
                  style={{
                    background: 'linear-gradient(135deg, rgba(168,85,247,0.3), rgba(109,40,217,0.3))',
                    border: '1px solid rgba(168,85,247,0.3)',
                    color: '#d8b4fe',
                  }}
                >
                  ~42% Complete
                </span>
              </div>

              {/* Multi-segment progress bar */}
              <div className="space-y-3">
                {[
                  { label: 'Game Engine', pct: 70, color: "var(--girgit-accent, #BCA6FF)" },
                  { label: 'Role System', pct: 45, color: "var(--girgit-accent, #BCA6FF)" },
                  { label: 'Map System', pct: 30, color: '#38bdf8' },
                  { label: 'UI / UX Design', pct: 55, color: '#f472b6' },
                ].map(({ label, pct, color }) => (
                  <div key={label} className="flex items-center gap-3">
                    <span className="text-[10px] text-white/35 font-bold tracking-wider uppercase w-28 shrink-0">{label}</span>
                    <div className="flex-1 h-1.5 bg-white/5 rounded-full overflow-hidden border border-white/5">
                      <div
                        className="h-full rounded-full relative overflow-hidden"
                        style={{
                          width: `${pct}%`,
                          background: `linear-gradient(90deg, ${color}99, ${color})`,
                          boxShadow: `0 0 8px ${color}60`,
                        }}
                      >
                        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-[shimmer_2s_infinite]" />
                      </div>
                    </div>
                    <span className="text-[10px] text-white/20 font-mono w-8 text-right shrink-0">{pct}%</span>
                  </div>
                ))}
              </div>
            </div>

            {/* ── NOTIFY BAND (placeholder) ── */}
            <div
              className="rounded-2xl p-5 flex items-center gap-4 border border-girgit-border"
              style={{
                background: 'linear-gradient(135deg, rgba(168,85,247,0.08), rgba(109,40,217,0.05))',
                boxShadow: '0 0 40px rgba(168,85,247,0.08)',
              }}
            >
              <div className="w-10 h-10 rounded-xl bg-girgit-surface-2 opacity-20 flex items-center justify-center shrink-0 text-xl">🔔</div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-white/70 leading-snug">Want to be notified when Modern Girgit launches?</p>
                <p className="text-xs text-white/30 mt-0.5">Early access & beta testing invites will go out first.</p>
              </div>
              <div
                className="px-4 py-2.5 rounded-xl text-xs font-black tracking-widest uppercase shrink-0 text-white/40 border border-white/10 cursor-not-allowed"
              >
                Notify Me
              </div>
            </div>

          </div>
        </div>

        {/* ── FOOTER ── */}
        <footer className="shrink-0 border-t border-white/5 px-6 sm:px-12 py-5 flex items-center justify-between gap-4 flex-wrap">
          <button
            onClick={onClose}
            className="flex items-center gap-2.5 px-5 py-3 rounded-xl border border-white/10 hover:border-white/20 hover:bg-white/5 text-white/50 hover:text-white text-sm font-bold tracking-wider transition-all duration-200"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
            Back to Game Selection
          </button>

          <div className="flex items-center gap-3">
            {MODERN_GIRGIT_ENABLED ? (
              <button
                onClick={() => { onClose(); onCreateRoom?.(); }}
                className="flex items-center gap-2.5 px-5 py-3 rounded-xl font-black text-sm tracking-widest uppercase text-white transition-all duration-200 hover:scale-[1.03] active:scale-[0.98]"
                style={{
                  background: 'linear-gradient(135deg, var(--girgit-muted, #594D99), var(--girgit-accent, #BCA6FF))',
                  boxShadow: '0 0 24px var(--girgit-accent-glow, rgba(188,166,255,0.35))',
                }}
              >
                Create Room
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                </svg>
              </button>
            ) : (
              <div
                className="px-5 py-3 rounded-xl text-sm font-black tracking-widest uppercase text-girgit-text/50 border border-girgit-border cursor-not-allowed"
              >
                🔒 Not Available Yet
              </div>
            )}
          </div>
        </footer>
      </div>
    </div>
  );
}
