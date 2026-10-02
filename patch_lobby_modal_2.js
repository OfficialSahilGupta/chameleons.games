const fs = require('fs');

let content = fs.readFileSync('client/src/modern-girgit/ModernGirgitLobbyModal.tsx', 'utf8');

// 1. Right column background and min-h-0
content = content.replace(
  /className="w-full lg:w-\[500px\] p-6 lg:p-10 bg-white\/\[0\.01\] border-l border-girgit-border flex flex-col gap-8 lg:overflow-y-auto"/g,
  'className="w-full lg:w-[500px] p-6 lg:p-10 border-l border-girgit-border flex flex-col min-h-0 gap-8 lg:overflow-y-auto"'
);

// 2. Mix All selected state
// enabledCategories.length === categories.length && categories.length > 0 ? '...' : '...'
content = content.replace(
  /\? 'bg-girgit-surface-2 opacity-20 border-girgit-accent text-girgit-text shadow-\[0_0_12px_rgba\(16,185,129,0\.2\)\]'/g,
  "? 'bg-girgit-surface-2 border-girgit-accent text-white shadow-[0_0_15px_var(--girgit-accent-glow)]'"
);

// Selected chips below Mix All
content = content.replace(
  /className="flex items-center gap-1\.5 px-3 py-1\.5 rounded-lg text-\[10px\] font-black tracking-widest uppercase bg-girgit-surface-2 opacity-20 border border-girgit-border text-emerald-200"/g,
  'className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-black tracking-widest uppercase bg-girgit-surface-2 border border-girgit-accent text-white shadow-[0_0_15px_var(--girgit-accent-glow)]"'
);

// x button on selected chips
content = content.replace(
  /className="text-girgit-accent hover:text-emerald-200"/g,
  'className="text-girgit-accent hover:text-white"'
);

// Category Grid items
content = content.replace(
  /\? 'bg-girgit-surface-2 opacity-20 border-girgit-accent text-emerald-200 shadow-\[0_0_12px_rgba\(16,185,129,0\.15\)\]'/g,
  "? 'bg-girgit-surface-2 border-girgit-accent text-white shadow-[0_0_15px_var(--girgit-accent-glow)]'"
);

// 3. Scrollbars scope
// I will add a style tag or class to the root div.
// The user says "replace the green scrollbar with a thin accent/muted scrollbar (scrollbar-color + ::-webkit-scrollbar), scoped to Modern screens."
const customScrollbarCss = `
  <style>{
    \`
    .girgit-scroll::-webkit-scrollbar {
      width: 6px;
    }
    .girgit-scroll::-webkit-scrollbar-track {
      background: transparent;
    }
    .girgit-scroll::-webkit-scrollbar-thumb {
      background: var(--girgit-muted);
      border-radius: 10px;
    }
    .girgit-scroll::-webkit-scrollbar-thumb:hover {
      background: var(--girgit-accent);
    }
    \`
  }</style>
`;
if (!content.includes('.girgit-scroll::-webkit-scrollbar')) {
  content = content.replace(
    /<div data-theme="girgit"/,
    customScrollbarCss + '\n    <div data-theme="girgit"'
  );
  // Add girgit-scroll class to the overflow containers
  content = content.replace(
    /className="flex-1 overflow-x-auto/g,
    'className="flex-1 overflow-x-auto girgit-scroll'
  );
  content = content.replace(
    /className="flex-1 overflow-y-auto/g,
    'className="flex-1 overflow-y-auto girgit-scroll'
  );
  content = content.replace(
    /lg:overflow-y-auto/g,
    'lg:overflow-y-auto girgit-scroll'
  );
}

// 4. Footer background
content = content.replace(/bg-black\/60/g, 'bg-girgit-surface-2');

// 5. Eyebrows
content = content.replace(/text-white\/40/g, 'text-girgit-accent');
// Specifically: "ROOM NAME", "WORD CATEGORIES", "GAME SETTINGS", "GIRGIT RULES"
content = content.replace(/text-girgit-accent\/80/g, 'text-girgit-accent');

// 6. Steppers: remove green glow (already done in previous script but let's be sure)
// "border muted, +/- icons light, hover = surface-2, focus ring = accent."

fs.writeFileSync('client/src/modern-girgit/ModernGirgitLobbyModal.tsx', content);
