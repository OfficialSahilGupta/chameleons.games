export default function ModernAgentIllustration({ className = '' }: { className?: string }) {
  return (
    <svg className={`w-full h-full object-contain ${className}`} viewBox="0 0 400 320" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="ma-accent" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#1E293B" />
          <stop offset="100%" stopColor="var(--girgit-accent, #BCA6FF)" />
        </linearGradient>
        <filter id="ma-neon" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="4" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
        <filter id="ma-glow-strong">
          <feGaussianBlur stdDeviation="8" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
        <filter id="ma-shadow">
          <feDropShadow dx="0" dy="6" stdDeviation="10" floodColor="var(--girgit-surface-2, #282366)" floodOpacity="0.7" />
        </filter>
      </defs>

      {/* ── Neon ground glow ── */}
      <ellipse cx="200" cy="248" rx="120" ry="14" fill="var(--girgit-muted, #594D99)" opacity="0.2" />
      <ellipse cx="200" cy="248" rx="80" ry="8" fill="var(--girgit-accent, #BCA6FF)" opacity="0.15" />

      {/* ── Background grid (decorative) ── */}
      <path d="M 60 100 L 340 100 M 60 140 L 340 140 M 60 180 L 340 180 M 60 220 L 340 220" stroke="var(--girgit-accent, #BCA6FF)" strokeWidth="0.4" opacity="0.1" strokeDasharray="4 4" />
      <path d="M 100 60 L 100 260 M 150 60 L 150 260 M 200 60 L 200 260 M 250 60 L 250 260 M 300 60 L 300 260" stroke="var(--girgit-accent, #BCA6FF)" strokeWidth="0.4" opacity="0.1" strokeDasharray="4 4" />

      {/* ── CYBERPUNK MAGNIFYING GLASS / SCANNER ── */}
      {/* Handle */}
      <path d="M 120 220 L 170 170" stroke="var(--girgit-surface-2, #282366)" strokeWidth="24" strokeLinecap="round" filter="url(#ma-shadow)" />
      <path d="M 125 215 L 165 175" stroke="var(--girgit-bg, #0F1340)" strokeWidth="12" strokeLinecap="round" />
      
      {/* Handle glowing grips */}
      <line x1="130" y1="195" x2="145" y2="210" stroke="var(--girgit-accent, #BCA6FF)" strokeWidth="3" opacity="0.6" />
      <line x1="140" y1="185" x2="155" y2="200" stroke="var(--girgit-accent, #BCA6FF)" strokeWidth="3" opacity="0.6" />
      
      {/* Outer Ring */}
      <circle cx="220" cy="120" r="50" fill="var(--girgit-surface, #1B1B59)" stroke="var(--girgit-muted, #594D99)" strokeWidth="8" filter="url(#ma-shadow)" />
      
      {/* Inner Lens */}
      <circle cx="220" cy="120" r="42" fill="var(--girgit-bg, #0F1340)" stroke="var(--girgit-accent, #BCA6FF)" strokeWidth="2" filter="url(#ma-neon)" />
      
      {/* Lens reflection / Scan line */}
      <path d="M 185 90 C 200 80 230 80 250 100" stroke="white" strokeWidth="4" strokeLinecap="round" fill="none" opacity="0.3" />
      <path d="M 178 120 L 262 120" stroke="url(#ma-accent)" strokeWidth="2" strokeDasharray="8 4" filter="url(#ma-glow-strong)" opacity="0.8" />
      
      {/* Target Reticle in the lens */}
      <path d="M 220 90 L 220 105 M 220 135 L 220 150 M 190 120 L 205 120 M 235 120 L 250 120" stroke="var(--girgit-accent, #BCA6FF)" strokeWidth="3" strokeLinecap="round" />
      <circle cx="220" cy="120" r="15" fill="none" stroke="var(--girgit-accent, #BCA6FF)" strokeWidth="1.5" strokeDasharray="4 4" opacity="0.7" />

      {/* Floating scanning data nodes */}
      <circle cx="280" cy="80" r="4" fill="var(--girgit-accent, #BCA6FF)" filter="url(#ma-glow-strong)" />
      <circle cx="160" cy="70" r="3" fill="var(--girgit-muted, #594D99)" />
      <circle cx="260" cy="180" r="5" fill="var(--girgit-accent, #BCA6FF)" filter="url(#ma-neon)" opacity="0.6" />
      
      <path d="M 280 80 L 310 80 L 320 90" stroke="var(--girgit-accent, #BCA6FF)" strokeWidth="1.5" fill="none" opacity="0.5" />
      <text x="325" y="94" fill="var(--girgit-accent, #BCA6FF)" fontSize="10" fontFamily="monospace" opacity="0.7" letterSpacing="1">SCANNING...</text>

    </svg>
  );
}
