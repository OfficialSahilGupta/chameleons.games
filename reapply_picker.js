const fs = require('fs');

let content = fs.readFileSync('client/src/components/GameVersionPicker.tsx', 'utf8');

// 1. Add data-theme="girgit" to PANEL B button
content = content.replace(
  /PANEL B — MODERN GIRGIT\n\s*════════════════════════════════════════════ \*\/\}\n\s*<button/,
  'PANEL B — MODERN GIRGIT\n        ════════════════════════════════════════════ */}\n        <button\n          data-theme="girgit"'
);

// 2. Shared Header Gradient text
const sharedHeaderRegex = /<span className="text-transparent bg-clip-text bg-gradient-to-[^"]+">\s*Version\s*<\/span>/;
content = content.replace(sharedHeaderRegex, `<span className="" style={{ color: 'var(--girgit-accent, #BCA6FF)', backgroundImage: 'linear-gradient(90deg, var(--girgit-muted, #594D99), var(--girgit-accent, #BCA6FF))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>\n              Version\n            </span>`);

// 3. Girgit panel (PANEL B) text gradient
const girgitTextRegex = /<span className="text-transparent bg-clip-text bg-gradient-to-[^"]+">\s*Girgit\s*<\/span>/;
content = content.replace(girgitTextRegex, `<span className="" style={{ color: 'var(--girgit-accent, #BCA6FF)', backgroundImage: 'linear-gradient(90deg, var(--girgit-muted, #594D99), var(--girgit-accent, #BCA6FF))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>\n                  Girgit\n                </span>`);

// 4. Girgit panel specific purple/magenta colors
// Replace specific tailwind colors ONLY in PANEL B segment
const panelBIndex = content.indexOf('PANEL B — MODERN GIRGIT');
const beforePanelB = content.substring(0, panelBIndex);
let panelB = content.substring(panelBIndex);

// Do the color replacements in panelB
panelB = panelB.replace(/bg-gradient-to-bl from-purple-950\/60 via-slate-950 to-slate-950/g, 'bg-gradient-to-bl from-[var(--girgit-surface)] via-[var(--girgit-bg)] to-[var(--girgit-bg)]');
panelB = panelB.replace(/group-hover:from-purple-950\/80/g, 'group-hover:from-[var(--girgit-surface-2)]');

panelB = panelB.replace(/bg-purple-500\/8/g, 'bg-girgit-surface-2 opacity-8');
panelB = panelB.replace(/bg-purple-500\/16/g, 'bg-girgit-surface-2 opacity-16');

panelB = panelB.replace(/bg-fuchsia-400\/6/g, 'bg-girgit-accent-glow opacity-6');
panelB = panelB.replace(/bg-fuchsia-400\/12/g, 'bg-girgit-accent-glow opacity-12');

panelB = panelB.replace(/bg-indigo-400\/5/g, 'bg-girgit-accent-glow');

panelB = panelB.replace(/linear-gradient\(rgba\(168,85,247,1\) 1px/g, 'linear-gradient(var(--girgit-muted) 1px');

panelB = panelB.replace(/bg-purple-500\/15 border-purple-500\/30/g, 'bg-girgit-surface-2 opacity-15 border-girgit-border');
panelB = panelB.replace(/bg-purple-400/g, 'bg-girgit-accent');
panelB = panelB.replace(/text-purple-300/g, 'text-girgit-accent');

panelB = panelB.replace(/repeating-linear-gradient\(0deg, transparent, transparent 2px, rgba\(168,85,247,0\.5\) 2px, rgba\(168,85,247,0\.5\) 3px\)/g, 'repeating-linear-gradient(0deg, transparent, transparent 2px, var(--girgit-border) 2px, var(--girgit-border) 3px)');
panelB = panelB.replace(/filter: 'drop-shadow\(0 16px 48px rgba\(168,85,247,0\.5\)\)'/g, "filter: 'drop-shadow(0 16px 48px var(--girgit-accent-glow))'");

panelB = panelB.replace(/text-purple-400\/80/g, 'text-girgit-text-muted');

panelB = panelB.replace(/from-purple-500\/40/g, 'from-girgit-accent-glow');

// button background / shadow
panelB = panelB.replace(/linear-gradient\(135deg, #a855f7, #d946ef\)/g, 'linear-gradient(135deg, var(--girgit-muted), var(--girgit-accent))');
panelB = panelB.replace(/rgba\(168,85,247,0\.5\)/g, 'var(--girgit-accent-glow)');
panelB = panelB.replace(/linear-gradient\(135deg, rgba\(168,85,247,0\.25\), rgba\(109,40,217,0\.35\)\)/g, 'linear-gradient(135deg, var(--girgit-surface-2), var(--girgit-muted))');
panelB = panelB.replace(/rgba\(168,85,247,0\.2\)/g, 'var(--girgit-accent-glow)');

panelB = panelB.replace(/text-purple-200/g, 'text-girgit-text');
panelB = panelB.replace(/border-purple-500\/40 group-hover:border-purple-400\/70/g, 'border-girgit-border group-hover:border-girgit-accent-soft');

panelB = panelB.replace(/from-purple-500\/5/g, 'from-girgit-surface-2 opacity-10');

// SVG Art inside GirgitArt (which is defined in this file)
// Wait, GirgitArt is defined BEFORE panel B. So I must patch GirgitArt separately!
// Actually GirgitArt is a standalone component, I can patch it in the full content before split.

content = beforePanelB + panelB;

// 5. GirgitArt colors
function replaceAll(str, mapObj) {
  const re = new RegExp(Object.keys(mapObj).join("|"), "gi");
  return str.replace(re, function(matched){
    return mapObj[matched.toLowerCase()] || mapObj[matched];
  });
}
const colorMap = {
  '#c084fc': 'var(--girgit-accent)',
  '#9333ea': 'var(--girgit-muted)',
  '#6d28d9': 'var(--girgit-surface-2)',
  '#e879f9': 'var(--girgit-accent)',
  '#818cf8': 'var(--girgit-accent)',
  '#4c1d95': 'var(--girgit-surface-2)',
  '#7c3aed': 'var(--girgit-muted)',
  '#a855f7': 'var(--girgit-accent)',
  '#f3e8ff': 'var(--girgit-accent-soft)',
  '#e9d5ff': 'var(--girgit-accent)',
  '#f0abfc': 'var(--girgit-accent)',
  '#a78bfa': 'var(--girgit-accent)',
  '#3b0764': 'var(--girgit-surface)',
  '#1e1b4b': 'var(--girgit-bg)',
  '#4f46e5': 'var(--girgit-muted)',
  '#312e81': 'var(--girgit-surface-2)',
  '#6366f1': 'var(--girgit-muted)',
  '#d946ef': 'var(--girgit-accent)',
  '#ec4899': 'var(--girgit-accent)',
};

// extract GirgitArt string and patch it
const artStart = content.indexOf('function GirgitArt');
const artEnd = content.indexOf('function ClassicChameleonArt');
if (artStart > -1 && artEnd > -1) {
  let artCode = content.substring(artStart, artEnd);
  artCode = replaceAll(artCode, colorMap);
  content = content.substring(0, artStart) + artCode + content.substring(artEnd);
}

fs.writeFileSync('client/src/components/GameVersionPicker.tsx', content);
