const fs = require('fs');

let content = fs.readFileSync('client/src/modern-girgit/ModernGirgitLobbyModal.tsx', 'utf8');

// 2. BACKGROUND & BORDERS
// replace bg-black/20 and bg-white/5 etc with correct Girgit tokens
content = content.replace(/border-white\/5/g, 'border-girgit-border');
content = content.replace(/border-white\/10/g, 'border-girgit-border');
content = content.replace(/border-white\/20/g, 'border-girgit-border');
content = content.replace(/bg-black\/20/g, 'bg-girgit-surface/50');
content = content.replace(/bg-black\/40/g, 'bg-girgit-surface-2');
content = content.replace(/bg-white\/5/g, 'bg-girgit-surface');
content = content.replace(/hover:bg-white\/10/g, 'hover:bg-girgit-surface-2');
content = content.replace(/hover:bg-white\/5/g, 'hover:bg-girgit-surface-2');
content = content.replace(/bg-slate-[0-9]+/g, 'bg-girgit-surface');

// 3. EYEBROW LABELS
content = content.replace(/text-white\/30 font-black tracking-\[0.2em\] uppercase/g, 'text-girgit-accent font-black tracking-[0.2em] uppercase');
content = content.replace(/text-white\/50 font-black tracking-\[0.2em\] uppercase/g, 'text-girgit-accent font-black tracking-[0.2em] uppercase');
// Find ROOM NAME eyebrow
content = content.replace(/<label className="text-\[10px\] text-white\/40 font-black tracking-\[0.3em\] uppercase">/g, '<label className="text-[10px] text-girgit-accent font-black tracking-[0.3em] uppercase">');
// Find WORD CATEGORIES eyebrow
content = content.replace(/<h2 className="text-\[10px\] text-white\/40 font-black tracking-\[0.3em\] uppercase flex items-center justify-between">/g, '<h2 className="text-[10px] text-girgit-accent font-black tracking-[0.3em] uppercase flex items-center justify-between">');
content = content.replace(/<h2 className="text-\[10px\] text-white\/40 font-black tracking-\[0.3em\] uppercase mb-4">/g, '<h2 className="text-[10px] text-girgit-accent font-black tracking-[0.3em] uppercase mb-4">');
content = content.replace(/<h2 className="text-\[10px\] text-white\/40 font-black tracking-\[0.3em\] uppercase mb-3">/g, '<h2 className="text-[10px] text-girgit-accent font-black tracking-[0.3em] uppercase mb-3">');


// 4. ROOM NAME input
content = content.replace(
  /className="w-full px-4 py-3.5 rounded-xl font-bold text-base text-white placeholder:text-white\/25 focus:outline-none transition-all border border-girgit-border bg-girgit-surface-2 opacity-5 focus:border-girgit-accent focus:bg-girgit-surface-2 opacity-10 focus:shadow-\[0_0_20px_rgba\(16,185,129,0.15\)\]"/g,
  'className="w-full px-4 py-3.5 rounded-xl font-bold text-base text-girgit-text placeholder:text-girgit-text-muted focus:outline-none transition-all border border-girgit-border bg-girgit-surface focus:border-girgit-accent focus:bg-girgit-surface-2 focus:shadow-[0_0_15px_var(--girgit-accent-glow)]"'
);

// Search input
content = content.replace(
  /className="w-full pl-9 pr-4 py-2.5 rounded-xl font-bold text-xs text-white placeholder:text-white\/25 focus:outline-none transition-all border border-girgit-border bg-girgit-surface focus:border-girgit-border focus:bg-girgit-surface-2"/g,
  'className="w-full pl-9 pr-4 py-2.5 rounded-xl font-bold text-xs text-girgit-text placeholder:text-girgit-text-muted focus:outline-none transition-all border border-girgit-border bg-girgit-surface focus:border-girgit-accent focus:bg-girgit-surface-2 focus:shadow-[0_0_15px_var(--girgit-accent-glow)]"'
);


// 5. CATEGORY CHIPS
// Mix All toggle
content = content.replace(
  /\? 'bg-girgit-surface-2 opacity-20 border-girgit-border text-girgit-accent shadow-\[0_0_15px_rgba\(168,85,247,0.2\)\]'/g,
  "? 'bg-girgit-surface-2 border-girgit-accent text-white shadow-[0_0_15px_var(--girgit-accent-glow)]'"
);
content = content.replace(
  /: 'bg-girgit-surface border-girgit-border text-white\/50 hover:bg-girgit-surface-2'/g,
  ": 'bg-girgit-surface border-girgit-border text-girgit-text hover:bg-girgit-surface-2'"
);

