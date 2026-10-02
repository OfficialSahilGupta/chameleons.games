const fs = require('fs');
let css = fs.readFileSync('client/src/index.css', 'utf8');

// Insert at the end of the [data-theme="girgit"] block:
const overrides = `
  accent-color: var(--girgit-accent);
  --accent: var(--girgit-accent);
  --primary: var(--girgit-accent);
  --ring: var(--girgit-accent);
  --glow: var(--girgit-accent-glow);
`;

css = css.replace(/(--chat-bubble-them-border: var\(--girgit-border\);)/, '$1\n' + overrides);

// Add global pseudo-element overrides for data-theme
const pseudoOverrides = `
[data-theme="girgit"] ::selection {
  background: var(--girgit-accent-glow);
  color: var(--girgit-text);
}
[data-theme="girgit"] *::selection {
  background: var(--girgit-accent-glow);
  color: var(--girgit-text);
}
[data-theme="girgit"] ::-webkit-scrollbar-track {
  background: transparent;
}
[data-theme="girgit"] ::-webkit-scrollbar-thumb {
  background: var(--girgit-muted);
}
[data-theme="girgit"] ::-webkit-scrollbar-thumb:hover {
  background: var(--girgit-accent);
}
`;

css = css + '\n' + pseudoOverrides;

fs.writeFileSync('client/src/index.css', css);
