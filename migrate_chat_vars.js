const fs = require('fs');

let content = fs.readFileSync('client/src/components/ChatPanel.tsx', 'utf8');

// Container
content = content.replace(/bg-white dark:bg-slate-950/, 'bg-[var(--chat-bg-light,theme(colors.white))] dark:bg-[var(--chat-bg-dark,theme(colors.slate.950))]');

// Bottom input area & headers
content = content.replace(/bg-slate-100 dark:bg-slate-900\/80/g, 'bg-[var(--chat-input-bg-light,theme(colors.slate.100))] dark:bg-[var(--chat-input-bg-dark,rgba(15,23,42,0.8))]');
content = content.replace(/border-t border-slate-200 dark:border-slate-700/g, 'border-t border-[var(--chat-border-light,theme(colors.slate.200))] dark:border-[var(--chat-border-dark,theme(colors.slate.700))]');

// System message bubble
content = content.replace(/bg-slate-100 dark:bg-slate-800\/50/g, 'bg-[var(--chat-sys-bg-light,theme(colors.slate.100))] dark:bg-[var(--chat-sys-bg-dark,rgba(30,41,59,0.5))]');

// "My" Message bubble
content = content.replace(/bg-gradient-to-br from-indigo-500 to-blue-600/g, 'bg-gradient-to-br from-[var(--chat-my-from,theme(colors.indigo.500))] to-[var(--chat-my-to,theme(colors.blue.600))]');
content = content.replace(/shadow-\[0_3px_10px_rgba\(99,102,241,0\.25\)\]/g, 'shadow-[var(--chat-my-shadow,0_3px_10px_rgba(99,102,241,0.25))]');
content = content.replace(/text-white rounded-\[20px\]/g, 'text-[var(--chat-my-text,theme(colors.white))] rounded-[20px]');

// "Their" Message bubble
content = content.replace(/bg-white dark:bg-\[\#2A2D35\]/g, 'bg-[var(--chat-their-bg-light,theme(colors.white))] dark:bg-[var(--chat-their-bg-dark,#2A2D35)]');
content = content.replace(/border border-slate-100 dark:border-white\/\[0\.03\]/g, 'border border-[var(--chat-their-border-light,theme(colors.slate.100))] dark:border-[var(--chat-their-border-dark,rgba(255,255,255,0.03))]');
content = content.replace(/text-slate-900 dark:text-slate-100/g, 'text-[var(--chat-their-text-light,theme(colors.slate.900))] dark:text-[var(--chat-their-text-dark,theme(colors.slate.100))]');

// Input field
content = content.replace(/bg-white dark:bg-slate-900\/80 border border-slate-300 dark:border-slate-700\/50/g, 'bg-[var(--chat-field-bg-light,theme(colors.white))] dark:bg-[var(--chat-field-bg-dark,rgba(15,23,42,0.8))] border border-[var(--chat-field-border-light,theme(colors.slate.300))] dark:border-[var(--chat-field-border-dark,rgba(51,65,85,0.5))]');
content = content.replace(/focus:border-indigo-500\/50 focus:bg-slate-50 dark:focus:bg-slate-800/g, 'focus:border-[var(--chat-field-focus-border,rgba(99,102,241,0.5))] focus:bg-[var(--chat-field-focus-bg-light,theme(colors.slate.50))] dark:focus:bg-[var(--chat-field-focus-bg-dark,theme(colors.slate.800))]');

// Send button
content = content.replace(/bg-indigo-500\/10/g, 'bg-[var(--chat-btn-bg-light,rgba(99,102,241,0.1))]');
content = content.replace(/text-indigo-500/g, 'text-[var(--chat-btn-text-light,theme(colors.indigo.500))]');
content = content.replace(/hover:bg-indigo-500/g, 'hover:bg-[var(--chat-btn-hover-bg,theme(colors.indigo.500))]');

// Generic text replacements
content = content.replace(/text-slate-500 dark:text-slate-300/g, 'text-[var(--chat-icon-light,theme(colors.slate.500))] dark:text-[var(--chat-icon-dark,theme(colors.slate.300))]');
content = content.replace(/text-slate-500 dark:text-slate-400/g, 'text-[var(--chat-label-light,theme(colors.slate.500))] dark:text-[var(--chat-label-dark,theme(colors.slate.400))]');

fs.writeFileSync('client/src/components/ChatPanel.tsx', content);
