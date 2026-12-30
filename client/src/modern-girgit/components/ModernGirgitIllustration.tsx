export default function ModernGirgitIllustration({ className = '' }: { className?: string }) {
  return (
    <svg className={`w-full h-full object-contain ${className}`} viewBox="0 0 400 320" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="mg-accent" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="var(--girgit-accent, #6366f1)" />
          <stop offset="100%" stopColor="var(--girgit-accent-2, #a5b4fc)" />
        </linearGradient>
        <filter id="mg-neon" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="4" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
        <filter id="mg-glow-strong">
          <feGaussianBlur stdDeviation="8" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
        <filter id="mg-shadow">
          <feDropShadow dx="0" dy="6" stdDeviation="10" floodColor="var(--girgit-surface-2, #1a2033)" floodOpacity="0.7" />
        </filter>
      </defs>

      {/* ── Neon ground glow ── */}
      <ellipse cx="170" cy="248" rx="120" ry="14" fill="var(--girgit-muted, #4f46e5)" opacity="0.2" />
      <ellipse cx="170" cy="248" rx="80" ry="8" fill="var(--girgit-accent, #6366f1)" opacity="0.15" />

      {/* ── Background hex grid (decorative) ── */}
      {[60,100,140,180,220,260,300].map((x, xi) =>
        [120,160,200,240].map((y, yi) => (
          <polygon
            key={`${xi}-${yi}`}
            points={`${x},${y-8} ${x+7},${y-4} ${x+7},${y+4} ${x},${y+8} ${x-7},${y+4} ${x-7},${y-4}`}
            fill="none"
            stroke="var(--girgit-accent, #6366f1)"
            strokeWidth="0.4"
            opacity="0.12"
          />
        ))
      )}

      {/* ── TAIL (geometric zigzag) ── */}
      <polyline
        points="76,188 58,180 44,196 28,190 16,206 24,216 38,204 50,212 66,196 76,188"
        fill="none"
        stroke="url(#mg-accent)"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
        filter="url(#mg-neon)"
      />
      {/* Tail inner core */}
      <polyline
        points="76,188 58,180 44,196 28,190 16,206 24,216 38,204 50,212 66,196 76,188"
        fill="none"
        stroke="var(--girgit-surface-2, #1a2033)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* ── LEGS (sharp angles) ── */}
      {/* Back leg */}
      <path d="M 120 200 L 100 230 L 115 240 L 95 242 M 110 236 L 125 244" stroke="url(#mg-accent)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" filter="url(#mg-neon)" fill="none" />
      {/* Front leg */}
      <path d="M 210 200 L 230 226 L 210 238 L 225 244 M 218 234 L 200 240" stroke="url(#mg-accent)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" filter="url(#mg-neon)" fill="none" />

      {/* ── BODY (Angular/Cyberpunk shell) ── */}
      <polygon
        points="76,188 100,140 140,110 200,106 250,126 270,166 220,206 140,216"
        fill="var(--girgit-surface, #121624)"
        stroke="var(--girgit-muted, #4f46e5)"
        strokeWidth="3"
        filter="url(#mg-shadow)"
      />
      {/* Body Inner Panels */}
      <polygon points="106,146 140,122 194,118 238,134 196,194 140,202" fill="var(--girgit-bg, #090b12)" stroke="var(--girgit-surface-2, #1a2033)" strokeWidth="2" />
      <polygon points="144,132 188,128 218,144 186,184 144,190" fill="var(--girgit-surface-2, #1a2033)" stroke="var(--girgit-muted, #4f46e5)" strokeWidth="1" opacity="0.8" />
      <polygon points="152,142 182,140 200,152 178,174 152,178" fill="url(#mg-accent)" opacity="0.3" filter="url(#mg-neon)" />

      {/* Glowing nodes on body joints */}
      <circle cx="100" cy="140" r="3" fill="var(--girgit-accent, #6366f1)" filter="url(#mg-glow-strong)" />
      <circle cx="140" cy="110" r="3" fill="var(--girgit-accent, #6366f1)" />
      <circle cx="200" cy="106" r="3" fill="var(--girgit-accent, #6366f1)" />
      <circle cx="250" cy="126" r="4" fill="var(--girgit-accent, #6366f1)" filter="url(#mg-glow-strong)" />
      <circle cx="220" cy="206" r="3" fill="var(--girgit-accent, #6366f1)" />
      <circle cx="140" cy="216" r="3" fill="var(--girgit-accent, #6366f1)" filter="url(#mg-glow-strong)" />

      {/* Data streams across body */}
      <path d="M 110 160 L 230 156" stroke="var(--girgit-accent, #6366f1)" strokeWidth="1" strokeDasharray="4 6" opacity="0.5" />
      <path d="M 120 176 L 210 172" stroke="var(--girgit-accent, #6366f1)" strokeWidth="1.5" strokeDasharray="8 4" opacity="0.7" />

      {/* ── HEAD (Sharp crest) ── */}
      <polygon points="250,126 290,96 320,136 300,176 270,166" fill="var(--girgit-surface, #121624)" stroke="var(--girgit-muted, #4f46e5)" strokeWidth="2" filter="url(#mg-shadow)" />
      <polygon points="260,126 286,108 308,136 292,164" fill="var(--girgit-bg, #090b12)" stroke="var(--girgit-surface-2, #1a2033)" strokeWidth="1.5" />
      
      {/* Head details/crest lines */}
      <path d="M 290 96 L 310 80 M 270 110 L 286 92" stroke="url(#mg-accent)" strokeWidth="2" strokeLinecap="round" filter="url(#mg-neon)" />
      <circle cx="316" cy="158" r="2.5" fill="var(--girgit-surface, #121624)" />

      {/* ── EYE (hexagonal neon) ── */}
      <polygon points="248,136 260,130 272,136 272,148 260,154 248,148" fill="var(--girgit-bg, #090b12)" />
      <polygon points="250,138 260,133 270,138 270,146 260,151 250,146" fill="var(--girgit-muted, #4f46e5)" />
      <circle cx="260" cy="144" r="7" fill="var(--girgit-surface-2, #1a2033)" />
      <circle cx="260" cy="144" r="4" fill="#090b12" />
      {/* Glowing iris ring */}
      <circle cx="260" cy="144" r="6" fill="none" stroke="var(--girgit-accent, #6366f1)" strokeWidth="1.5" opacity="0.8" />
      <circle cx="260" cy="144" r="8" fill="none" stroke="var(--girgit-muted, #4f46e5)" strokeWidth="0.8" opacity="0.4" />
      {/* Eye shine */}
      <ellipse cx="262" cy="140" rx="2.5" ry="3" fill="white" opacity="0.75" />

      {/* ── TONGUE (neon beam) ── */}
      <path d="M 318 156 C 335 150 352 144 368 140" stroke="url(#mg-accent)" strokeWidth="4" strokeLinecap="round" fill="none" />
      <ellipse cx="372" cy="138" rx="7" ry="5" fill="var(--girgit-accent-2, #a5b4fc)" filter="url(#mg-neon)" />
      <path d="M 368 136 C 372 132 378 135 372 140" stroke="var(--girgit-accent-2, #a5b4fc)" strokeWidth="1.5" fill="none" />

      {/* ── FLOATING DATA PARTICLES ── */}
      {[
        [48, 96, "var(--girgit-accent, #6366f1)", 0.8], [312, 94, "var(--girgit-accent-2, #a5b4fc)", 0.7], [32, 168, "var(--girgit-accent, #6366f1)", 0.6],
        [326, 200, "var(--girgit-accent-2, #a5b4fc)", 0.5], [58, 236, "var(--girgit-accent, #6366f1)", 0.55], [290, 228, "var(--girgit-accent-2, #a5b4fc)", 0.6],
        [170, 86, "var(--girgit-accent, #6366f1)", 0.5],
      ].map(([x, y, color, op], i) => (
        <rect key={i} x={Number(x) - 3} y={Number(y) - 3} width="6" height="6" rx="1.5"
          fill={String(color)} opacity={Number(op)}
          transform={`rotate(${i * 18}, ${x}, ${y})`}
        />
      ))}
    </svg>
  );
}
