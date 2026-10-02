const fs = require('fs');
let content = fs.readFileSync('client/src/components/ChatPanel.tsx', 'utf8');

const replacements = [
  ['bg-white dark:bg-slate-950', 'bg-[var(--chat-bg,theme(colors.white))] dark:bg-[var(--chat-bg,theme(colors.slate.950))]'],
  ['bg-slate-100 dark:bg-slate-900/80', 'bg-[var(--chat-surface,theme(colors.slate.100))] dark:bg-[var(--chat-surface,rgba(15,23,42,0.8))]'],
  ['border-slate-200 dark:border-slate-700', 'border-[var(--chat-border,theme(colors.slate.200))] dark:border-[var(--chat-border,theme(colors.slate.700))]'],
  ['bg-slate-100 dark:bg-slate-800/50', 'bg-[var(--chat-surface-2,theme(colors.slate.100))] dark:bg-[var(--chat-surface-2,rgba(30,41,59,0.5))]'],
  ['bg-white dark:bg-[#2A2D35]', 'bg-[var(--chat-bubble-them-bg,theme(colors.white))] dark:bg-[var(--chat-bubble-them-bg,#2A2D35)]'],
  ['border-slate-100 dark:border-white/[0.03]', 'border-[var(--chat-bubble-them-border,theme(colors.slate.100))] dark:border-[var(--chat-bubble-them-border,rgba(255,255,255,0.03))]'],
  ['text-slate-900 dark:text-slate-100', 'text-[var(--chat-bubble-them-text,theme(colors.slate.900))] dark:text-[var(--chat-bubble-them-text,theme(colors.slate.100))]'],
  ['from-indigo-500 to-blue-600', 'from-[var(--chat-bubble-me-from,theme(colors.indigo.500))] to-[var(--chat-bubble-me-to,theme(colors.blue.600))]'],
  ['shadow-[0_3px_10px_rgba(99,102,241,0.25)]', 'shadow-[var(--chat-bubble-me-shadow,0_3px_10px_rgba(99,102,241,0.25))]'],
  ['text-white rounded-[20px]', 'text-[var(--chat-bubble-me-text,theme(colors.white))] rounded-[20px]'],
  ['bg-slate-100 dark:bg-slate-700', 'bg-[var(--chat-btn,theme(colors.slate.100))] dark:bg-[var(--chat-btn,theme(colors.slate.700))]'],
  ['hover:bg-slate-200 dark:hover:bg-slate-600', 'hover:bg-[var(--chat-btn-hover,theme(colors.slate.200))] dark:hover:bg-[var(--chat-btn-hover,theme(colors.slate.600))]'],
  ['text-slate-500 dark:text-slate-300', 'text-[var(--chat-icon,theme(colors.slate.500))] dark:text-[var(--chat-icon,theme(colors.slate.300))]'],
  ['bg-white dark:bg-slate-800', 'bg-[var(--chat-menu-bg,theme(colors.white))] dark:bg-[var(--chat-menu-bg,theme(colors.slate.800))]'],
  ['border-slate-200 dark:border-white/10', 'border-[var(--chat-menu-border,theme(colors.slate.200))] dark:border-[var(--chat-menu-border,rgba(255,255,255,0.1))]'],
  ['bg-indigo-100 dark:bg-indigo-900/30', 'bg-[var(--chat-pill-active-bg,theme(colors.indigo.100))] dark:bg-[var(--chat-pill-active-bg,rgba(49,46,129,0.3))]'],
  ['border-indigo-400 dark:border-indigo-500', 'border-[var(--chat-pill-active-border,theme(colors.indigo.400))] dark:border-[var(--chat-pill-active-border,theme(colors.indigo.500))]'],
  ['text-indigo-700 dark:text-indigo-300', 'text-[var(--chat-pill-active-text,theme(colors.indigo.700))] dark:text-[var(--chat-pill-active-text,theme(colors.indigo.300))]'],
  ['bg-slate-100 dark:bg-slate-800', 'bg-[var(--chat-pill-bg,theme(colors.slate.100))] dark:bg-[var(--chat-pill-bg,theme(colors.slate.800))]'],
  ['text-slate-600 dark:text-slate-300', 'text-[var(--chat-pill-text,theme(colors.slate.600))] dark:text-[var(--chat-pill-text,theme(colors.slate.300))]'],
  ['hover:border-indigo-400', 'hover:border-[var(--chat-accent,theme(colors.indigo.400))]'],
  ['bg-indigo-500/10', 'bg-[var(--chat-send-bg,rgba(99,102,241,0.1))]'],
  ['text-indigo-500', 'text-[var(--chat-accent,theme(colors.indigo.500))]'],
  ['hover:bg-indigo-500', 'hover:bg-[var(--chat-accent,theme(colors.indigo.500))]'],
  ['text-slate-400 dark:text-slate-500', 'text-[var(--chat-text-muted,theme(colors.slate.400))] dark:text-[var(--chat-text-muted,theme(colors.slate.500))]'],
  ['text-slate-500 dark:text-slate-400', 'text-[var(--chat-text-muted,theme(colors.slate.500))] dark:text-[var(--chat-text-muted,theme(colors.slate.400))]'],
  ['bg-white dark:bg-slate-900/80', 'bg-[var(--chat-field-bg,theme(colors.white))] dark:bg-[var(--chat-field-bg,rgba(15,23,42,0.8))]'],
  ['border-slate-300 dark:border-slate-700/50', 'border-[var(--chat-field-border,theme(colors.slate.300))] dark:border-[var(--chat-field-border,rgba(51,65,85,0.5))]'],
  ['focus:border-indigo-500/50', 'focus:border-[var(--chat-accent-soft,rgba(99,102,241,0.5))]'],
  ['focus:bg-slate-50 dark:focus:bg-slate-800', 'focus:bg-[var(--chat-field-focus,theme(colors.slate.50))] dark:focus:bg-[var(--chat-field-focus,theme(colors.slate.800))]'],
  ['hover:bg-indigo-500/20', 'hover:bg-[var(--chat-accent-soft,rgba(99,102,241,0.2))]'],
  ['bg-slate-100 dark:bg-slate-800/90', 'bg-[var(--chat-reply-bg,theme(colors.slate.100))] dark:bg-[var(--chat-reply-bg,rgba(30,41,59,0.9))]'],
  ['border-indigo-500/30', 'border-[var(--chat-accent-soft,rgba(99,102,241,0.3))]'],
  ['text-slate-700 dark:text-gray-300', 'text-[var(--chat-text,theme(colors.slate.700))] dark:text-[var(--chat-text,theme(colors.gray.300))]'],
  ['text-indigo-400', 'text-[var(--chat-accent,theme(colors.indigo.400))]'],
  ['bg-white dark:bg-slate-900/50', 'bg-[var(--chat-bg,theme(colors.white))] dark:bg-[var(--chat-bg,rgba(15,23,42,0.5))]'],
  ['text-slate-900 dark:text-white', 'text-[var(--chat-text,theme(colors.slate.900))] dark:text-[var(--chat-text,theme(colors.white))]'],
];

replacements.forEach(([find, replace]) => {
  // Global replace but be careful not to double replace if string is part of another. 
  // It's a simple list so we should be ok.
  content = content.split(find).join(replace);
});

fs.writeFileSync('client/src/components/ChatPanel.tsx', content);
