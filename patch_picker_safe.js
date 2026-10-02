const fs = require('fs');

let content = fs.readFileSync('client/src/components/GameVersionPicker.tsx', 'utf8');

// 1. Add data-theme="girgit" to PANEL B button
content = content.replace(
  /PANEL B — MODERN GIRGIT\n\s*════════════════════════════════════════════ \*\/\}\n\s*<button/,
  'PANEL B — MODERN GIRGIT\n        ════════════════════════════════════════════ */}\n        <button\n          data-theme="girgit"'
);

const gradientStyle = `style={{
                color: 'var(--girgit-accent, #BCA6FF)',
                backgroundImage: 'linear-gradient(90deg, var(--girgit-muted, #594D99), var(--girgit-accent, #BCA6FF))',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text'
              }}`;

// 2. Shared Header Gradient text
content = content.replace(
  /<span className="text-transparent bg-clip-text bg-gradient-to-[^"]+">\s*Version\s*<\/span>/,
  `<span className=""\n              ${gradientStyle}>\n              Version\n            </span>`
);

// 3. Girgit panel (PANEL B) text gradient
content = content.replace(
  /<span className="text-transparent bg-clip-text bg-gradient-to-[^"]+">\s*Girgit\s*<\/span>/,
  `<span className=""\n              ${gradientStyle}>\n                  Girgit\n                </span>`
);

// 4. Extract GirgitArt segment and patch it
const artStart = content.indexOf('function GirgitArt()');
const artEnd = content.indexOf('export default function GameVersionPicker');
if (artStart > -1 && artEnd > -1) {
  let artSegment = content.substring(artStart, artEnd);
  const colorMap = {
    '#c084fc': 'var(--girgit-accent, #BCA6FF)',
    '#9333ea': 'var(--girgit-muted, #594D99)',
    '#6d28d9': 'var(--girgit-surface-2, #282366)',
    '#e879f9': 'var(--girgit-accent, #BCA6FF)',
    '#818cf8': 'var(--girgit-accent, #BCA6FF)',
    '#4c1d95': 'var(--girgit-surface-2, #282366)',
    '#7c3aed': 'var(--girgit-muted, #594D99)',
    '#a855f7': 'var(--girgit-accent, #BCA6FF)',
    '#f3e8ff': 'var(--girgit-accent-soft, rgba(188,166,255,0.15))',
    '#e9d5ff': 'var(--girgit-accent, #BCA6FF)',
    '#f0abfc': 'var(--girgit-accent, #BCA6FF)',
    '#a78bfa': 'var(--girgit-accent, #BCA6FF)',
    '#3b0764': 'var(--girgit-surface, #1B1B59)',
    '#1e1b4b': 'var(--girgit-bg, #0F1340)',
    '#4f46e5': 'var(--girgit-muted, #594D99)',
    '#312e81': 'var(--girgit-surface-2, #282366)',
    '#6366f1': 'var(--girgit-muted, #594D99)',
    '#d946ef': 'var(--girgit-accent, #BCA6FF)',
    '#ec4899': 'var(--girgit-accent, #BCA6FF)',
  };
  const re = new RegExp(Object.keys(colorMap).join("|"), "gi");
  artSegment = artSegment.replace(re, matched => colorMap[matched.toLowerCase()] || colorMap[matched]);
  
  content = content.substring(0, artStart) + artSegment + content.substring(artEnd);
}

// 5. Extract PANEL B and patch it
const panelBIndex = content.indexOf('PANEL B — MODERN GIRGIT');
if (panelBIndex > -1) {
  let panelB = content.substring(panelBIndex);
  
  panelB = panelB.replace(/bg-gradient-to-bl from-purple-950\/60 via-slate-950 to-slate-950/g, 'bg-gradient-to-bl from-[var(--girgit-surface,#1B1B59)] via-[var(--girgit-bg,#0F1340)] to-[var(--girgit-bg,#0F1340)]');
  panelB = panelB.replace(/group-hover:from-purple-950\/80/g, 'group-hover:from-[var(--girgit-surface-2,#282366)]');

  panelB = panelB.replace(/bg-purple-500\/8/g, 'bg-girgit-surface-2 opacity-8');
  panelB = panelB.replace(/bg-purple-500\/16/g, 'bg-girgit-surface-2 opacity-16');

  panelB = panelB.replace(/bg-fuchsia-400\/6/g, 'bg-girgit-accent-glow opacity-6');
  panelB = panelB.replace(/bg-fuchsia-400\/12/g, 'bg-girgit-accent-glow opacity-12');

  panelB = panelB.replace(/bg-indigo-400\/5/g, 'bg-girgit-accent-glow');

  panelB = panelB.replace(/linear-gradient\(rgba\(168,85,247,1\) 1px/g, 'linear-gradient(var(--girgit-muted,#594D99) 1px');

  panelB = panelB.replace(/bg-purple-500\/15 border border-purple-500\/30/g, 'bg-girgit-surface-2 opacity-15 border border-[var(--girgit-border,rgba(89,77,153,0.55))]');
  panelB = panelB.replace(/bg-purple-400/g, 'bg-girgit-accent');
  panelB = panelB.replace(/text-purple-300/g, 'text-girgit-accent');

  panelB = panelB.replace(/repeating-linear-gradient\(0deg, transparent, transparent 2px, rgba\(168,85,247,0\.5\) 2px, rgba\(168,85,247,0\.5\) 3px\)/g, 'repeating-linear-gradient(0deg, transparent, transparent 2px, var(--girgit-border,rgba(89,77,153,0.55)) 2px, var(--girgit-border,rgba(89,77,153,0.55)) 3px)');
  panelB = panelB.replace(/filter: 'drop-shadow\(0 16px 48px rgba\(168,85,247,0\.5\)\)'/g, "filter: 'drop-shadow(0 16px 48px var(--girgit-accent-glow,rgba(188,166,255,0.35)))'");

  panelB = panelB.replace(/text-purple-400\/80/g, 'text-[var(--girgit-text-muted,rgba(188,166,255,0.65))]');

  panelB = panelB.replace(/from-purple-500\/40/g, 'from-girgit-accent-glow');

  // button background / shadow
  panelB = panelB.replace(/linear-gradient\(135deg, #a855f7, #d946ef\)/g, 'linear-gradient(135deg, var(--girgit-muted,#594D99), var(--girgit-accent,#BCA6FF))');
  panelB = panelB.replace(/rgba\(168,85,247,0\.5\)/g, 'var(--girgit-accent-glow,rgba(188,166,255,0.35))');
  panelB = panelB.replace(/linear-gradient\(135deg, rgba\(168,85,247,0\.25\), rgba\(109,40,217,0\.35\)\)/g, 'linear-gradient(135deg, var(--girgit-surface-2,#282366), var(--girgit-muted,#594D99))');
  panelB = panelB.replace(/rgba\(168,85,247,0\.2\)/g, 'var(--girgit-accent-glow,rgba(188,166,255,0.35))');

  panelB = panelB.replace(/text-purple-200/g, 'text-girgit-text');
  panelB = panelB.replace(/border border-purple-500\/40 group-hover:border-purple-400\/70/g, 'border border-[var(--girgit-border,rgba(89,77,153,0.55))] group-hover:border-[var(--girgit-accent-soft,rgba(188,166,255,0.15))]');

  panelB = panelB.replace(/from-purple-500\/5/g, 'from-[var(--girgit-surface-2,#282366)] opacity-10');

  content = content.substring(0, panelBIndex) + panelB;
}

fs.writeFileSync('client/src/components/GameVersionPicker.tsx', content);
