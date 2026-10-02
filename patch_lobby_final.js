const fs = require('fs');

let content = fs.readFileSync('client/src/modern-girgit/ModernGirgitLobbyModal.tsx', 'utf8');

// 1. Fix JSX fragment issue with style
content = content.replace(/return \(\s*<div data-theme="girgit"/, 'return (<><style>{`\\n.girgit-scroll::-webkit-scrollbar {\\n  width: 6px;\\n}\\n.girgit-scroll::-webkit-scrollbar-track {\\n  background: transparent;\\n}\\n.girgit-scroll::-webkit-scrollbar-thumb {\\n  background: var(--girgit-muted);\\n  border-radius: 10px;\\n}\\n.girgit-scroll::-webkit-scrollbar-thumb:hover {\\n  background: var(--girgit-accent);\\n}\\n`}</style>\\n<div data-theme="girgit"');
content = content.replace(/<\/div>\s*\);\s*\}\s*function SectionCard/, '</div></>); }\\n\\nfunction SectionCard');
// Also find Toggle to ensure end tag is right? Actually SectionCard is right after ModernGirgitLobbyModal

// 2. Remove emerald glows and replace with Girgit glows
content = content.replace(/bg-emerald-500\/15/g, 'bg-girgit-surface-2 opacity-15');
content = content.replace(/bg-emerald-500\/5/g, 'bg-girgit-surface-2 opacity-5');
content = content.replace(/rgba\(16,185,129,1\)/g, 'var(--girgit-muted, #594D99)');

// 3. Eyebrows
content = content.replace(/text-emerald-400/g, 'text-girgit-accent');
content = content.replace(/text-emerald-400\/80/g, 'text-girgit-accent');
content = content.replace(/text-emerald-300/g, 'text-girgit-accent');
content = content.replace(/text-emerald-200/g, 'text-girgit-accent');

// 4. Gradient text
content = content.replace(/from-emerald-500 to-teal-500/g, 'from-girgit-muted to-girgit-accent');

// 5. Room Name input
content = content.replace(
  /border-emerald-500\/25 bg-emerald-500\/5 focus:border-emerald-500 focus:bg-emerald-500\/10 focus:shadow-\[0_0_20px_rgba\(16,185,129,0\.15\)\]/g,
  'border-girgit-border bg-girgit-surface focus:border-girgit-accent focus:bg-girgit-surface-2 focus:shadow-[0_0_15px_var(--girgit-accent-glow)]'
);
content = content.replace(/text-white placeholder:text-white\/25/g, 'text-girgit-text placeholder:text-girgit-text-muted');

// 6. CATEGORY CHIPS
// Mix All Toggle
content = content.replace(
  /bg-emerald-500\/20 border-emerald-500 text-girgit-accent shadow-\[0_0_12px_rgba\(16,185,129,0\.2\)\]/g,
  'bg-girgit-surface-2 border-girgit-accent text-white shadow-[0_0_15px_var(--girgit-accent-glow)]'
);
// Removable chip above grid
content = content.replace(
  /bg-emerald-500\/20 border border-emerald-500\/50 text-girgit-accent/g,
  'bg-girgit-surface-2 border border-girgit-accent text-white shadow-[0_0_15px_var(--girgit-accent-glow)]'
);
content = content.replace(/hover:text-emerald-200/g, 'hover:text-white');
// Individual chips inside grid
content = content.replace(
  /bg-emerald-500\/20 border-emerald-500 text-girgit-accent shadow-\[0_0_12px_rgba\(16,185,129,0\.15\)\]/g,
  'bg-girgit-surface-2 border-girgit-accent text-white shadow-[0_0_15px_var(--girgit-accent-glow)]'
);

// 7. Group Tabs
content = content.replace(
  /bg-emerald-500\/20 text-girgit-accent border border-emerald-500\/30/g,
  'bg-girgit-accent text-[#0F1340] shadow-md border border-transparent'
);

// Search input
content = content.replace(
  /focus:border-emerald-500\/50 focus:bg-white\/10/g,
  'focus:border-girgit-accent focus:bg-girgit-surface-2 focus:shadow-[0_0_15px_var(--girgit-accent-glow)]'
);

// Password Input
content = content.replace(
  /border-emerald-500\/20 bg-girgit-surface focus:border-emerald-500/g,
  'border-girgit-border bg-girgit-surface focus:border-girgit-accent focus:bg-girgit-surface-2 focus:shadow-[0_0_15px_var(--girgit-accent-glow)]'
);

// Toggles (Girgit Rules section)
content = content.replace(
  /bg-emerald-600 text-white shadow-\[0_2px_10px_rgba\(5,150,105,0\.3\)\]/g,
  'bg-girgit-accent text-[#0F1340] shadow-[0_2px_10px_var(--girgit-accent-glow)]'
);
content = content.replace(
  /bg-emerald-600/g,
  'bg-girgit-accent'
);

// Stepper
content = content.replace(
  /focus:ring-emerald-500/g,
  'focus:ring-girgit-accent'
);


fs.writeFileSync('client/src/modern-girgit/ModernGirgitLobbyModal.tsx', content);
