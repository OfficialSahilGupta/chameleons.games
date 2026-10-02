const fs = require('fs');

let content = fs.readFileSync('client/src/components/GameVersionPicker.tsx', 'utf8');

// 1. Add createPortal import
if (!content.includes('createPortal')) {
  content = content.replace(/import \{ ([^}]+) \} from 'react';/, "import { $1 } from 'react';\nimport { createPortal } from 'react-dom';");
}

// 2. Lock body scroll and use createPortal
content = content.replace(
  /document\.addEventListener\('keydown', handleKey\);\n\s*return \(\) => document\.removeEventListener\('keydown', handleKey\);\n\s*\}, \[isOpen, onClose\]\);/,
  `document.addEventListener('keydown', handleKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
      document.removeEventListener('keydown', handleKey);
    };
  }, [isOpen, onClose]);`
);

content = content.replace(
  /return \(\n\s*<div\n\s*className="fixed inset-0 z-\[120\] flex flex-col"\n\s*role="dialog"\n\s*aria-modal="true"\n\s*aria-label="Select Game Version"\n\s*>/,
  `return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex flex-col bg-[#05060f]"
      role="dialog"
      aria-modal="true"
      aria-label="Select Game Version"
    >`
);

// End portal
content = content.replace(
  /<\/footer>\n\s*<\/div>\n\s*\);\n\}/,
  `</footer>\n    </div>,\n    document.body\n  );\n}`
);

// 3. Remove the transparent container background bg-[#020408]
content = content.replace(
  /\{\/\* ── CINEMATIC FULL-SCREEN BACKGROUND ── \*\/\}\n\s*<div className="absolute inset-0 bg-\[#020408\]" \/>/,
  `{/* ── CINEMATIC FULL-SCREEN BACKGROUND ── */}`
);

// 4. Header padding
content = content.replace(
  /<header className="relative z-20 flex items-center justify-between px-6 sm:px-10 py-5 shrink-0">/,
  `<header className="relative z-20 flex items-center justify-between px-6 sm:px-10 py-5 pt-8 md:pt-12 shrink-0">`
);

// 5. Classic Half background (make it completely opaque by removing /opacity)
// from-emerald-950/60 via-slate-950 to-slate-950 -> from-emerald-950 via-slate-950 to-slate-950
content = content.replace(
  /bg-gradient-to-br from-emerald-950\/60 via-slate-950 to-slate-950 transition-all duration-500 group-hover:from-emerald-950\/80/,
  `bg-gradient-to-br from-emerald-950 via-[#05060f] to-[#05060f] transition-all duration-500 group-hover:from-emerald-900`
);

// 6. Modern Half background (solid #0F1340 base with a soft radial glow from #282366 / #594D99 on top)
// Currently it is: bg-gradient-to-bl from-[var(--girgit-surface,#1B1B59)] via-[var(--girgit-bg,#0F1340)] to-[var(--girgit-bg,#0F1340)] transition-all duration-500 group-hover:from-[var(--girgit-surface-2,#282366)]
content = content.replace(
  /bg-gradient-to-bl from-\[var\(--girgit-surface,#1B1B59\)\] via-\[var\(--girgit-bg,#0F1340\)\] to-\[var\(--girgit-bg,#0F1340\)\] transition-all duration-500 group-hover:from-\[var\(--girgit-surface-2,#282366\)\]/,
  `bg-[var(--girgit-bg,#0F1340)] transition-all duration-500`
);

// Add the radial glow using style
// Wait, I can just inject a new div for the radial glow in Modern Half.
content = content.replace(
  /\{\/\* Panel bg \*\/\}\n\s*<div className="absolute inset-0 bg-\[var\(--girgit-bg,#0F1340\)\] transition-all duration-500" \/>/,
  `{/* Panel bg */}
          <div className="absolute inset-0 bg-[var(--girgit-bg,#0F1340)] transition-all duration-500" />
          <div className="absolute inset-0 transition-all duration-500 pointer-events-none" style={{ background: 'radial-gradient(circle at center, var(--girgit-surface-2,#282366) 0%, transparent 70%), radial-gradient(circle at top right, var(--girgit-muted,#594D99) 0%, transparent 60%)' }} />`
);

// 7. Confine illustration: (overflow hidden on the card, fixed aspect-ratio box)
// Classic Illustration
content = content.replace(
  /\{\/\* ── ILLUSTRATION ── \*\/\}\n\s*<div className="relative z-10 flex-1 flex items-center justify-center px-8 py-2 w-full max-w-md mx-auto">/,
  `{/* ── ILLUSTRATION ── */}
          <div className="relative z-10 flex-1 flex items-center justify-center px-8 py-2 w-full max-w-md mx-auto overflow-hidden">`
);

// Modern Illustration
content = content.replace(
  /\{\/\* ── ILLUSTRATION ── \*\/\}\n\s*<div className="relative z-10 flex-1 flex items-center justify-center px-8 py-2 w-full max-w-md mx-auto">\n\s*\{\/\* Scan line effect \*\/\}/,
  `{/* ── ILLUSTRATION ── */}
          <div className="relative z-10 flex-1 flex items-center justify-center px-8 py-2 w-full max-w-md mx-auto overflow-hidden">
            {/* Scan line effect */}`
);

fs.writeFileSync('client/src/components/GameVersionPicker.tsx', content);
