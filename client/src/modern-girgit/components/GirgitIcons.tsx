import React from 'react';

type IconPalette = 'emerald' | 'blue' | 'crimson' | 'amber' | 'girgit' | 'indigo' | 'gold' | 'violet' | 'muted' | 'white' | 'dark';

const COLOR_MAP: Record<IconPalette, string> = {
  emerald: '#34d399',
  blue: '#60a5fa',
  crimson: '#fb7185',
  amber: '#fbbf24',
  girgit: '#6366f1',
  indigo: '#a5b4fc',
  gold: '#fbbf24',
  violet: '#a78bfa',
  muted: '#94a3b8',
  white: '#ffffff',
  dark: '#090b12',
};

interface IconProps {
  className?: string;
  palette?: IconPalette;
}

export function FusionFaviconMark({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <clipPath id="mgFvCard"><rect width="64" height="64" rx="15" /></clipPath>
        <clipPath id="mgFvLeft"><polygon points="0,0 38,0 26,64 0,64" /></clipPath>
        <clipPath id="mgFvRight"><polygon points="38,0 64,0 64,64 26,64" /></clipPath>
        <radialGradient id="mgFvGreen" cx="35%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#4ade80" />
          <stop offset="60%" stopColor="#16a34a" />
          <stop offset="100%" stopColor="#0f5132" />
        </radialGradient>
        <radialGradient id="mgFvIndigo" cx="65%" cy="28%" r="74%">
          <stop offset="0%" stopColor="#a5b4fc" />
          <stop offset="55%" stopColor="#6366f1" />
          <stop offset="100%" stopColor="#312e81" />
        </radialGradient>
        <radialGradient id="mgFvRose" cx="42%" cy="38%" r="65%">
          <stop offset="0%" stopColor="#ffe4e6" />
          <stop offset="40%" stopColor="#fb7185" />
          <stop offset="100%" stopColor="#be123c" />
        </radialGradient>
        <linearGradient id="mgFvRim" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#34d399" stopOpacity="0.78" />
          <stop offset="50%" stopColor="#94a3b8" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#818cf8" stopOpacity="0.82" />
        </linearGradient>
      </defs>
      <g clipPath="url(#mgFvCard)">
        <rect width="64" height="64" fill="#071211" clipPath="url(#mgFvLeft)" />
        <rect width="64" height="64" fill="#0d1020" clipPath="url(#mgFvRight)" />
        <circle cx="14" cy="14" r="26" fill="#22c55e" opacity="0.18" clipPath="url(#mgFvLeft)" />
        <circle cx="52" cy="16" r="26" fill="#6366f1" opacity="0.24" clipPath="url(#mgFvRight)" />
        <g clipPath="url(#mgFvLeft)">
          <path d="M 33 49 C 19 52 9 43 10 31 C 11 21 19 15 28 15 C 33 15 37 18 38 23" fill="none" stroke="url(#mgFvGreen)" strokeWidth="8.8" strokeLinecap="round" />
          <circle cx="32" cy="30" r="16.8" fill="url(#mgFvGreen)" />
          <path d="M 19 22.5 C 22.5 16.5 28.5 13.8 35.5 15" fill="none" stroke="#86efac" strokeWidth="2.4" strokeLinecap="round" opacity="0.8" />
          <circle cx="24" cy="27" r="7.4" fill="#052e16" />
          <circle cx="24" cy="27" r="5.1" fill="#4ade80" />
          <circle cx="24" cy="27" r="2.2" fill="#052e16" />
          <circle cx="25.7" cy="25.1" r="1.4" fill="#ffffff" opacity="0.94" />
        </g>
        <g clipPath="url(#mgFvRight)">
          <path d="M 30 14 L 38 6.5 L 47.5 16 L 34 21 Z" fill="url(#mgFvIndigo)" />
          <path d="M 27 14 C 35 12 45 14 55 24 L 58 29 C 59 31 57 34 54 36 L 41 44 C 35 47 28 47 24 44 L 24 14 Z" fill="url(#mgFvIndigo)" />
          <path d="M 24 41 C 32 45 43 44 50 38 L 46 51 C 39 54 30 54 23 51 Z" fill="#3730a3" />
          <path d="M 40 35 L 54 29" stroke="#c7d2fe" strokeWidth="1.3" strokeLinecap="round" opacity="0.62" />
          <path d="M 34 14 L 44 16 L 54 24" fill="none" stroke="#e0e7ff" strokeWidth="1.9" strokeLinecap="round" opacity="0.76" />
          <circle cx="40.5" cy="27" r="7.5" fill="#090b12" />
          <circle cx="40.5" cy="27" r="6.3" fill="none" stroke="#a5b4fc" strokeWidth="1" opacity="0.72" />
          <circle cx="40.5" cy="27" r="4.8" fill="url(#mgFvRose)" />
          <circle cx="41.1" cy="27" r="2.1" fill="#090b12" />
          <circle cx="42.4" cy="25.1" r="1.3" fill="#ffffff" opacity="0.95" />
        </g>
        <line x1="38" y1="0" x2="26" y2="64" stroke="#090b12" strokeWidth="2.6" />
        <line x1="38" y1="0" x2="26" y2="64" stroke="#e2e8f0" strokeWidth="0.9" opacity="0.48" />
      </g>
      <rect x="0.75" y="0.75" width="62.5" height="62.5" rx="14.25" fill="none" stroke="url(#mgFvRim)" strokeWidth="1.5" />
    </svg>
  );
}

export function IconEye({ className = 'w-5 h-5', palette = 'girgit' }: IconProps) {
  const c = COLOR_MAP[palette];
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} stroke={c} strokeWidth={2.1} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

