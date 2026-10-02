import ModernGirgitIllustration from '../modern-girgit/components/ModernGirgitIllustration';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';


interface GameVersionPickerProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectClassic: () => void;
  onSelectModernGirgit: () => void;
}

// ─────────────────────────────────────────────────────────────────────────────
// CLASSIC CHAMELEON — large, detailed SVG illustration
// ─────────────────────────────────────────────────────────────────────────────
function ClassicChameleonArt() {
  return (
    <svg viewBox="0 0 340 260" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
      <defs>
        <radialGradient id="cc-body" cx="45%" cy="40%" r="60%">
          <stop offset="0%" stopColor="#4ade80" />
          <stop offset="60%" stopColor="#16a34a" />
          <stop offset="100%" stopColor="#14532d" />
        </radialGradient>
        <radialGradient id="cc-belly" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#86efac" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#15803d" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="cc-head" cx="40%" cy="35%" r="60%">
          <stop offset="0%" stopColor="#4ade80" />
          <stop offset="100%" stopColor="#15803d" />
        </radialGradient>
        <filter id="cc-glow">
          <feGaussianBlur stdDeviation="3" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
        <filter id="cc-shadow">
          <feDropShadow dx="0" dy="6" stdDeviation="8" floodColor="#052e16" floodOpacity="0.6" />
        </filter>
      </defs>

      {/* Ground shadow */}
      <ellipse cx="170" cy="248" rx="110" ry="12" fill="#052e16" opacity="0.35" />

      {/* === TAIL === */}
      <path
        d="M 72 170 C 48 172 32 188 22 206 C 14 220 16 236 28 232 C 40 228 44 214 56 204 C 68 194 74 182 72 170 Z"
        fill="url(#cc-body)"
        filter="url(#cc-shadow)"
      />
      {/* tail highlight */}
      <path d="M 26 218 C 22 228 28 238 36 232" stroke="#86efac" strokeWidth="2" fill="none" opacity="0.5" strokeLinecap="round" />
      <path d="M 34 208 C 30 218 34 226 40 222" stroke="#86efac" strokeWidth="1.5" fill="none" opacity="0.3" strokeLinecap="round" />

      {/* === BODY === */}
      <ellipse cx="170" cy="170" rx="90" ry="56" fill="url(#cc-body)" filter="url(#cc-shadow)" />
      {/* belly sheen */}
      <ellipse cx="170" cy="178" rx="66" ry="38" fill="url(#cc-belly)" />
      {/* dorsal ridge */}
      <path d="M 100 120 C 120 108 150 102 180 104 C 210 106 230 112 248 118" stroke="#4ade80" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.6" />

      {/* === SPINE CRESTS === */}
      {[102, 118, 134, 150, 166, 182, 198, 214, 230].map((x, i) => (
        <ellipse key={i} cx={x} cy={114 - (i % 3) * 4} rx={5 - i * 0.2} ry={7 - i * 0.3} fill="#86efac" opacity={0.7 - i * 0.05} />
      ))}

      {/* Scale pattern */}
      {[
        [130, 150], [155, 145], [180, 148], [205, 152], [228, 158],
        [142, 168], [167, 163], [192, 166], [216, 170],
        [130, 185], [155, 180], [180, 183], [205, 187],
      ].map(([cx, cy], i) => (
        <ellipse key={i} cx={cx} cy={cy} rx="10" ry="7" fill="#14532d" opacity="0.35" />
      ))}

      {/* === LEGS (back pair) === */}
      <path d="M 120 212 C 112 228 106 244 100 254" stroke="url(#cc-body)" strokeWidth="12" strokeLinecap="round" />
      <path d="M 100 254 C 90 254 80 258 94 262" stroke="url(#cc-body)" strokeWidth="8" strokeLinecap="round" />
      <path d="M 160 218 C 156 234 152 248 148 256" stroke="url(#cc-body)" strokeWidth="12" strokeLinecap="round" />
      <path d="M 148 256 C 138 256 130 260 144 264" stroke="url(#cc-body)" strokeWidth="8" strokeLinecap="round" />
      {/* front legs */}
      <path d="M 120 148 C 106 132 96 116 94 100" stroke="url(#cc-body)" strokeWidth="10" strokeLinecap="round" />
      <path d="M 94 100 C 86 90 74 92 84 100" stroke="url(#cc-body)" strokeWidth="7" strokeLinecap="round" />
      <path d="M 170 138 C 162 120 158 104 162 88" stroke="url(#cc-body)" strokeWidth="10" strokeLinecap="round" />
      <path d="M 162 88 C 158 78 148 78 156 88" stroke="url(#cc-body)" strokeWidth="7" strokeLinecap="round" />

      {/* === HEAD === */}
      <ellipse cx="260" cy="148" rx="52" ry="40" fill="url(#cc-head)" filter="url(#cc-shadow)" />
      {/* head top ridge */}
      <path d="M 224 116 C 232 98 246 90 256 100 C 260 90 272 86 278 100 C 284 90 294 94 292 108" stroke="#86efac" strokeWidth="4" strokeLinecap="round" fill="none" opacity="0.9" />
      {/* Casque (top of head boney protrusion) */}
      <path d="M 232 118 C 240 104 258 98 272 108 C 278 100 288 102 286 114" fill="#15803d" opacity="0.6" />

      {/* === SNOUT === */}
      <ellipse cx="308" cy="154" rx="18" ry="14" fill="#15803d" />
      <ellipse cx="318" cy="152" rx="9" ry="7" fill="#16a34a" />
      <circle cx="322" cy="150" r="2" fill="#052e16" />
      {/* mouth line */}
      <path d="M 296 158 C 305 162 316 162 324 158" stroke="#052e16" strokeWidth="1.5" fill="none" strokeLinecap="round" opacity="0.5" />

      {/* === EYE (chameleon turret eye) === */}
      {/* Outer turret */}
      <circle cx="264" cy="136" r="22" fill="#052e16" />
      <circle cx="264" cy="136" r="19" fill="#14532d" />
      <circle cx="264" cy="136" r="15" fill="#166534" />
      <circle cx="264" cy="136" r="10" fill="#15803d" />
      <circle cx="264" cy="136" r="6" fill="#052e16" />
      <circle cx="264" cy="136" r="3" fill="#0a0a0a" />
      {/* Eye shine */}
      <ellipse cx="268" cy="130" rx="4" ry="5" fill="white" opacity="0.45" />
      <ellipse cx="270" cy="128" rx="1.5" ry="2" fill="white" opacity="0.7" />

      {/* === TONGUE (flicking out) === */}
      <path d="M 326 152 C 345 148 365 142 380 138" stroke="#f87171" strokeWidth="3.5" strokeLinecap="round" fill="none" />
      {/* tongue tip */}
      <ellipse cx="382" cy="136" rx="6" ry="4" fill="#ef4444" />
      <path d="M 378 136 C 381 132 386 134 382 138" stroke="#dc2626" strokeWidth="1.5" fill="none" />

      {/* === BRANCH (perch) === */}
      <rect x="60" y="225" width="220" height="16" rx="8" fill="#78350f" opacity="0.6" />
      <rect x="60" y="225" width="220" height="5" rx="3" fill="#a16207" opacity="0.4" />
    </svg>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// MODERN GIRGIT — geometric neon chameleon
// ─────────────────────────────────────────────────────────────────────────────
function GirgitArt() {
  return (
    <svg viewBox="0 0 340 260" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
      <defs>
        <linearGradient id="mg-body" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="var(--girgit-accent, #BCA6FF)" />
          <stop offset="50%" stopColor="var(--girgit-muted, #594D99)" />
          <stop offset="100%" stopColor="var(--girgit-surface-2, #282366)" />
        </linearGradient>
        <linearGradient id="mg-head" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="var(--girgit-accent, #BCA6FF)" />
          <stop offset="100%" stopColor="var(--girgit-muted, #594D99)" />
        </linearGradient>
        <linearGradient id="mg-accent" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="var(--girgit-accent, #BCA6FF)" />
          <stop offset="100%" stopColor="var(--girgit-accent, #BCA6FF)" />
        </linearGradient>
        <filter id="mg-neon">
          <feGaussianBlur stdDeviation="4" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
        <filter id="mg-glow-strong">
          <feGaussianBlur stdDeviation="8" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
        <filter id="mg-shadow">
          <feDropShadow dx="0" dy="6" stdDeviation="10" floodColor="var(--girgit-surface-2, #282366)" floodOpacity="0.7" />
        </filter>
      </defs>

      {/* ── Neon ground glow ── */}
      <ellipse cx="170" cy="248" rx="120" ry="14" fill="var(--girgit-muted, #594D99)" opacity="0.2" />
      <ellipse cx="170" cy="248" rx="80" ry="8" fill="var(--girgit-accent, #BCA6FF)" opacity="0.15" />

      {/* ── Background hex grid (decorative) ── */}
      {[60,100,140,180,220,260,300].map((x, xi) =>
        [120,160,200,240].map((y, yi) => (
          <polygon
            key={`${xi}-${yi}`}
            points={`${x},${y-8} ${x+7},${y-4} ${x+7},${y+4} ${x},${y+8} ${x-7},${y+4} ${x-7},${y-4}`}
            fill="none"
            stroke="var(--girgit-accent, #BCA6FF)"
            strokeWidth="0.4"
            opacity="0.12"
          />
        ))
      )}

      {/* ── TAIL (geometric zigzag) ── */}
      <polyline
        points="76,188 58,180 44,196 28,190 16,206 24,216 38,204 50,212 66,196 76,188"
        fill="none"
        stroke="url(#mg-body)"
        strokeWidth="13"
        strokeLinecap="round"
        strokeLinejoin="round"
        filter="url(#mg-shadow)"
      />
      {/* Tail neon edge */}
      <polyline
        points="76,188 58,180 44,196 28,190 16,206 24,216 38,204 50,212 66,196 76,188"
        fill="none"
        stroke="var(--girgit-accent, #BCA6FF)"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.6"
      />

      {/* ── BODY (large polygon) ── */}
      <polygon
        points="80,210 68,148 108,110 186,108 226,140 218,210 178,228 118,222"
        fill="url(#mg-body)"
        filter="url(#mg-shadow)"
      />
      {/* Body sheen */}
      <polygon points="100,128 160,118 196,136 188,154 120,148" fill="var(--girgit-accent-soft, rgba(188,166,255,0.15))" opacity="0.12" />
      {/* Body neon border */}
      <polygon
        points="80,210 68,148 108,110 186,108 226,140 218,210 178,228 118,222"
        fill="none"
        stroke="var(--girgit-accent, #BCA6FF)"
        strokeWidth="1.5"
        opacity="0.5"
      />

      {/* ── HEX SCALE PATTERN ── */}
      {[
        [120, 148], [148, 140], [176, 142], [204, 148],
        [134, 168], [162, 160], [190, 162],
        [120, 188], [148, 180], [176, 182], [200, 186],
        [134, 206], [162, 200],
      ].map(([cx, cy], i) => (
        <polygon
          key={i}
          points={`${cx},${cy - 9} ${cx + 8},${cy - 4} ${cx + 8},${cy + 4} ${cx},${cy + 9} ${cx - 8},${cy + 4} ${cx - 8},${cy - 4}`}
          fill="var(--girgit-accent, #BCA6FF)"
          opacity="0.18"
          stroke="var(--girgit-accent, #BCA6FF)"
          strokeWidth="0.5"
        />
      ))}

      {/* ── SPINE CRESTS (sharp triangles) ── */}
      {[108, 128, 148, 168, 188, 208].map((x, i) => (
        <polygon
          key={i}
          points={`${x},${106 - 14 + i * 1.5} ${x + 6},${110} ${x - 6},${110}`}
          fill="var(--girgit-accent, #BCA6FF)"
          opacity={0.8 - i * 0.1}
        />
      ))}
      {/* Crest neon glow line */}
      <path d="M 108 110 C 128 96 168 94 208 110" stroke="var(--girgit-accent, #BCA6FF)" strokeWidth="1" fill="none" opacity="0.4" strokeLinecap="round" />

      {/* ── LEGS (angular, robot-like) ── */}
      {/* back legs */}
      <polyline points="108,216 96,232 86,248 78,256" stroke="url(#mg-body)" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
      <polyline points="78,256 66,256 72,262 82,258" stroke="url(#mg-body)" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <polyline points="168,224 164,240 162,254 158,260" stroke="url(#mg-body)" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
      <polyline points="158,260 148,260 154,266 162,262" stroke="url(#mg-body)" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      {/* front legs */}
      <polyline points="104,148 88,128 78,108 80,90" stroke="url(#mg-body)" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
      <polyline points="80,90 70,82 74,92 84,94" stroke="url(#mg-body)" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <polyline points="174,138 168,116 168,96 172,80" stroke="var(--girgit-accent, #BCA6FF)" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
      <polyline points="172,80 164,72 170,82 178,82" stroke="var(--girgit-accent, #BCA6FF)" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      {/* neon edge on legs */}
      <polyline points="108,216 96,232 86,248 78,256" stroke="var(--girgit-accent, #BCA6FF)" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" opacity="0.4" />
      <polyline points="168,224 164,240 162,254 158,260" stroke="var(--girgit-accent, #BCA6FF)" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" opacity="0.4" />

      {/* ── HEAD (hexagonal) ── */}
      <polygon
        points="226,136 260,122 288,132 298,158 280,176 248,178 222,164"
        fill="url(#mg-head)"
        filter="url(#mg-shadow)"
      />
      {/* Head sheen */}
      <polygon points="232,136 264,126 280,138 270,146 238,144" fill="var(--girgit-accent-soft, rgba(188,166,255,0.15))" opacity="0.18" />
      {/* Head neon border */}
      <polygon
        points="226,136 260,122 288,132 298,158 280,176 248,178 222,164"
        fill="none"
        stroke="var(--girgit-accent, #BCA6FF)"
        strokeWidth="1.5"
        opacity="0.6"
      />

      {/* Head crest spikes */}
      <polygon points="250,120 244,102 256,121" fill="var(--girgit-accent, #BCA6FF)" opacity="0.9" />
      <polygon points="266,116 262,96 272,118" fill="var(--girgit-accent, #BCA6FF)" opacity="0.75" />
      <polygon points="280,122 278,104 286,124" fill="var(--girgit-accent, #BCA6FF)" opacity="0.6" />

      {/* ── SNOUT ── */}
      <polygon points="296,152 320,148 318,168 294,166" fill="var(--girgit-muted, #594D99)" />
      <polygon points="296,152 320,148 318,168 294,166" fill="none" stroke="var(--girgit-accent, #BCA6FF)" strokeWidth="1" opacity="0.5" />
      {/* nostril */}
      <circle cx="316" cy="158" r="2.5" fill="var(--girgit-surface, #1B1B59)" />

      {/* ── EYE (hexagonal neon) ── */}
      <polygon points="248,136 260,130 272,136 272,148 260,154 248,148" fill="var(--girgit-bg, #0F1340)" />
      <polygon points="250,138 260,133 270,138 270,146 260,151 250,146" fill="var(--girgit-muted, #594D99)" />
      <circle cx="260" cy="144" r="7" fill="var(--girgit-surface-2, #282366)" />
      <circle cx="260" cy="144" r="4" fill="#0c0a09" />
      {/* Glowing iris ring */}
      <circle cx="260" cy="144" r="6" fill="none" stroke="var(--girgit-accent, #BCA6FF)" strokeWidth="1.5" opacity="0.8" />
      <circle cx="260" cy="144" r="8" fill="none" stroke="var(--girgit-muted, #594D99)" strokeWidth="0.8" opacity="0.4" />
      {/* Eye shine */}
      <ellipse cx="262" cy="140" rx="2.5" ry="3" fill="white" opacity="0.75" />

      {/* ── TONGUE (neon beam) ── */}
      <path d="M 318 156 C 335 150 352 144 368 140" stroke="url(#mg-accent)" strokeWidth="4" strokeLinecap="round" fill="none" />
      <ellipse cx="372" cy="138" rx="7" ry="5" fill="var(--girgit-accent, #BCA6FF)" filter="url(#mg-neon)" />
      <path d="M 368 136 C 372 132 378 135 372 140" stroke="var(--girgit-accent, #BCA6FF)" strokeWidth="1.5" fill="none" />

      {/* ── FLOATING DATA PARTICLES ── */}
      {[
        [48, 96, "var(--girgit-accent, #BCA6FF)", 0.8], [312, 94, "var(--girgit-accent, #BCA6FF)", 0.7], [32, 168, "var(--girgit-accent, #BCA6FF)", 0.6],
        [326, 200, "var(--girgit-accent, #BCA6FF)", 0.5], [58, 236, "var(--girgit-accent, #BCA6FF)", 0.55], [290, 228, "var(--girgit-accent, #BCA6FF)", 0.6],
        [170, 86, "var(--girgit-accent, #BCA6FF)", 0.5],
      ].map(([x, y, color, op], i) => (
        <rect key={i} x={Number(x) - 3} y={Number(y) - 3} width="6" height="6" rx="1.5"
          fill={String(color)} opacity={Number(op)}
          transform={`rotate(${i * 18}, ${x}, ${y})`}
        />
      ))}
    </svg>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// MAIN COMPONENT
// ─────────────────────────────────────────────────────────────────────────────
export default function GameVersionPicker({
  isOpen,
  onClose,
  onSelectClassic,
  onSelectModernGirgit,
}: GameVersionPickerProps) {
  const [hovered, setHovered] = useState<'classic' | 'girgit' | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
      document.removeEventListener('keydown', handleKey);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex flex-col bg-[#05060f] overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Select Game Version"
    >
      {/* ── CINEMATIC FULL-SCREEN BACKGROUND ── */}

      {/* Animated noise texture */}
      <div
        className="absolute inset-0 opacity-[0.03] pointer-events-none"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`,
          backgroundSize: '200px 200px',
        }}
      />

      {/* Split ambient glows */}
      <div
        className="absolute inset-0 pointer-events-none transition-all duration-700"
        style={{
          background: hovered === 'classic'
            ? 'radial-gradient(ellipse 60% 80% at 25% 50%, rgba(16,185,129,0.18) 0%, transparent 70%)'
            : hovered === 'girgit'
            ? 'radial-gradient(ellipse 60% 80% at 75% 50%, rgba(168,85,247,0.18) 0%, transparent 70%)'
            : 'radial-gradient(ellipse 40% 60% at 25% 50%, rgba(16,185,129,0.08) 0%, transparent 60%), radial-gradient(ellipse 40% 60% at 75% 50%, rgba(168,85,247,0.08) 0%, transparent 60%)',
        }}
      />

      {/* Center divider glow */}
      <div className="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-px bg-gradient-to-b from-transparent via-white/10 to-transparent hidden md:block" />

      {/* ── TOP BAR ── */}
      <header className="relative z-20 flex items-center justify-between px-6 sm:px-10 py-6 shrink-0">
        <div>
          <p className="text-[10px] text-white/30 font-bold tracking-[0.4em] uppercase mb-0.5">Create Room</p>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white">
            Select Game{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-white to-white/50">
              Version
            </span>
          </h1>
        </div>

        <button
          onClick={onClose}
          aria-label="Close"
          className="group w-11 h-11 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/25 flex items-center justify-center text-white/40 hover:text-white transition-all duration-200"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </header>

      {/* ── TWO PANELS ── */}
      <div className="relative z-10 flex flex-col md:flex-row flex-1 min-h-0 gap-0">

        {/* ════════════════════════════════════════════
            PANEL A — CLASSIC CHAMELEONS
        ════════════════════════════════════════════ */}
        <button
          onMouseEnter={() => setHovered('classic')}
          onMouseLeave={() => setHovered(null)}
          onClick={onSelectClassic}
          className="group relative flex-1 flex flex-col items-center justify-between overflow-hidden text-left transition-all duration-500 focus:outline-none md:min-h-0 min-h-[50vh]"
          style={{
            flex: hovered === 'classic' ? '1.12' : hovered === 'girgit' ? '0.88' : '1',
            transition: 'flex 0.5s cubic-bezier(0.4,0,0.2,1)',
          }}
        >
          {/* Panel bg */}
          <div className="absolute inset-0 bg-gradient-to-br from-emerald-950 via-[#05060f] to-[#05060f] transition-all duration-500 group-hover:from-emerald-900" />

          {/* Right border (center divider for desktop) */}
          <div className="absolute top-0 right-0 bottom-0 w-px bg-gradient-to-b from-transparent via-emerald-500/20 to-transparent md:block hidden" />

          {/* Bottom border (mobile) */}
          <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-emerald-500/20 to-transparent md:hidden block" />

          {/* Bokeh circles */}
          <div className="absolute top-[10%] left-[8%] w-48 h-48 rounded-full bg-emerald-500/8 blur-3xl pointer-events-none group-hover:bg-emerald-500/14 transition-all duration-700" />
          <div className="absolute bottom-[12%] left-[20%] w-32 h-32 rounded-full bg-teal-400/6 blur-2xl pointer-events-none group-hover:bg-teal-400/12 transition-all duration-700" />
          <div className="absolute top-[40%] right-[5%] w-24 h-24 rounded-full bg-green-400/5 blur-xl pointer-events-none" />

          {/* Organic pattern bg */}
          <div
            className="absolute inset-0 opacity-[0.025] pointer-events-none"
            style={{
              backgroundImage: 'radial-gradient(circle at 1px 1px, rgba(74,222,128,0.8) 1px, transparent 0)',
              backgroundSize: '28px 28px',
            }}
          />

          {/* ── ILLUSTRATION ── */}
          <div className="relative z-10 flex-1 min-h-0 flex items-center justify-center px-8 py-2 w-full max-w-md mx-auto aspect-[5/4] mt-2 md:mt-6">
            <div
              className="w-full transition-all duration-700 group-hover:scale-[1.06] group-hover:-translate-y-2"
              style={{
                filter: 'drop-shadow(0 16px 48px rgba(16,185,129,0.4))',
              }}
            >
              <ClassicChameleonArt />
            </div>
          </div>

          {/* ── TEXT CONTENT ── */}
          <div className="relative z-10 px-8 pb-8 w-full">
            {/* Title area */}
            <div className="mb-5">
              <p className="text-[10px] text-emerald-500/80 font-black tracking-[0.4em] uppercase mb-2">Classic Edition · 2024</p>
              <h2 className="text-3xl sm:text-4xl font-black text-white leading-none mb-3 tracking-tight">
                Classic
                <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-300">
                  Chameleons
                </span>
              </h2>
              <p className="text-[13.5px] text-white/60 leading-relaxed max-w-xs font-medium">
                The original word-bluffing party game. One player is the secret chameleon — can they hide, or will the herd sniff them out?
              </p>
            </div>

            {/* Feature rows */}
            <div className="grid grid-cols-2 gap-x-4 gap-y-3 mb-6">
              {[
                { 
                  icon: <svg className="w-4 h-4 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>, 
                  label: '3 – 15 Players' 
                },
                { 
                  icon: <svg className="w-4 h-4 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><rect x="4" y="4" width="16" height="16" rx="2" /><path strokeLinecap="round" strokeLinejoin="round" d="M9 8h6M9 12h6" /></svg>, 
                  label: 'Word Clues' 
                },
                { 
                  icon: <svg className="w-4 h-4 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" /></svg>, 
                  label: 'Group Voting' 
                },
                { 
                  icon: <svg className="w-4 h-4 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" /></svg>, 
                  label: 'Bluffing' 
                },
              ].map(({ icon, label }) => (
                <div key={label} className="flex items-center gap-2.5">
                  <div className="flex items-center justify-center w-7 h-7 rounded-full bg-emerald-500/10 border border-emerald-500/20 shrink-0">
                    {icon}
                  </div>
                  <span className="text-[12px] font-semibold tracking-wide text-white/75 leading-tight">{label}</span>
                </div>
              ))}
            </div>

            {/* CTA */}
            <div className="flex items-center gap-4">
              <div className="flex-1 h-px bg-gradient-to-r from-emerald-500/40 to-transparent" />
              <div
                className="flex items-center gap-3 px-6 py-3.5 rounded-2xl font-black text-sm tracking-widest uppercase text-black transition-all duration-300"
                style={{
                  background: 'linear-gradient(135deg, #4ade80, #16a34a)',
                  boxShadow: '0 0 30px rgba(74,222,128,0.5), inset 0 1px 0 rgba(255,255,255,0.2)',
                }}
              >
                Play Now
                <svg className="w-4 h-4 group-hover:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                </svg>
              </div>
            </div>
          </div>

          {/* Hover sweep overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-emerald-500/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
        </button>

        {/* ════════════════════════════════════════════
            PANEL B — MODERN GIRGIT
        ════════════════════════════════════════════ */}
        <button
          data-theme="girgit"
          onMouseEnter={() => setHovered('girgit')}
          onMouseLeave={() => setHovered(null)}
          onClick={onSelectModernGirgit}
          className="group relative flex-1 flex flex-col items-center justify-between overflow-hidden text-left transition-all duration-500 focus:outline-none md:min-h-0 min-h-[50vh]"
          style={{
            flex: hovered === 'girgit' ? '1.12' : hovered === 'classic' ? '0.88' : '1',
            transition: 'flex 0.5s cubic-bezier(0.4,0,0.2,1)',
          }}
        >
          {/* Panel bg */}
          <div className="absolute inset-0 bg-[var(--girgit-bg,#0F1340)] transition-all duration-500" />
          <div className="absolute inset-0 transition-all duration-500 pointer-events-none" style={{ background: 'radial-gradient(circle at center, var(--girgit-surface-2,#282366) 0%, transparent 70%), radial-gradient(circle at top right, var(--girgit-muted,#594D99) 0%, transparent 60%)' }} />

          {/* Bokeh circles */}
          <div className="absolute top-[8%] right-[10%] w-56 h-56 rounded-full bg-girgit-surface-2 opacity-8 blur-3xl pointer-events-none group-hover:bg-girgit-surface-2 opacity-16 transition-all duration-700" />
          <div className="absolute bottom-[15%] right-[22%] w-36 h-36 rounded-full bg-girgit-accent-glow opacity-6 blur-2xl pointer-events-none group-hover:bg-girgit-accent-glow opacity-12 transition-all duration-700" />
          <div className="absolute top-[45%] left-[5%] w-24 h-24 rounded-full bg-girgit-accent-glow blur-xl pointer-events-none" />

          {/* Pixel grid bg */}
          <div
            className="absolute inset-0 opacity-[0.03] pointer-events-none"
            style={{
              backgroundImage:
                'linear-gradient(var(--girgit-muted,#594D99) 1px, transparent 1px), linear-gradient(90deg, var(--girgit-muted,#594D99) 1px, transparent 1px)',
              backgroundSize: '28px 28px',
            }}
          />

          {/* ── ILLUSTRATION ── */}
          <div className="relative z-10 flex-1 min-h-0 flex items-center justify-center px-8 py-2 w-full max-w-md mx-auto aspect-[5/4] mt-2 md:mt-6">
            {/* Scan line effect */}
            <div
              className="absolute inset-0 pointer-events-none opacity-5"
              style={{
                backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 2px, var(--girgit-border,rgba(89,77,153,0.55)) 2px, var(--girgit-border,rgba(89,77,153,0.55)) 3px)',
              }}
            />
            <div
              className="w-full transition-all duration-700 group-hover:scale-[1.06] group-hover:-translate-y-2"
              style={{
                filter: 'drop-shadow(0 16px 48px var(--girgit-accent-glow,rgba(188,166,255,0.35)))',
              }}
            >
              <GirgitArt />
            </div>
          </div>

          {/* ── TEXT CONTENT ── */}
          <div className="relative z-10 px-8 pb-8 w-full">
            <div className="mb-5">
              <p className="text-[10px] text-[var(--girgit-text-muted,rgba(188,166,255,0.65))] font-black tracking-[0.4em] uppercase mb-2">Modern Edition · 2025</p>
              <h2 className="text-3xl sm:text-4xl font-black text-white leading-none mb-3 tracking-tight">
                Modern
                <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-girgit-muted to-girgit-accent">
                  Girgit
                </span>
              </h2>
              <p className="text-[13.5px] text-white/60 leading-relaxed max-w-xs font-medium">
                The definitive evolution of deception. Experience chaotic new map systems, hyper-dynamic evolving roles, and spectator missions in a high-stakes cyberpunk atmosphere.
              </p>
            </div>

            {/* Feature rows */}
            <div className="grid grid-cols-2 gap-x-4 gap-y-3 mb-6">
              {[
                { 
                  icon: <svg className="w-4 h-4 text-girgit-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>, 
                  label: 'Up to 30 Players' 
                },
                { 
                  icon: <svg className="w-4 h-4 text-girgit-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>, 
                  label: 'Evolving Roles' 
                },
                { 
                  icon: <svg className="w-4 h-4 text-girgit-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>, 
                  label: 'Faction Comms' 
                },
                { 
                  icon: <svg className="w-4 h-4 text-girgit-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" /></svg>, 
                  label: 'Interactive Maps' 
                },
                { 
                  icon: <svg className="w-4 h-4 text-girgit-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>, 
                  label: 'Spectator Missions' 
                },
                { 
                  icon: <svg className="w-4 h-4 text-girgit-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" /></svg>, 
                  label: 'Sabotage Tools' 
                },
              ].map(({ icon, label }) => (
                <div key={label} className="flex items-center gap-2.5">
                  <div className="flex items-center justify-center w-7 h-7 rounded-full bg-girgit-accent/10 border border-girgit-accent/20 shrink-0">
                    {icon}
                  </div>
                  <span className="text-[12px] font-semibold tracking-wide text-white/75 leading-tight">
                    {label}
                  </span>
                </div>
              ))}
            </div>

            {/* CTA */}
            <div className="flex items-center gap-4">
              <div className="flex-1 h-px bg-gradient-to-l from-girgit-accent-glow to-transparent" />
              <div
                className="flex items-center gap-3 px-6 py-3.5 rounded-2xl font-black text-sm tracking-widest uppercase text-white transition-all duration-300"
                style={{
                  background: 'linear-gradient(135deg, var(--girgit-muted,#594D99), var(--girgit-accent,#BCA6FF))',
                  boxShadow: '0 0 30px var(--girgit-accent-glow,rgba(188,166,255,0.35)), inset 0 1px 0 rgba(255,255,255,0.15)',
                }}
              >
                Play Now
                <svg className="w-4 h-4 group-hover:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                </svg>
              </div>
            </div>
          </div>

          {/* Hover sweep overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-[var(--girgit-surface-2,#282366)] opacity-10 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
        </button>
      </div>

      {/* ── BOTTOM HINT BAR ── */}
      <footer className="relative z-20 flex items-center justify-center gap-4 py-3 shrink-0">
        <div className="h-px w-12 bg-gradient-to-r from-transparent to-white/10" />
        <p className="text-[10px] text-white/20 tracking-[0.3em] uppercase font-bold">
          Press{' '}
          <kbd className="px-1.5 py-0.5 rounded bg-white/5 border border-white/10 font-mono text-white/30">
            ESC
          </kbd>{' '}
          to close
        </p>
        <div className="h-px w-12 bg-gradient-to-l from-transparent to-white/10" />
      </footer>
    </div>,
    document.body
  );
}
