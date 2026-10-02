const fs = require('fs');
const glob = require('fs').readdirSync;
const path = require('path');

const fallbacks = {
  '--girgit-bg': '#0F1340',
  '--girgit-surface': '#1B1B59',
  '--girgit-surface-2': '#282366',
  '--girgit-muted': '#594D99',
  '--girgit-accent': '#BCA6FF',
  '--girgit-on-accent': '#0F1340',
  '--girgit-text': '#F8F8F8',
  '--girgit-text-muted': 'rgba(188,166,255,0.65)',
  '--girgit-accent-soft': 'rgba(188,166,255,0.15)',
  '--girgit-accent-glow': 'rgba(188,166,255,0.35)',
  '--girgit-border': 'rgba(89,77,153,0.55)'
};

function processFile(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');
  let original = content;

  // For every var(--girgit-NAME), replace with var(--girgit-NAME, FALLBACK)
  // But be careful not to replace var(--girgit-NAME, SOMETHING) if it already has a fallback
  // Regex: var\(--girgit-[a-zA-Z0-9-]+\)
  
  content = content.replace(/var\((--girgit-[a-zA-Z0-9-]+)\)/g, (match, p1) => {
    if (fallbacks[p1]) {
      return `var(${p1}, ${fallbacks[p1]})`;
    }
    return match;
  });

  if (content !== original) {
    fs.writeFileSync(filePath, content);
    console.log('Added fallbacks to', filePath);
  }
}

function walkDir(dir) {
  fs.readdirSync(dir).forEach(f => {
    let dirPath = path.join(dir, f);
    let isDirectory = fs.statSync(dirPath).isDirectory();
    if (isDirectory) {
      walkDir(dirPath);
    } else if (dirPath.endsWith('.tsx') || dirPath.endsWith('.ts')) {
      processFile(dirPath);
    }
  });
}

walkDir('client/src/modern-girgit');
walkDir('client/src/components');
