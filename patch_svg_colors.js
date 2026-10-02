const fs = require('fs');

function replaceAll(str, mapObj) {
  const re = new RegExp(Object.keys(mapObj).join("|"), "gi");
  return str.replace(re, function(matched){
    return mapObj[matched.toLowerCase()] || mapObj[matched];
  });
}

// Map purples/magentas to var(--girgit-accent) or var(--girgit-muted)
// Map emeralds/teals to var(--girgit-text) or var(--girgit-surface-2) if we want, but user said "no magenta/pink left anywhere".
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

const files = [
  'client/src/components/GameVersionPicker.tsx',
  'client/src/modern-girgit/phases/VotingPhase.tsx',
  'client/src/modern-girgit/ModernGirgitGame.tsx',
  'client/src/modern-girgit/phases/EliminationPhase.tsx',
  'client/src/modern-girgit/components/GirgitCountdownRing.tsx',
  'client/src/modern-girgit/phases/GameOverPhase.tsx'
];

files.forEach(f => {
  let content = fs.readFileSync(f, 'utf8');
  let newContent = replaceAll(content, colorMap);
  // specific class fix
  newContent = newContent.replace(/bg-indigo-400\/5/g, 'bg-girgit-accent-glow');
  newContent = newContent.replace(/from-purple-500\/40/g, 'from-girgit-accent-glow');
  newContent = newContent.replace(/from-purple-500\/5/g, 'from-girgit-surface-2 opacity-10');
  newContent = newContent.replace(/hover:bg-emerald-400 text-\[\#010608\] text-\[10px\] font-black uppercase tracking-widest shadow-\[0_0_15px_var\(--girgit-accent-glow\)\]/g, 'hover:bg-girgit-accent-glow text-girgit-on-accent text-[10px] font-black uppercase tracking-widest shadow-[0_0_15px_var(--girgit-accent-glow)]'); // Lobby Edit button fix
  
  if (content !== newContent) {
    fs.writeFileSync(f, newContent);
    console.log('Fixed colors in', f);
  }
});
