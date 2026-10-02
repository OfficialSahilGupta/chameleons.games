const fs = require('fs');
let content = fs.readFileSync('client/src/components/ChatPanel.tsx', 'utf8');

content = content.replace(/interface ChatPanelProps \{/, 'interface ChatPanelProps {\n  theme?: "girgit";');
content = content.replace(/export default function ChatPanel\(\{\s*socket,\s*code,\s*disabled = false,\s*players = \[\],\s*currentUsername = '',\s*currentUserId = '' ,\s*eventNamePrefix = 'chat'\}: ChatPanelProps\) \{/, "export default function ChatPanel({ socket, code, disabled = false, players = [], currentUsername = '', currentUserId = '' , eventNamePrefix = 'chat', theme }: ChatPanelProps) {\n  const isGirgit = theme === 'girgit';");

// Now we replace class names with conditional ones.
// We'll use a helper to make it less messy. Or we can just do inline replacements for the major elements.

// Container:
content = content.replace(/className="flex flex-col h-full bg-white dark:bg-slate-950"/, 'className={`flex flex-col h-full ${isGirgit ? "bg-girgit-bg" : "bg-white dark:bg-slate-950"}`}');

// Header (if any): there isn't a header, it's just messages and input.
// Messages container:
content = content.replace(/className="flex-1 overflow-y-auto p-3 space-y-4 scroll-smooth"/, 'className="flex-1 overflow-y-auto p-3 space-y-4 scroll-smooth"');

// System messages
content = content.replace(/className="text-xs text-center text-slate-400 dark:text-slate-500 my-2"/, 'className={`text-xs text-center my-2 ${isGirgit ? "text-girgit-text-muted" : "text-slate-400 dark:text-slate-500"}`}');
content = content.replace(/className="inline-block bg-slate-100 dark:bg-slate-800\/50 rounded-full px-3 py-1 font-medium"/, 'className={`inline-block rounded-full px-3 py-1 font-medium ${isGirgit ? "bg-girgit-surface-2 text-girgit-text-muted border border-girgit-border" : "bg-slate-100 dark:bg-slate-800/50"}`}');

// Message bubbles
content = content.replace(/className={`max-w-\[85%\] group relative \${/, 'className={`max-w-[85%] group relative ${');
content = content.replace(/isMe\s*\?\s*'bg-gradient-to-br from-indigo-500 to-blue-600 text-white rounded-\[20px\] rounded-br-sm dark:shadow-none shadow-\[0_3px_10px_rgba\(99,102,241,0\.25\)\]'\s*:\s*'bg-white dark:bg-\[\#2A2D35\] border border-slate-100 dark:border-white\/\[0\.03\] text-slate-900 dark:text-slate-100 rounded-\[20px\] rounded-bl-sm shadow-sm'/g, `isMe ? (isGirgit ? 'bg-girgit-accent text-girgit-on-accent rounded-[20px] rounded-br-sm shadow-[0_0_15px_var(--girgit-accent-glow)]' : 'bg-gradient-to-br from-indigo-500 to-blue-600 text-white rounded-[20px] rounded-br-sm dark:shadow-none shadow-[0_3px_10px_rgba(99,102,241,0.25)]') : (isGirgit ? 'bg-girgit-surface border border-girgit-border text-girgit-text rounded-[20px] rounded-bl-sm' : 'bg-white dark:bg-[#2A2D35] border border-slate-100 dark:border-white/[0.03] text-slate-900 dark:text-slate-100 rounded-[20px] rounded-bl-sm shadow-sm')`);

// Message text username
content = content.replace(/className="text-\[10px\] font-bold text-slate-500 dark:text-slate-400 mb-1 ml-1"/g, 'className={`text-[10px] font-bold mb-1 ml-1 ${isGirgit ? "text-girgit-text-muted" : "text-slate-500 dark:text-slate-400"}`}');

// Reply button / React button wrapper
content = content.replace(/className="w-6 h-6 rounded-full bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 flex items-center justify-center transition-colors shadow-sm"/g, 'className={`w-6 h-6 rounded-full flex items-center justify-center transition-colors shadow-sm ${isGirgit ? "bg-girgit-surface-2 hover:bg-girgit-muted border border-girgit-border text-girgit-text" : "bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600"}`}');
content = content.replace(/className="w-6 h-6 rounded-full bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 flex items-center justify-center transition-colors text-sm leading-none shadow-sm"/g, 'className={`w-6 h-6 rounded-full flex items-center justify-center transition-colors text-sm leading-none shadow-sm ${isGirgit ? "bg-girgit-surface-2 hover:bg-girgit-muted border border-girgit-border" : "bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600"}`}');

// React picker popup
content = content.replace(/bg-white dark:bg-slate-800 border border-slate-200 dark:border-white\/10 rounded-2xl/g, '${isGirgit ? "bg-girgit-surface border-girgit-border" : "bg-white dark:bg-slate-800 border-slate-200 dark:border-white/10"} border rounded-2xl');
content = content.replace(/hover:bg-slate-100 dark:hover:bg-slate-700/g, '${isGirgit ? "hover:bg-girgit-surface-2" : "hover:bg-slate-100 dark:hover:bg-slate-700"}');

// Reaction pill
content = content.replace(/hasMyReaction\s*\?\s*'bg-indigo-100 dark:bg-indigo-900\/30 border-indigo-400 dark:border-indigo-500 text-indigo-700 dark:text-indigo-300'\s*:\s*'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-indigo-400'/g, `hasMyReaction ? (isGirgit ? 'bg-girgit-surface-2 border-girgit-accent text-white shadow-[0_0_10px_var(--girgit-accent-glow)]' : 'bg-indigo-100 dark:bg-indigo-900/30 border-indigo-400 dark:border-indigo-500 text-indigo-700 dark:text-indigo-300') : (isGirgit ? 'bg-girgit-surface border-girgit-border text-girgit-text-muted hover:border-girgit-accent hover:text-white' : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-indigo-400')`);

// Input area container
content = content.replace(/className="bg-slate-100 dark:bg-slate-900\/80 border-t border-slate-200 dark:border-slate-700 shrink-0 flex flex-col p-2 md:p-4 shadow-\[0_-10px_30px_rgba\(0,0,0,0\.3\)\] z-30 relative"/, 'className={`shrink-0 flex flex-col p-2 md:p-4 shadow-[0_-10px_30px_rgba(0,0,0,0.3)] z-30 relative border-t ${isGirgit ? "bg-girgit-surface border-girgit-border" : "bg-slate-100 dark:bg-slate-900/80 border-slate-200 dark:border-slate-700"}`}');

// Mention popup
content = content.replace(/bg-slate-100 dark:bg-slate-800 border border-indigo-500\/30/g, '${isGirgit ? "bg-girgit-surface border-girgit-border" : "bg-slate-100 dark:bg-slate-800 border-indigo-500/30"} border');
content = content.replace(/text-indigo-400 uppercase bg-white dark:bg-slate-900\/50/g, 'uppercase ${isGirgit ? "text-girgit-accent bg-girgit-surface-2" : "text-indigo-400 bg-white dark:bg-slate-900/50"}');
content = content.replace(/hover:bg-indigo-500\/20 text-slate-900 dark:text-white font-bold transition-colors border-t border-slate-200 dark:border-slate-700/g, 'font-bold transition-colors border-t ${isGirgit ? "hover:bg-girgit-surface-2 text-girgit-text border-girgit-border" : "hover:bg-indigo-500/20 text-slate-900 dark:text-white border-slate-200 dark:border-slate-700"}');

// ReplyTo box
content = content.replace(/bg-slate-100 dark:bg-slate-800\/90 rounded-lg px-4 py-3 flex justify-between items-center text-xs border border-indigo-500\/30 mb-3 shadow-lg/g, '${isGirgit ? "bg-girgit-surface border-girgit-border" : "bg-slate-100 dark:bg-slate-800/90 border-indigo-500/30"} rounded-lg px-4 py-3 flex justify-between items-center text-xs border mb-3 shadow-lg');
content = content.replace(/text-indigo-400 font-black mr-2 uppercase tracking-widest text-\[10px\]/g, 'font-black mr-2 uppercase tracking-widest text-[10px] ${isGirgit ? "text-girgit-accent" : "text-indigo-400"}');

// Input field
content = content.replace(/className="w-full bg-white dark:bg-slate-900\/80 border border-slate-300 dark:border-slate-700\/50 rounded-xl pl-5 pr-14 py-4 text-\[15px\] focus:outline-none focus:border-indigo-500\/50 focus:bg-slate-50 dark:focus:bg-slate-800 transition-all disabled:opacity-50 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-gray-500 shadow-inner font-medium"/, 'className={`w-full border rounded-xl pl-5 pr-14 py-4 text-[15px] focus:outline-none transition-all disabled:opacity-50 shadow-inner font-medium ${isGirgit ? "bg-girgit-bg border-girgit-border text-girgit-text focus:border-girgit-accent focus:bg-girgit-surface-2 placeholder-girgit-text-muted" : "bg-white dark:bg-slate-900/80 border-slate-300 dark:border-slate-700/50 focus:border-indigo-500/50 focus:bg-slate-50 dark:focus:bg-slate-800 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-gray-500"}`}');

// Send button
content = content.replace(/className="absolute right-3 top-1\/2 -translate-y-1\/2 p-2 bg-indigo-500\/10 rounded-lg text-indigo-500 hover:bg-indigo-500 hover:text-slate-900 dark:text-white disabled:bg-transparent disabled:text-slate-600 transition-all"/, 'className={`absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-lg transition-all ${isGirgit ? "text-girgit-accent hover:bg-girgit-accent hover:text-girgit-on-accent disabled:text-girgit-muted" : "bg-indigo-500/10 text-indigo-500 hover:bg-indigo-500 hover:text-slate-900 dark:text-white disabled:bg-transparent disabled:text-slate-600"}`}');

fs.writeFileSync('client/src/components/ChatPanel.tsx', content);
console.log('ChatPanel patched');
