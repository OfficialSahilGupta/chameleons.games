/**
 * GirgitCountdownRing.tsx — Animated SVG arc countdown timer.
 * Matches the Modern Girgit violet accent palette.
 */
import React, { useEffect, useRef } from 'react';

interface Props {
  seconds: number;
  totalSeconds: number;
  size?: number;
  strokeWidth?: number;
  className?: string;
}

export default function GirgitCountdownRing({
  seconds,
  totalSeconds,
  size = 80,
  strokeWidth = 5,
  className = '',
}: Props) {
  const r = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * r;
  const pct = totalSeconds > 0 ? Math.max(0, seconds / totalSeconds) : 0;
  const dash = pct * circ;
  const isUrgent = seconds <= 10 && seconds > 0;

  // Colour based on urgency
  const trackColor = 'var(--girgit-accent-glow, rgba(188,166,255,0.35))';
  const fillColor = isUrgent
    ? 'url(#mg-ring-urgent)'
    : 'url(#mg-ring-normal)';

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className={`-rotate-90 ${className}`}
      aria-label={`${seconds} seconds remaining`}
    >
      <defs>
        <linearGradient id="mg-ring-normal" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="var(--girgit-accent)" />
          <stop offset="100%" stopColor="var(--girgit-accent, #BCA6FF)" />
        </linearGradient>
        <linearGradient id="mg-ring-urgent" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#ef4444" />
          <stop offset="100%" stopColor="#f97316" />
        </linearGradient>
        <filter id="mg-ring-glow">
          <feGaussianBlur stdDeviation="2" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
      </defs>

      {/* Track */}
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={trackColor}
        strokeWidth={strokeWidth}
      />

      {/* Fill arc */}
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={fillColor}
        strokeWidth={strokeWidth}
        strokeDasharray={`${dash} ${circ}`}
        strokeLinecap="round"
        filter="url(#mg-ring-glow)"
        style={{
          transition: 'stroke-dasharray 1s linear',
        }}
      />

      {/* Center text — rotated back to normal */}
      <text
        x={size / 2}
        y={size / 2}
        dominantBaseline="middle"
        textAnchor="middle"
        fontSize={size * 0.28}
        fontWeight="900"
        fontFamily="monospace"
        fill={isUrgent ? '#f97316' : 'var(--girgit-accent, #BCA6FF)'}
        style={{ transform: `rotate(90deg)`, transformOrigin: `${size / 2}px ${size / 2}px` }}
      >
        {seconds}
      </text>
    </svg>
  );
}
