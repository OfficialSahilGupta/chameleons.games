import { useState, useEffect, useRef, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { useUIStore } from '../store/uiStore';
import { getDMSocket } from '../store/socketStore';
import { getAvatarUrl } from '../utils/avatar';

interface Friend { _id: string; username: string; avatarUrl?: string; }
interface Reaction { emoji: string; userId: string; }
interface ReplyTo { messageId: string; text: string; senderUsername: string; }
interface Message {
  _id: string;
  senderId: string;
  receiverId: string;
  text: string;
  createdAt: string;
  replyTo?: ReplyTo | null;
  reactions?: Reaction[];
}

const REACTION_EMOJIS = ['👍', '❤️', '😂', '😮', '😢', '🔥'];

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}
function formatDay(iso: string) {
  const d = new Date(iso);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return 'Today';
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

// Group reactions: { emoji -> count, didIMine }
function groupReactions(reactions: Reaction[], myId: string) {
  const map: Record<string, { count: number; mine: boolean }> = {};
  for (const r of reactions) {
    if (!map[r.emoji]) map[r.emoji] = { count: 0, mine: false };
    map[r.emoji].count++;
    if (r.userId === myId) map[r.emoji].mine = true;
  }
  return map;
}

export default function GlobalMessages() {
  const { token, user } = useAuthStore();
  const { isMessagesOpen, setMessagesOpen, incrementUnread, clearUnread } = useUIStore();

  const [friends, setFriends] = useState<Friend[]>([]);
  const [onlineUsers, setOnlineUsers] = useState<Set<string>>(new Set());
  const [activeFriend, setActiveFriend] = useState<Friend | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [replyingTo, setReplyingTo] = useState<Message | null>(null);
  const [showReactionPicker, setShowReactionPicker] = useState<string | null>(null); // messageId
  const [isVisible, setIsVisible] = useState(false);

  const activeFriendRef = useRef<Friend | null>(null);
  const myIdRef = useRef<string>('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const listenerRegistered = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const myId = useMemo(() => {
    if (!user) return '';
    return String((user as any)._id || user.id || '').trim();
  }, [user]);

  useEffect(() => { myIdRef.current = myId; }, [myId]);
  useEffect(() => { activeFriendRef.current = activeFriend; }, [activeFriend]);

  const location = useLocation();

  useEffect(() => {
    if (isMessagesOpen) requestAnimationFrame(() => setIsVisible(true));
    else setIsVisible(false);
  }, [isMessagesOpen]);

  // Close chat when route changes
  useEffect(() => {
    if (isMessagesOpen) {
      handleClose();
    }
  }, [location.pathname]);

  useEffect(() => {
    if (activeFriend) setTimeout(() => inputRef.current?.focus(), 100);
  }, [activeFriend]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'auto' });
  }, [messages]);

  // Close reaction picker on outside click
  useEffect(() => {
    if (!showReactionPicker) return;
    const handler = () => setShowReactionPicker(null);
    document.addEventListener('click', handler);
    return () => document.removeEventListener('click', handler);
  }, [showReactionPicker]);

  // Register socket listeners
  useEffect(() => {
    if (!token) return;
    const sock = getDMSocket(token);

    const handleReceive = (msg: Message) => {
      const selfId = myIdRef.current;
      const msgSenderId = String(msg.senderId);
      const msgReceiverId = String(msg.receiverId);
      const currentFriendId = activeFriendRef.current ? String(activeFriendRef.current._id) : null;

      const isForCurrentChat =
        (currentFriendId !== null) &&
        ((msgSenderId === currentFriendId && msgReceiverId === selfId) ||
         (msgSenderId === selfId && msgReceiverId === currentFriendId));

      if (isForCurrentChat) {
        setMessages(prev => {
          if (prev.some(m => String(m._id) === String(msg._id))) return prev;
          return [...prev, { ...msg, senderId: msgSenderId, receiverId: msgReceiverId, reactions: msg.reactions || [] }];
        });
      } else if (msgSenderId !== selfId) {
        incrementUnread();
      }
    };

    const handleReaction = ({ messageId, reactions }: { messageId: string; reactions: Reaction[] }) => {
      setMessages(prev =>
        prev.map(m => String(m._id) === String(messageId) ? { ...m, reactions } : m)
      );
    };

    const handleOnline = ({ userId }: { userId: string }) => {
      setOnlineUsers(prev => new Set([...prev, String(userId)]));
    };

    const handleOffline = ({ userId }: { userId: string }) => {
      setOnlineUsers(prev => { const n = new Set(prev); n.delete(String(userId)); return n; });
    };

    const handleOnlineList = ({ onlineFriends }: { onlineFriends: string[] }) => {
      setOnlineUsers(new Set(onlineFriends.map(String)));
    };

    const handleStatsUpdate = ({ online }: { online: number }) => {
      useUIStore.getState().setOnlineCount(online);
    };

    sock.on('dm:receive', handleReceive);
    sock.on('dm:reaction_update', handleReaction);
    sock.on('user:online', handleOnline);
    sock.on('user:offline', handleOffline);
    sock.on('friends:online_list', handleOnlineList);
    sock.on('stats:update', handleStatsUpdate);

    return () => {
      sock.off('dm:receive', handleReceive);
      sock.off('dm:reaction_update', handleReaction);
      sock.off('user:online', handleOnline);
      sock.off('user:offline', handleOffline);
      sock.off('friends:online_list', handleOnlineList);
      sock.off('stats:update', handleStatsUpdate);
    };
  }, [token]);

  // Fetch friends
  useEffect(() => {
    if (!isMessagesOpen || !token) return;
    clearUnread();
    const base = import.meta.env.PROD ? '' : `http://${window.location.hostname}:4001`;
    fetch(`${base}/api/user/friends`, { credentials: 'include',  headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.json())
      .then(data => setFriends(data.friends || []))
      .catch(console.error);
  }, [isMessagesOpen, token]);

  // Load history
  useEffect(() => {
    if (!activeFriend || !token) return;
    setMessages([]);
    const sock = getDMSocket(token);
    sock.emit('dm:history', { targetUserId: activeFriend._id }, (res: any) => {
      if (res?.success) {
        const normalized: Message[] = (res.history as Message[]).map(m => ({
          ...m,
          senderId: String(m.senderId),
          receiverId: String(m.receiverId),
          reactions: m.reactions || []
        }));
        setMessages(normalized);
        setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'auto' }), 80);
      }
    });
  }, [activeFriend, token]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    const text = inputText.trim();
    if (!text || !activeFriend || !token) return;
    const sock = getDMSocket(token);
    const replyPayload = replyingTo
      ? { messageId: replyingTo._id, text: replyingTo.text, senderUsername: user?.username || '' }
      : undefined;
    setInputText('');
    setReplyingTo(null);
    sock.emit('dm:send', { targetUserId: activeFriend._id, text, replyTo: replyPayload }, (res: any) => {
      if (!res?.success) {
        setInputText(text);
        console.error('[DM] send failed:', res?.message);
      }
    });
  };

  const handleReact = (messageId: string, emoji: string) => {
    if (!activeFriend || !token) return;
    const sock = getDMSocket(token);
    sock.emit('dm:react', { messageId, emoji, targetUserId: activeFriend._id });
    setShowReactionPicker(null);
  };

  const handleClose = () => {
    setIsVisible(false);
    setTimeout(() => { setMessagesOpen(false); setActiveFriend(null); setMessages([]); }, 250);
  };

  if (!isMessagesOpen) return null;

  const grouped: Array<{ date: string; msgs: Message[] }> = [];
  for (const msg of messages) {
    const day = formatDay(msg.createdAt);
    if (!grouped.length || grouped[grouped.length - 1].date !== day) {
      grouped.push({ date: day, msgs: [msg] });
    } else {
      grouped[grouped.length - 1].msgs.push(msg);
    }
  }

  const isFriendOnline = activeFriend ? onlineUsers.has(String(activeFriend._id)) : false;

  return (
    <>
      <div onClick={handleClose} className={`lg:hidden fixed inset-0 bg-black/50 backdrop-blur-sm z-[90] transition-opacity duration-250 ${isVisible ? 'opacity-100' : 'opacity-0'}`} />

      <div className={`fixed top-0 right-0 z-[95] h-[calc(100dvh-64px)] lg:h-[100dvh] w-full sm:w-[360px] bg-slate-50 dark:bg-slate-900 border-l border-slate-200 dark:border-white/[0.07] shadow-[-20px_0_60px_rgba(0,0,0,0.15)] flex flex-col transition-transform duration-300 ease-out ${isVisible ? 'translate-x-0' : 'translate-x-full'}`}>

        {/* Header */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-200 dark:border-white/[0.07] bg-white dark:bg-slate-900 shrink-0">
          {activeFriend ? (
            <>
              <button onClick={() => { setActiveFriend(null); setMessages([]); setReplyingTo(null); }} className="p-1.5 -ml-1 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/8 transition-all">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
              </button>
              <div className="relative">
                <img src={getAvatarUrl(activeFriend.avatarUrl) || `https://api.dicebear.com/7.x/notionists/svg?seed=${activeFriend.username}`} className="w-9 h-9 rounded-full ring-2 ring-green-500/30" alt="" />
                <span className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full ring-2 ring-white dark:ring-slate-900 ${isFriendOnline ? 'bg-green-400' : 'bg-slate-400'}`} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-sm text-slate-900 dark:text-white truncate">{activeFriend.username}</p>
                <p className={`text-[10px] font-semibold ${isFriendOnline ? 'text-green-500' : 'text-slate-400'}`}>{isFriendOnline ? 'Online' : 'Offline'}</p>
              </div>
            </>
          ) : (
            <>
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-blue-600 flex items-center justify-center shrink-0 shadow-[0_2px_8px_rgba(99,102,241,0.4)]">
                <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" /></svg>
              </div>
              <div>
                <p className="font-bold text-slate-900 dark:text-white text-sm">Messages</p>
                <p className="text-[10px] text-slate-400">{friends.length} friend{friends.length !== 1 ? 's' : ''}</p>
              </div>
            </>
          )}
          <button onClick={handleClose} aria-label="Close messages" className="ml-auto p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/8 transition-all">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain bg-slate-50 dark:bg-slate-900">
          {!activeFriend ? (
            <div className="p-3 space-y-1">
              {friends.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 gap-4 px-6 text-center">
                  <div className="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-white/5 flex items-center justify-center">
                    <svg className="w-7 h-7 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                  </div>
                  <div>
                    <p className="font-semibold text-slate-700 dark:text-slate-300 text-sm">No friends yet</p>
                    <p className="text-xs text-slate-400 mt-1">Add friends from your Profile to start chatting!</p>
                  </div>
                </div>
              ) : (
                <>
                  <p className="px-2 pt-2 pb-1 text-[10px] font-bold uppercase tracking-widest text-slate-400">Direct Messages</p>
                  {friends.map(f => {
                    const isOnline = onlineUsers.has(String(f._id));
                    return (
                      <button key={f._id} onClick={() => setActiveFriend(f)} className="w-full flex items-center gap-3 p-3 rounded-2xl hover:bg-indigo-50 dark:hover:bg-indigo-500/5 active:scale-[0.98] transition-all text-left group">
                        <div className="relative shrink-0">
                          <img src={getAvatarUrl(f.avatarUrl) || `https://api.dicebear.com/7.x/notionists/svg?seed=${f.username}`} className="w-11 h-11 rounded-full bg-slate-100 dark:bg-slate-800" alt={f.username} />
                          <span className={`absolute bottom-0 right-0 w-3 h-3 rounded-full ring-2 ring-white dark:ring-slate-900 ${isOnline ? 'bg-green-400' : 'bg-slate-400 dark:bg-slate-600'}`} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-sm text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">{f.username}</p>
                          <p className={`text-xs font-medium ${isOnline ? 'text-green-500' : 'text-slate-400'}`}>{isOnline ? 'Online' : 'Offline'}</p>
                        </div>
                        <svg className="w-4 h-4 text-slate-300 dark:text-slate-600 group-hover:text-indigo-400 group-hover:translate-x-0.5 transition-all" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
                      </button>
                    );
                  })}
                </>
              )}
            </div>
          ) : (
            <div className="flex flex-col px-3 py-4 gap-1 min-h-full justify-end">
              {messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 gap-3 my-auto">
                  <img src={getAvatarUrl(activeFriend.avatarUrl) || `https://api.dicebear.com/7.x/notionists/svg?seed=${activeFriend.username}`} className="w-16 h-16 rounded-full ring-4 ring-indigo-500/20" alt="" />
                  <div className="text-center">
                    <p className="font-bold text-slate-800 dark:text-white">{activeFriend.username}</p>
                    <p className="text-xs text-slate-400 mt-1">Say hello to start the conversation 👋</p>
                  </div>
                </div>
              ) : (
                grouped.map(({ date, msgs }) => (
                  <div key={date}>
                    <div className="flex items-center gap-3 my-4">
                      <div className="flex-1 h-px bg-slate-200 dark:bg-white/[0.07]" />
                      <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest px-2">{date}</span>
                      <div className="flex-1 h-px bg-slate-200 dark:bg-white/[0.07]" />
                    </div>

                    {msgs.map((m, i) => {
                      const isMine = String(m.senderId) === myId;
                      const isFirst = i === 0 || String(msgs[i - 1].senderId) !== String(m.senderId);
                      const isLast = i === msgs.length - 1 || String(msgs[i + 1].senderId) !== String(m.senderId);
                      const reactionGroups = groupReactions(m.reactions || [], myId);
                      const hasReactions = Object.keys(reactionGroups).length > 0;

                      return (
                        <div key={m._id} className={`group flex items-end gap-1.5 ${isMine ? 'flex-row-reverse' : 'flex-row'} ${isFirst ? 'mt-3' : 'mt-0.5'} ${hasReactions ? 'mb-5' : ''}`}>
                          {/* Avatar */}
                          {!isMine && (
                            <div className="w-6 h-6 shrink-0 mb-0.5">
                              {isLast && (
                                <img src={getAvatarUrl(activeFriend.avatarUrl) || `https://api.dicebear.com/7.x/notionists/svg?seed=${activeFriend.username}`} className="w-6 h-6 rounded-full" alt="" />
                              )}
                            </div>
                          )}

                          <div className={`relative flex flex-col ${isMine ? 'items-end' : 'items-start'} max-w-[75%]`}>
                            {/* Reply preview */}
                            {m.replyTo?.text && (
                              <div className={`mb-1 px-3 py-1.5 rounded-xl text-[11px] max-w-full border-l-2 border-indigo-400 bg-indigo-50 dark:bg-indigo-900/20 text-slate-600 dark:text-slate-300 truncate`}>
                                <span className="font-bold text-indigo-600 dark:text-indigo-400 block text-[10px]">{m.replyTo.senderUsername}</span>
                                {m.replyTo.text}
                              </div>
                            )}

                            {/* Bubble */}
                            <div
                              className={`relative px-3.5 py-2 text-sm leading-relaxed break-words
                                ${isMine
                                  ? `bg-gradient-to-br from-indigo-500 to-blue-600 text-white shadow-[0_3px_10px_rgba(99,102,241,0.25)] dark:shadow-none ${isFirst ? 'rounded-t-2xl' : 'rounded-t-md'} rounded-bl-2xl ${isLast ? 'rounded-br-sm' : 'rounded-br-md'}`
                                  : `bg-white dark:bg-[#2A2D35] border border-slate-100 dark:border-white/[0.03] text-slate-900 dark:text-slate-100 shadow-sm ${isFirst ? 'rounded-t-2xl' : 'rounded-t-md'} rounded-br-2xl ${isLast ? 'rounded-bl-sm' : 'rounded-bl-md'}`
                                }`}
                            >
                              {m.text}

                              {/* Hover actions */}
                              <div className={`absolute top-1/2 -translate-y-1/2 ${isMine ? 'right-full mr-1' : 'left-full ml-1'} opacity-0 group-hover:opacity-100 flex items-center gap-1 transition-all duration-200 pointer-events-none group-hover:pointer-events-auto`}>
                                {/* Reply */}
                                <button
                                  onClick={() => { setReplyingTo(m); inputRef.current?.focus(); }}
                                  className="w-6 h-6 rounded-full bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 flex items-center justify-center transition-colors"
                                  title="Reply"
                                >
                                  <svg className="w-3 h-3 text-slate-500 dark:text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" /></svg>
                                </button>
                                {/* React */}
                                <button
                                  onClick={(e) => { e.stopPropagation(); setShowReactionPicker(p => p === m._id ? null : m._id); }}
                                  className="w-6 h-6 rounded-full bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 flex items-center justify-center transition-colors text-sm leading-none"
                                  title="React"
                                >
                                  <span className="text-xs">😊</span>
                                </button>
                              </div>

                              {/* Reaction picker */}
                              {showReactionPicker === m._id && (
                                <div
                                  onClick={e => e.stopPropagation()}
                                  className={`absolute bottom-full mb-2 ${isMine ? 'right-0' : 'left-0'} bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/10 rounded-2xl shadow-xl px-2 py-1.5 flex gap-1 z-10`}
                                >
                                  {REACTION_EMOJIS.map(emoji => (
                                    <button
                                      key={emoji}
                                      onClick={() => handleReact(m._id, emoji)}
                                      className="w-8 h-8 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center justify-center text-lg transition-all hover:scale-125 active:scale-90"
                                    >
                                      {emoji}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>

                            {/* Reaction bubbles */}
                            {hasReactions && (
                              <div className={`flex flex-wrap gap-1 mt-1 ${isMine ? 'justify-end' : 'justify-start'}`}>
                                {Object.entries(reactionGroups).map(([emoji, { count, mine }]) => (
                                  <button
                                    key={emoji}
                                    onClick={() => handleReact(m._id, emoji)}
                                    className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold border transition-all active:scale-90
                                      ${mine
                                        ? 'bg-indigo-100 dark:bg-indigo-900/30 border-indigo-400 dark:border-indigo-500 text-indigo-700 dark:text-indigo-300'
                                        : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-indigo-400'
                                      }`}
                                  >
                                    <span>{emoji}</span>
                                    {count > 1 && <span>{count}</span>}
                                  </button>
                                ))}
                              </div>
                            )}

                            {/* Timestamp on hover */}
                            {isLast && (
                              <span className="text-[10px] text-slate-400 mt-0.5 px-1 opacity-0 group-hover:opacity-100 transition-opacity select-none">
                                {formatTime(m.createdAt)}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ))
              )}
              <div ref={messagesEndRef} className="h-1" />
            </div>
          )}
        </div>

        {/* Input */}
        {activeFriend && (
          <div className="shrink-0 border-t border-slate-200 dark:border-white/[0.07] bg-white dark:bg-slate-900">
            {/* Reply banner */}
            {replyingTo && (
              <div className="flex items-center gap-2 px-3 pt-2.5 pb-1">
                <div className="flex-1 border-l-2 border-indigo-500 pl-2 pr-2 py-1 bg-indigo-50 dark:bg-indigo-900/20 rounded-r-lg min-w-0">
                  <p className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400">
                    Replying to {replyingTo.senderUsername}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 truncate">{replyingTo.text}</p>
                </div>
                <button type="button" onClick={() => setReplyingTo(null)} className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-full transition-colors">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
              </div>
            )}
            <form onSubmit={handleSend} className="flex items-center gap-2 px-3 py-3">
              <div className="flex-1 flex items-center gap-2 bg-slate-100 dark:bg-slate-800 rounded-2xl px-3 py-1 ring-1 ring-transparent focus-within:ring-indigo-500/40 transition-all">
                <label htmlFor="dm-input" className="sr-only">Message {activeFriend?.username}</label>
                <input
                  id="dm-input"
                  ref={inputRef}
                  type="text"
                  value={inputText}
                  onChange={e => setInputText(e.target.value)}
                  placeholder={replyingTo ? `Reply to ${activeFriend.username}…` : `Message ${activeFriend.username}…`}
                  className="flex-1 bg-transparent text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none py-2"
                />
              </div>
              <button
                type="submit"
                aria-label="Send direct message"
                disabled={!inputText.trim()}
                className={`shrink-0 w-9 h-9 rounded-xl flex items-center justify-center transition-all active:scale-90 ${inputText.trim() ? 'bg-indigo-500 hover:bg-indigo-600 shadow-[0_2px_10px_rgba(99,102,241,0.45)] text-white' : 'bg-slate-200 dark:bg-white/10 text-slate-400 cursor-not-allowed'}`}
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" /></svg>
              </button>
            </form>
          </div>
        )}
      </div>
    </>
  );
}