export function IconFlame({ className = 'w-5 h-5', palette = 'crimson' }: IconProps) {
  const c = COLOR_MAP[palette];
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} stroke={c} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 2c.6 3.2-1 5.6-2.4 7.3-.9 1.1-1.6 2.2-1.6 3.7a4 4 0 0 0 8 0c0-1.4-.5-2.6-1.3-3.6 1.8.8 3.3 2.8 3.3 5.1A6 6 0 0 1 6 14.5C6 10 9.6 6.8 12 2z" fill={c} fillOpacity={0.22} />
    </svg>
  );
}

export function IconClock({ className = 'w-4 h-4', palette = 'indigo' }: IconProps) {
  const c = COLOR_MAP[palette];
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} stroke={c} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3.5 2" />
    </svg>
  );
}

export function IconCheck({ className = 'w-4 h-4', palette = 'emerald' }: IconProps) {
  const c = COLOR_MAP[palette];
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} stroke={c} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 6L9 17l-5-5" />
    </svg>
  );
}

export function IconSend({ className = 'w-4 h-4', palette = 'white' }: IconProps) {
  const c = COLOR_MAP[palette];
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} stroke={c} strokeWidth={2.1} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M22 2L11 13" />
      <path d="M22 2l-7 20-4-9-9-4 20-7z" fill={c} fillOpacity={0.18} />
    </svg>
  );
}

export function IconUsers({ className = 'w-4 h-4', palette = 'blue' }: IconProps) {
  const c = COLOR_MAP[palette];
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} stroke={c} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}

export function IconAlert({ className = 'w-4 h-4', palette = 'crimson' }: IconProps) {
  const c = COLOR_MAP[palette];
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} stroke={c} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" fill={c} fillOpacity={0.18} />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  );
}

export function IconShield({ className = 'w-5 h-5', palette = 'emerald' }: IconProps) {
  const c = COLOR_MAP[palette];
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} stroke={c} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" fill={c} fillOpacity={0.18} />
      <path d="M9 12l2 2 4-4" />
    </svg>
  );
}

export function IconTarget({ className = 'w-6 h-6', palette = 'crimson' }: IconProps) {
  const c = COLOR_MAP[palette];
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} stroke={c} strokeWidth={2} strokeLinecap="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="12" cy="12" r="1.8" fill={c} />
    </svg>
  );
}

export function IconTrophy({ className = 'w-5 h-5', palette = 'gold' }: IconProps) {
  const c = COLOR_MAP[palette];
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} stroke={c} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
      <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
      <path d="M4 22h16" />
      <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
      <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
      <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" fill={c} fillOpacity={0.2} />
    </svg>
  );
}

export function IconCrown({ className = 'w-4 h-4', palette = 'gold' }: IconProps) {
  const c = COLOR_MAP[palette];
  return (
    <svg viewBox="0 0 24 24" fill={c} className={className} aria-hidden="true">
      <path d="M3 18L1 6l6 4.5L12 3l5 7.5L23 6l-2 12H3zm0 2h18v2H3v-2z" />
    </svg>
  );
}

export function IconRefresh({ className = 'w-4 h-4', palette = 'white' }: IconProps) {
  const c = COLOR_MAP[palette];
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} stroke={c} strokeWidth={2.3} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 12a9 9 0 1 1-2.64-6.36" />
      <path d="M21 3v6h-6" />
    </svg>
  );
}

export function IconArrowRight({ className = 'w-4 h-4', palette = 'white' }: IconProps) {
  const c = COLOR_MAP[palette];
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} stroke={c} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12h14" />
      <path d="M13 6l6 6-6 6" />
    </svg>
  );
}

export function IconGhost({ className = 'w-4 h-4', palette = 'violet' }: IconProps) {
  const c = COLOR_MAP[palette];
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} stroke={c} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 10h.01M15 10h.01M12 2a8 8 0 0 0-8 8v12l3-3 2.5 2.5L12 19l2.5 2.5L17 19l3 3V10a8 8 0 0 0-8-8z" fill={c} fillOpacity={0.18} />
    </svg>
  );
}

export function IconChat({ className = 'w-4 h-4', palette = 'blue' }: IconProps) {
  const c = COLOR_MAP[palette];
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} stroke={c} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" fill={c} fillOpacity={0.15} />
    </svg>
  );
}

export function IconGrid({ className = 'w-4 h-4', palette = 'blue' }: IconProps) {
  const c = COLOR_MAP[palette];
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} stroke={c} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
    </svg>
  );
}

export function IconReactSus({ className = 'w-3.5 h-3.5', palette = 'crimson' }: IconProps) {
  const c = COLOR_MAP[palette];
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} stroke={c} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6-10-6-10-6z" />
      <circle cx="12" cy="12" r="2.5" fill={c} />
    </svg>
  );
}

export function IconReactVague({ className = 'w-3.5 h-3.5', palette = 'amber' }: IconProps) {
  const c = COLOR_MAP[palette];
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} stroke={c} strokeWidth={2.3} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9.2a2.5 2.5 0 0 1 4.9.8c0 1.6-2.4 2-2.4 3.5" />
      <circle cx="12" cy="17" r="0.6" fill={c} />
    </svg>
  );
}

export function IconReactAgree({ className = 'w-3.5 h-3.5', palette = 'emerald' }: IconProps) {
  const c = COLOR_MAP[palette];
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} stroke={c} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M7 10v11" />
      <path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z" fill={c} fillOpacity={0.18} />
    </svg>
  );
}
