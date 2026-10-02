const fs = require('fs');
const path = require('path');

const DIRECTORIES = [
  'client/src/modern-girgit',
  'client/src/components'
];

function processFile(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');
  let original = content;

  // Add data-theme="girgit" to root wrappers. We'll do this manually for the components.

  // Tailwind class replacements:
  content = content.replace(/bg-purple-500\/(\d+)/g, 'bg-girgit-surface-2 opacity-$1');
  content = content.replace(/bg-fuchsia-400\/(\d+)/g, 'bg-girgit-accent-glow opacity-$1');
  content = content.replace(/bg-emerald-500\/(\d+)/g, 'bg-girgit-surface-2 opacity-$1');
  content = content.replace(/bg-emerald-600\/(\d+)/g, 'bg-girgit-surface-2 opacity-$1');
  
  content = content.replace(/bg-emerald-500/g, 'bg-girgit-accent');
  content = content.replace(/bg-emerald-600/g, 'bg-girgit-accent hover:bg-girgit-accent-glow');
  content = content.replace(/text-emerald-300/g, 'text-girgit-text');
  content = content.replace(/text-emerald-400/g, 'text-girgit-accent');
  content = content.replace(/text-emerald-500/g, 'text-girgit-accent');
  
  content = content.replace(/border-emerald-500\/\d+/g, 'border-girgit-border');
  content = content.replace(/border-emerald-500/g, 'border-girgit-accent');

  content = content.replace(/bg-\[\#020b0e\]/g, 'bg-girgit-bg');
  content = content.replace(/bg-\[\#020408\]/g, 'bg-girgit-bg');
  content = content.replace(/bg-\[\#05060f\]/g, 'bg-girgit-bg');
  
  // Hardcoded hex/rgb
  content = content.replace(/color:\s*['"]#(c084fc|f0abfc|e9d5ff|4ade80)['"]/gi, 'color: "var(--girgit-accent)"');
  content = content.replace(/background:\s*['"]rgba\(5,6,15,0\.95\)['"]/gi, 'background: "var(--girgit-surface)"');
  content = content.replace(/background:\s*['"]rgba\(5,6,15,0\.9\)['"]/gi, 'background: "var(--girgit-surface)"');
  content = content.replace(/borderColor:\s*['"]rgba\(16,185,129,0\.(15|12)\)['"]/gi, 'borderColor: "var(--girgit-border)"');
  content = content.replace(/borderColor:\s*['"]rgba\(16,185,129,0\.25\)['"]/gi, 'borderColor: "var(--girgit-border)"');
  
  content = content.replace(/rgba\(16,185,129,1\)/g, 'var(--girgit-muted)');
  
  // Gradients
  content = content.replace(/linear-gradient\(135deg,\s*#10b981,\s*#06b6d4\)/g, 'linear-gradient(135deg, var(--girgit-muted), var(--girgit-accent))');
  content = content.replace(/linear-gradient\(135deg,\s*#4c1d95\s*0%,\s*#be185d\s*100%\)/g, 'linear-gradient(135deg, var(--girgit-surface), var(--girgit-accent))');
  
  // Box shadows with emerald
  content = content.replace(/rgba\(16,185,129,0\.4\)/g, 'var(--girgit-accent-glow)');

  // Purple gradients in GameVersionPicker and ModernGirgitPreview
  content = content.replace(/from-purple-950\/60 via-slate-950 to-slate-950/g, 'from-girgit-surface via-girgit-bg to-girgit-bg');
  content = content.replace(/group-hover:from-purple-950\/80/g, 'group-hover:from-girgit-surface-2');
  content = content.replace(/from-fuchsia-400 via-purple-400 to-indigo-400/g, 'from-girgit-muted to-girgit-accent');
  content = content.replace(/from-emerald-400 via-teal-300 to-purple-400/g, 'from-girgit-muted to-girgit-accent');
  
  content = content.replace(/bg-purple-500\/15/g, 'bg-girgit-surface-2');
  content = content.replace(/border-purple-500\/30/g, 'border-girgit-border');
  content = content.replace(/bg-purple-400/g, 'bg-girgit-accent');
  content = content.replace(/text-purple-300/g, 'text-girgit-accent');
  content = content.replace(/text-purple-400\/80/g, 'text-girgit-text-muted');
  content = content.replace(/text-purple-200/g, 'text-girgit-text');
  content = content.replace(/border-purple-500\/40/g, 'border-girgit-border');
  content = content.replace(/group-hover:border-purple-400\/70/g, 'group-hover:border-girgit-accent-soft');
  
  if (content !== original) {
    fs.writeFileSync(filePath, content);
    console.log('Patched', filePath);
  }
}

function walk(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      walk(fullPath);
    } else if (fullPath.endsWith('.tsx') || fullPath.endsWith('.ts')) {
      if (fullPath.includes('ModernGirgit') || fullPath.includes('Girgit') || fullPath.includes('Phase') || fullPath.includes('GameVersionPicker')) {
        processFile(fullPath);
      }
    }
  }
}

DIRECTORIES.forEach(walk);
