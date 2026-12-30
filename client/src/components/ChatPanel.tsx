import React, { useState, useEffect, useRef } from 'react';
import { Socket } from 'socket.io-client';

interface ChatMessage {
  _id: string;
  roomCode?: string;
  userId: string;
  username: string;
  text: string;
  timestamp: string;
  type?: 'user' | 'system';
  replyTo?: {
    messageId: string;
    username: string;
    text: string;
  };
  reactions?: {
    emoji: string;
    userIds: string[];
  }[];
}

interface ChatPanelProps {
  socket: Socket | null;
  code: string;
  disabled?: boolean;
  players?: string[]; // Array of player usernames
  currentUsername?: string;
  currentUserId?: string;
  eventNamePrefix?: string;
  title?: string;
}

const COMMON_EMOJIS = ['👍', '😂', '🔥', '👀', '💯'];

export default function ChatPanel({ socket, code, disabled = false, players = [], currentUsername = '', currentUserId = '' , eventNamePrefix = 'chat', title}: ChatPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
  const [activeReactId, setActiveReactId] = useState<string | null>(null);
  
  // Mention search state
  const [mentionSearch, setMentionSearch] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!socket || !code) return;

    // Clear old messages immediately when room changes
    setMessages([]);
    setReplyTo(null);

    // Fetch history for the current room
    socket.emit(`${eventNamePrefix}:history`, { code }, (response: any) => {
      if (response && response.success) {
        setMessages(response.history);
        scrollToBottom();
      }
    });

    const handleMessage = (msg: ChatMessage) => {
      // Only accept messages for the room we're currently in
      if (msg.roomCode && msg.roomCode !== code) return;
      setMessages(prev => [...prev, msg]);
      scrollToBottom();
    };

    const handleReactionUpdated = (data: { _id: string; messageId: string; reactions: any[]; roomCode?: string }) => {
      if (data.roomCode && data.roomCode !== code) return;
      setMessages(prev => prev.map(m =>
        (m._id === data._id || m._id === data.messageId)
          ? { ...m, reactions: data.reactions }
          : m
      ));
    };

    socket.on(`${eventNamePrefix}:message`, handleMessage);
    socket.on(`${eventNamePrefix}:reactionUpdated`, handleReactionUpdated);

    return () => {
      socket.off(`${eventNamePrefix}:message`, handleMessage);
      socket.off(`${eventNamePrefix}:reactionUpdated`, handleReactionUpdated);
    };
  }, [socket, code]);

  const scrollToBottom = () => {
    if (scrollRef.current) {
      setTimeout(() => {
        scrollRef.current!.scrollTo({
          top: scrollRef.current!.scrollHeight,
          behavior: 'auto'
        });
      }, 50);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setInputText(val);
    
    // Check for @mention trigger at current cursor position
    const cursor = e.target.selectionStart || val.length;
    const textBeforeCursor = val.slice(0, cursor);
    const match = textBeforeCursor.match(/@([a-zA-Z0-9_]*)$/);
    
    if (match) {
      setMentionSearch(match[1].toLowerCase());
    } else {
      setMentionSearch(null);
    }
  };

  const handleMentionSelect = (username: string) => {
    if (!inputRef.current) return;
    const cursor = inputRef.current.selectionStart || inputText.length;
    const textBeforeCursor = inputText.slice(0, cursor);
    const textAfterCursor = inputText.slice(cursor);
    
    const newTextBefore = textBeforeCursor.replace(/@([a-zA-Z0-9_]*)$/, `@${username} `);
    
    setInputText(newTextBefore + textAfterCursor);
    setMentionSearch(null);
    inputRef.current.focus();
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || !socket || disabled) return;

    const payload: any = { code, text: inputText.trim() };
    if (replyTo) {
      payload.replyTo = replyTo._id;  // server destructures { code, text, replyTo }
    }

    socket.emit(`${eventNamePrefix}:send`, payload);
    setInputText('');
    setReplyTo(null);
    setMentionSearch(null);
  };

  const handleReplyClick = (msg: ChatMessage) => {
    setReplyTo(msg);
    inputRef.current?.focus();
  };

  const handleReact = (msgId: string, emoji: string) => {
    if (!socket || disabled) return;
    socket.emit(`${eventNamePrefix}:react`, { code, messageId: msgId, emoji });
  };

  const renderTextWithMentions = (text: string) => {
    if (!players || players.length === 0) return <span>{text}</span>;

    const escapedPlayers = [...players]
      .filter(Boolean)
      .sort((a, b) => b.length - a.length) // Match longer names first
      .map(p => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
      
    const regex = new RegExp(`(@(?:${escapedPlayers.join('|')}))`, 'gi');
    const parts = text.split(regex);
    
    return parts.map((part, i) => {
      if (part.startsWith('@') && part.length > 1) {
        const name = part.substring(1).toLowerCase();
        const isMe = currentUsername?.toLowerCase() === name;
        const isPlayer = players.some(p => p.toLowerCase() === name);
        
        if (isMe) {
          return <span key={i} className="text-[var(--chat-accent,theme(colors.indigo.400))] font-black bg-[var(--chat-accent-soft,rgba(99,102,241,0.25))] px-1.5 py-0.5 rounded shadow-[0_0_8px_var(--glow,rgba(99,102,241,0.2))]">{part}</span>;
        } else if (isPlayer) {
          return <span key={i} className="text-sky-400 font-black bg-sky-900/40 px-1.5 py-0.5 rounded shadow-[0_0_8px_rgba(56,189,248,0.2)]">{part}</span>;
        }
      }
      return <span key={i}>{part}</span>;
    });
  };

  const chatMessages = messages.filter(m => m.type !== 'system');
  
  // Filter for autocomplete
  const mentionCandidates = mentionSearch !== null 
    ? players.filter(p => p && p.toLowerCase().includes(mentionSearch)).slice(0, 5)
    : [];

  return (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900 md:bg-white md:dark:bg-slate-900/60 rounded-2xl overflow-hidden md:backdrop-blur-xl border border-[var(--chat-border,theme(colors.slate.200))] dark:border-[var(--chat-border,theme(colors.slate.700))] relative">
      <div className="bg-[var(--chat-input-bg-light,theme(colors.slate.100))] dark:bg-[var(--chat-input-bg-dark,rgba(15,23,42,0.8))] p-3 md:p-4 border-b border-[var(--chat-border,theme(colors.slate.200))] dark:border-[var(--chat-border,theme(colors.slate.700))] shrink-0 flex items-center justify-between shadow-md z-20">
        <h3 className="font-black text-[var(--chat-text,theme(colors.slate.700))] dark:text-[var(--chat-text,theme(colors.gray.300))] text-sm tracking-widest uppercase flex items-center gap-2">
          <svg className="w-4 h-4 text-[var(--chat-accent,theme(colors.indigo.400))]" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>
          {title || 'Room Comms'}
        </h3>
      </div>
      
      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto overflow-x-hidden p-5 space-y-6 no-scrollbar relative z-10"
        onClick={() => setActiveReactId(null)}
      >
        {chatMessages.length === 0 ? (
          <div className="text-slate-400 dark:text-gray-500 text-xs font-bold tracking-widest uppercase text-center mt-10 opacity-50">No comms established.</div>
        ) : (
          chatMessages.map(msg => {
            const isMe = (currentUserId && msg.userId) 
              ? String(msg.userId) === String(currentUserId) 
              : msg.username === currentUsername;
            const isReactOpen = activeReactId === msg._id;
            return (
              <div key={msg._id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} group mb-4`}>
                <span className={`text-[11px] font-black tracking-widest uppercase mb-1 ${isMe ? 'text-[var(--chat-accent,theme(colors.indigo.400))] dark:text-[var(--chat-accent,theme(colors.indigo.400))]' : 'text-[var(--chat-label-light,theme(colors.slate.500))] dark:text-[var(--chat-label-dark,theme(colors.slate.400))]'}`}>
                  {msg.username}
                </span>

                <div className={`relative flex flex-col ${isMe ? 'items-end' : 'items-start'} max-w-[85%]`}>
                  {msg.replyTo && (
                    <div className={`mb-1 px-3 py-1.5 rounded-xl text-[11px] max-w-full border-l-2 border-[var(--chat-accent,theme(colors.indigo.400))] bg-[var(--chat-accent-soft,rgba(99,102,241,0.12))] text-[var(--chat-pill-text,theme(colors.slate.600))] dark:text-[var(--chat-pill-text,theme(colors.slate.300))] truncate`}>
                      <span className="font-bold text-[var(--chat-accent,theme(colors.indigo.400))] block text-[10px]">@{msg.replyTo.username}</span>
                      {msg.replyTo.text}
                    </div>
                  )}

                  <div className={`relative px-3.5 py-2 text-[15px] leading-relaxed break-words shadow-sm ${
                    isMe 
                      ? 'bg-gradient-to-br from-[var(--chat-my-from,theme(colors.indigo.500))] to-[var(--chat-my-to,theme(colors.blue.600))] text-[var(--chat-my-text,theme(colors.white))] rounded-[20px] rounded-br-sm dark:shadow-none shadow-[var(--chat-my-shadow,0_3px_10px_rgba(99,102,241,0.25))]' 
                      : 'bg-[var(--chat-their-bg-light,theme(colors.white))] dark:bg-[var(--chat-their-bg-dark,#2A2D35)] border border-[var(--chat-their-border-light,theme(colors.slate.100))] dark:border-[var(--chat-their-border-dark,rgba(255,255,255,0.03))] text-[var(--chat-their-text-light,theme(colors.slate.900))] dark:text-[var(--chat-their-text-dark,theme(colors.slate.100))] rounded-[20px] rounded-bl-sm shadow-sm'
                  }`}>
                    <span className="break-words font-medium">
                      {renderTextWithMentions(msg.text)}
                    </span>

                    <div className={`absolute top-1/2 -translate-y-1/2 ${isMe ? 'right-full mr-1' : 'left-full ml-1'} opacity-0 group-hover:opacity-100 flex items-center gap-1 transition-all duration-200 pointer-events-none group-hover:pointer-events-auto`}>
                      <button
                        onClick={(e) => { e.stopPropagation(); handleReplyClick(msg); }}
                        className="w-6 h-6 rounded-full bg-[var(--chat-btn,theme(colors.slate.100))] dark:bg-[var(--chat-btn,theme(colors.slate.700))] hover:bg-[var(--chat-btn-hover,theme(colors.slate.200))] dark:hover:bg-[var(--chat-btn-hover,theme(colors.slate.600))] flex items-center justify-center transition-colors shadow-sm"
                        title="Reply"
                      >
                        <svg className="w-3 h-3 text-[var(--chat-icon-light,theme(colors.slate.500))] dark:text-[var(--chat-icon-dark,theme(colors.slate.300))]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" /></svg>
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); setActiveReactId(isReactOpen ? null : msg._id); }}
                        className="w-6 h-6 rounded-full bg-[var(--chat-btn,theme(colors.slate.100))] dark:bg-[var(--chat-btn,theme(colors.slate.700))] hover:bg-[var(--chat-btn-hover,theme(colors.slate.200))] dark:hover:bg-[var(--chat-btn-hover,theme(colors.slate.600))] flex items-center justify-center transition-colors text-sm leading-none shadow-sm"
                        title="React"
                      >
                        <span className="text-xs">😊</span>
                      </button>
                    </div>

                    {isReactOpen && (
                      <div
                        onClick={e => e.stopPropagation()}
                        className={`absolute bottom-full mb-2 ${isMe ? 'right-0' : 'left-0'} bg-[var(--chat-menu-bg,theme(colors.white))] dark:bg-[var(--chat-menu-bg,theme(colors.slate.800))] border border-[var(--chat-menu-border,theme(colors.slate.200))] dark:border-[var(--chat-menu-border,rgba(255,255,255,0.1))] rounded-2xl shadow-xl px-2 py-1.5 flex gap-1 z-50`}
                      >
                        {COMMON_EMOJIS.map(emoji => (
                          <button
                            key={emoji}
                            onClick={() => { handleReact(msg._id, emoji); setActiveReactId(null); }}
                            className="w-8 h-8 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center justify-center text-lg transition-all hover:scale-125 active:scale-90"
                          >
                            {emoji}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {msg.reactions && msg.reactions.length > 0 && (
                    <div className={`flex flex-wrap gap-1 mt-1 ${isMe ? 'justify-end' : 'justify-start'}`}>
                      {msg.reactions.map(r => {
                        const hasMyReaction = currentUserId ? r.userIds.includes(currentUserId) : false;
                        return (
                          <button
                            key={r.emoji}
                            onClick={(e) => { e.stopPropagation(); handleReact(msg._id, r.emoji); }}
                            className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold border transition-all active:scale-90
                              ${hasMyReaction
                                ? 'bg-[var(--chat-pill-active-bg,theme(colors.indigo.100))] dark:bg-[var(--chat-pill-active-bg,rgba(49,46,129,0.3))] border-[var(--chat-pill-active-border,theme(colors.indigo.400))] dark:border-[var(--chat-pill-active-border,theme(colors.indigo.500))] text-[var(--chat-pill-active-text,theme(colors.indigo.700))] dark:text-[var(--chat-pill-active-text,theme(colors.indigo.300))]'
                                : 'bg-[var(--chat-pill-bg,theme(colors.slate.100))] dark:bg-[var(--chat-pill-bg,theme(colors.slate.800))] border-[var(--chat-border,theme(colors.slate.200))] dark:border-[var(--chat-border,theme(colors.slate.700))] text-[var(--chat-pill-text,theme(colors.slate.600))] dark:text-[var(--chat-pill-text,theme(colors.slate.300))] hover:border-[var(--chat-accent,theme(colors.indigo.400))]'
                              }`}
                          >
                            <span>{r.emoji}</span>
                            <span>{r.userIds.length}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="bg-[var(--chat-input-bg-light,theme(colors.slate.100))] dark:bg-[var(--chat-input-bg-dark,rgba(15,23,42,0.8))] border-t border-[var(--chat-border-light,theme(colors.slate.200))] dark:border-[var(--chat-border-dark,theme(colors.slate.700))] shrink-0 flex flex-col p-2 md:p-4 shadow-[0_-10px_30px_rgba(0,0,0,0.3)] z-30 relative">
        {mentionSearch !== null && mentionCandidates.length > 0 && (
          <div className="absolute bottom-full left-0 w-full p-1 md:p-2 z-50">
            <div className="bg-[var(--chat-pill-bg,theme(colors.slate.100))] dark:bg-[var(--chat-pill-bg,theme(colors.slate.800))] border border-[var(--chat-accent-soft,rgba(99,102,241,0.3))] rounded-xl shadow-[0_-5px_30px_rgba(0,0,0,0.5)] overflow-hidden">
              <div className="px-3 py-2 text-[10px] font-black tracking-widest text-[var(--chat-accent,theme(colors.indigo.400))] uppercase bg-[var(--chat-bg,theme(colors.white))] dark:bg-[var(--chat-bg,rgba(15,23,42,0.5))]">
                Mention Player
              </div>
              {mentionCandidates.map(player => (
                <button
                  key={player}
                  onClick={() => handleMentionSelect(player)}
                  className="w-full text-left px-4 py-3 hover:bg-[var(--chat-btn-hover-bg,theme(colors.indigo.500))]/20 text-[var(--chat-text,theme(colors.slate.900))] dark:text-[var(--chat-text,theme(colors.white))] font-bold transition-colors border-t border-[var(--chat-border-light,theme(colors.slate.200))] dark:border-[var(--chat-border-dark,theme(colors.slate.700))] flex items-center gap-2"
                >
                  <span className="text-[var(--chat-accent,theme(colors.indigo.400))]">@</span>{player}
                </button>
              ))}
            </div>
          </div>
        )}

        {replyTo && (
          <div className="bg-[var(--chat-pill-bg,theme(colors.slate.100))] dark:bg-[var(--chat-pill-bg,theme(colors.slate.800))]/90 rounded-lg px-4 py-3 flex justify-between items-center text-xs border border-[var(--chat-accent-soft,rgba(99,102,241,0.3))] mb-3 shadow-lg">
            <span className="text-[var(--chat-text,theme(colors.slate.700))] dark:text-[var(--chat-text,theme(colors.gray.300))] truncate">
              <span className="text-[var(--chat-accent,theme(colors.indigo.400))] font-black mr-2 uppercase tracking-widest text-[10px]">Replying to @{replyTo.username}</span> 
              <br/>
              <span className="opacity-80 mt-1 block truncate">{replyTo.text}</span>
            </span>
            <button onClick={() => setReplyTo(null)} className="text-slate-500 dark:text-gray-400 hover:text-[var(--chat-text,theme(colors.slate.900))] dark:text-[var(--chat-text,theme(colors.white))] ml-3 p-1 text-lg leading-none">&times;</button>
          </div>
        )}
        <form onSubmit={handleSend} className="relative">
          <label htmlFor="chat-input" className="sr-only">Type a message</label>
          <input 
            id="chat-input"
            ref={inputRef}
            type="text" 
            autoComplete="off" spellCheck="false" autoCorrect="off"
            value={inputText}
            onChange={handleInputChange}
            placeholder={disabled ? "Chat is read-only for you" : "Type message or @player..."}
            disabled={disabled}
            maxLength={200}
            className="w-full bg-[var(--chat-field-bg-light,theme(colors.white))] dark:bg-[var(--chat-field-bg-dark,rgba(15,23,42,0.8))] border border-[var(--chat-field-border-light,theme(colors.slate.300))] dark:border-[var(--chat-field-border-dark,rgba(51,65,85,0.5))] rounded-xl pl-5 pr-14 py-4 text-[15px] focus:outline-none focus:border-[var(--chat-field-focus-border,rgba(99,102,241,0.5))] focus:bg-[var(--chat-field-focus-bg-light,theme(colors.slate.50))] dark:focus:bg-[var(--chat-field-focus-bg-dark,theme(colors.slate.800))] transition-all disabled:opacity-50 text-[var(--chat-text,theme(colors.slate.900))] dark:text-[var(--chat-text,theme(colors.white))] placeholder-slate-400 dark:placeholder-gray-500 shadow-inner font-medium"
          />
          <button 
            type="submit" 
            aria-label="Send message"
            disabled={disabled || !inputText.trim()}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-2 bg-[var(--chat-btn-bg-light,rgba(99,102,241,0.1))] rounded-lg text-[var(--chat-btn-text-light,theme(colors.indigo.500))] hover:bg-[var(--chat-btn-hover-bg,theme(colors.indigo.500))] hover:text-[var(--chat-text,theme(colors.slate.900))] dark:text-[var(--chat-text,theme(colors.white))] disabled:bg-transparent disabled:text-slate-600 transition-all"
          >
            <svg className="w-5 h-5 transform rotate-90" fill="currentColor" viewBox="0 0 20 20"><path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" /></svg>
          </button>
        </form>
      </div>
    </div>
  );
}