// Individual category chips
content = content.replace(
  /\? 'bg-girgit-surface-2 opacity-15 border-girgit-border text-white shadow-\[0_0_15px_rgba\(168,85,247,0.15\)\]'/g,
  "? 'bg-girgit-surface-2 border-girgit-accent text-white shadow-[0_0_15px_var(--girgit-accent-glow)]'"
);
content = content.replace(
  /: 'bg-girgit-surface border-girgit-border text-white\/60 hover:bg-girgit-surface-2 hover:border-girgit-border'/g,
  ": 'bg-girgit-surface border-girgit-border text-girgit-text hover:bg-girgit-surface-2 hover:border-girgit-border'"
);
content = content.replace(
  /const isSel = selectedCategory === cat.id;/g,
  "const isSel = selectedCategory === cat.id;"
);


// Removable chip above the grid (the currently selected one when mixAll is false)
content = content.replace(
  /className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-girgit-border bg-girgit-surface-2 opacity-15 text-xs font-bold text-white shadow-\[0_0_15px_rgba\(168,85,247,0.15\)\]"/g,
  'className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-girgit-accent bg-girgit-surface-2 text-xs font-bold text-white shadow-[0_0_15px_var(--girgit-accent-glow)]"'
);


// 6. GROUP TABS (All / Animals & Nature / ...)
// Wrap the groups in a scrollable container
content = content.replace(
  /<div className="flex items-center gap-2 mb-4">/g,
  '<div className="flex items-center gap-2 mb-4 overflow-x-auto snap-x hide-scrollbar mask-edges pb-1">'
);
content = content.replace(
  /\? 'bg-white text-black shadow-md'/g,
  "? 'bg-girgit-accent text-[#0F1340] shadow-md'"
);
content = content.replace(
  /: 'bg-transparent text-white\/40 hover:text-white\/70 hover:bg-girgit-surface-2 border border-transparent'/g,
  ": 'bg-girgit-surface border-girgit-border text-girgit-text hover:text-white hover:bg-girgit-surface-2 snap-center'"
);


// 7. STEPPERS
content = content.replace(
  /className="w-8 h-8 rounded-lg flex items-center justify-center bg-white\/5 hover:bg-white\/10 text-white\/60 transition-colors disabled:opacity-30 disabled:cursor-not-allowed border border-white\/5"/g,
  'className="w-8 h-8 rounded-lg flex items-center justify-center bg-girgit-surface hover:bg-girgit-surface-2 text-girgit-text transition-colors disabled:opacity-30 disabled:cursor-not-allowed border border-girgit-border focus:outline-none focus:border-girgit-accent"'
);
content = content.replace(
  /className="w-8 h-8 flex items-center justify-center bg-white\/5 hover:bg-white\/10 text-white\/60 transition-colors disabled:opacity-30 disabled:cursor-not-allowed border border-white\/5"/g,
  'className="w-8 h-8 flex items-center justify-center bg-girgit-surface hover:bg-girgit-surface-2 text-girgit-text transition-colors disabled:opacity-30 disabled:cursor-not-allowed border border-girgit-border focus:outline-none focus:border-girgit-accent"'
);
content = content.replace(
  /className="w-12 text-center font-bold text-base text-white focus:outline-none bg-transparent"/g,
  'className="w-12 text-center font-bold text-base text-white focus:outline-none bg-transparent focus:ring-1 focus:ring-girgit-accent rounded"'
);

// Discussion row GREEN glow removal
content = content.replace(
  /className="flex items-center justify-between p-4 rounded-xl border border-green-500\/30 bg-green-500\/5 shadow-\[0_0_20px_rgba\(34,197,94,0.1\)\]"/g,
  'className="flex items-center justify-between p-4 rounded-xl border border-girgit-border bg-girgit-surface"'
);


// 9. CTA "CREATE ROOM +"
content = content.replace(
  /style=\{\{\n\s*background: 'linear-gradient\(135deg, var\(--girgit-muted, #594D99\), var\(--girgit-accent, #BCA6FF\)\)',\n\s*boxShadow: '0 0 30px var\(--girgit-accent-glow, rgba\(188,166,255,0.35\)\), inset 0 1px 0 rgba\(255,255,255,0.15\)'\n\s*\}\}\n\s*>/,
  `style={{
                    background: 'linear-gradient(135deg, var(--girgit-muted, #594D99), var(--girgit-accent, #BCA6FF))',
                    boxShadow: '0 0 30px var(--girgit-accent-glow, rgba(188,166,255,0.35)), inset 0 1px 0 rgba(255,255,255,0.15)',
                    color: 'var(--girgit-on-accent, #0F1340)'
                  }}
                >`
);
// Loading state is just adding a spinner, let's see if there's an isLoading variable
// Wait, the button just says "Update Room" or "Create Room". We can skip loading state if it doesn't exist, but hover glow is already there.

fs.writeFileSync('client/src/modern-girgit/ModernGirgitLobbyModal.tsx', content);
