import React, { useEffect, useState } from 'react';
import { Socket } from 'socket.io-client';
import { getAvatarUrl, getDefaultAvatarUrl } from '../utils/avatar';
import ChatPanel from '../components/ChatPanel';
import UserMenu from '../components/UserMenu';

interface Props {
  room: any;
  socket: Socket | null;
  user: any;
  onStartGame: () => void;
  onKickPlayer: (id: string) => void;
  onRemovePlayer?: (id: string) => void;
  onPromoteHost?: (id: string) => void;
  onEditSettings: () => void;
  onLeaveRoom: () => void;
}

export default function ModernGirgitLobby({ room, socket, user, onStartGame, onKickPlayer, onRemovePlayer, onPromoteHost, onEditSettings, onLeaveRoom }: Props) {
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [showSettingsSheet, setShowSettingsSheet] = useState(false);

  useEffect(() => {
    const handleClick = () => setOpenMenuId(null);
    document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, []);

  const currentUserId = (user as any)?._id || user?.id;
  const isHost = String(room.hostId._id || room.hostId) === String(currentUserId) || (room.coHosts && room.coHosts.some((h: any) => String(h._id || h) === String(currentUserId)));
  const players = room.players || [];
  const activePlayers = players.filter((p: any) => !p?.isSpectator);
  const spectators = players.filter((p: any) => p?.isSpectator);
  const maxPlayers = room.settings?.maxPlayers || 8;

  const [copied, setCopied] = useState(false);

  // Auto-adjust girgit count logic
  useEffect(() => {
    if (!isHost || !socket) return;
    const maxAllowed = Math.max(1, Math.floor((activePlayers.length - 1) / 2));
    const currentGirgitCount = room.settings?.girgitCount || 1;
    if (activePlayers.length >= 3 && currentGirgitCount > maxAllowed) {
      socket.emit('room:updateSettings', {
        code: room.code,
        settings: { ...room.settings, girgitCount: maxAllowed }
      });
    }
  }, [activePlayers.length, room.settings?.girgitCount, isHost, socket, room.code]);

  const canStart = isHost && activePlayers.length >= 4;
  let disabledReason = '';
  if (!isHost) disabledReason = 'Waiting for host to start';
  else if (activePlayers.length < 4) disabledReason = `Need ${4 - activePlayers.length} more`;

  const copyLink = () => {
    const url = `${window.location.origin}/room/${room.code}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Settings summary for the right panel
  const settingItems = [
    {
      icon: <svg className="w-3.5 h-3.5 text-white/40" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>,
      label: 'Girgits',
      value: `${room.settings?.girgitCount || 1}`,
      sub: room.settings?.girgitAwareness === 'blind' ? 'Blind' : 'Aware',
    },
    {
      icon: <svg className="w-3.5 h-3.5 text-white/40" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>,
      label: 'Rounds',
      value: `${room.settings?.roundCount || 5}`,
    },
    {
      icon: <svg className="w-3.5 h-3.5 text-white/40" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>,
      label: 'Turn Timer',
      value: `${room.settings?.timerSeconds || 30}s`,
    },
    {
      icon: <svg className="w-3.5 h-3.5 text-white/40" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M17 8h2a2 2 0 012 2v6a2 2 0 01-2 2h-2v4l-4-4H9a1.994 1.994 0 01-1.414-.586m0 0L11 14h4a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2v4l.586-.586z" /></svg>,
      label: 'Discussion',
      value: `${room.settings?.discussionSeconds || 120}s`,
    },
  ];

  return (
    <div data-theme="girgit" className="flex flex-col h-full overflow-y-auto girgit-scroll text-white font-sans bg-girgit-bg relative mobile-nav-clearance">
      {/* Background Ambience */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden bg-girgit-bg">
        <div className="absolute -top-1/4 -left-1/4 w-[60%] h-[60%] rounded-full bg-girgit-surface-2 opacity-15 blur-[120px]" />
        <div className="absolute -top-1/4 -right-1/4 w-[60%] h-[60%] rounded-full bg-girgit-surface-2 opacity-15 blur-[120px]" />
        <div className="absolute -bottom-1/4 -left-1/4 w-[60%] h-[60%] rounded-full bg-girgit-surface-2 opacity-15 blur-[120px]" />
        <div className="absolute -bottom-1/4 -right-1/4 w-[60%] h-[60%] rounded-full bg-girgit-surface-2 opacity-15 blur-[120px]" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[80%] h-[80%] rounded-full bg-girgit-surface-2 opacity-5 blur-[150px]" />
        <div
          className="absolute inset-0 opacity-[0.02]"
          style={{
            backgroundImage: 'linear-gradient(var(--girgit-muted, #594D99) 1px, transparent 1px), linear-gradient(90deg, var(--girgit-muted, #594D99) 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }}
        />
      </div>

      <div className="relative z-10 flex flex-col min-h-full gap-4 sm:gap-6 w-full max-w-screen-2xl mx-auto p-3 sm:p-5 md:p-7 lg:p-10">

        {/* ── HEADER ── */}
        <header className="flex flex-col gap-3 sm:gap-4 shrink-0 border-b border-white/10 pb-4 sm:pb-6 relative z-50">

          {/* Top row: Room name + user menu */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex flex-col gap-2 min-w-0 flex-1">
              {/* Room name */}
              <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-black tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-white via-white/90 to-white/60 drop-shadow-[0_2px_10px_rgba(255,255,255,0.1)] leading-tight truncate">
                {room.name}
              </h1>

              {/* Action Bar (Room code + copy link) */}
              <div className="flex flex-wrap items-center gap-2">
                {/* Code chip */}
                <div className="flex items-center px-3 py-1.5 rounded-xl bg-white/[0.04] border border-white/10 gap-2">
                  <span className="text-[9px] sm:text-[10px] text-white/40 font-black uppercase tracking-widest">Code</span>
                  <span className="text-sm font-mono font-black text-girgit-text tracking-widest">{room.code}</span>
                </div>
                {/* Copy link button */}
                <button
                  onClick={copyLink}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-[10px] font-black uppercase tracking-widest transition-all min-h-[36px] ${
                    copied
                      ? 'bg-girgit-accent/20 border-girgit-accent text-girgit-accent'
                      : 'bg-white/[0.03] border-white/10 text-white/50 hover:bg-white/[0.08] hover:text-white hover:border-white/20'
                  }`}
                >
                  {copied ? (
                    <>
                      <svg className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                      Copied!
                    </>
                  ) : (
                    <>
                      <svg className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><rect x="9" y="9" width="13" height="13" rx="2" ry="2" /><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" /></svg>
                      Copy Link
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* User menu */}
            <div className="pl-3 border-l border-white/10 h-auto flex items-center shrink-0 relative z-40">
              <UserMenu />
            </div>
          </div>

          {/* Action row: Leave + Settings toggle + Start game */}
          <div className="flex items-center gap-2 flex-wrap">
            {/* Leave */}
            <button
              onClick={onLeaveRoom}
              className="flex items-center gap-1.5 px-3 sm:px-4 py-2.5 rounded-xl font-black text-[10px] sm:text-xs tracking-[0.15em] uppercase transition-all duration-300 bg-white/5 hover:bg-red-500/20 border border-white/10 hover:border-red-500/30 text-white/50 hover:text-red-300 min-h-[42px]"
            >
              <svg className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
              Leave
            </button>

            {/* Settings (mobile: toggle sheet; desktop: open modal) */}
            {isHost && (
              <button
                onClick={() => { setShowSettingsSheet(true); onEditSettings(); }}
                className="flex items-center gap-1.5 px-3 sm:px-4 py-2.5 rounded-xl font-black text-[10px] sm:text-xs tracking-[0.15em] uppercase transition-all duration-300 bg-girgit-surface-2/40 border border-girgit-border text-girgit-text hover:bg-girgit-surface-2 min-h-[42px] lg:hidden"
              >
                <svg className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                Settings
              </button>
            )}

            {/* Spacer */}
            <div className="flex-1" />

            {/* Start button + reason */}
            <div className="flex flex-col items-end gap-1">
              <button
                onClick={onStartGame}
                disabled={!canStart}
                className={`px-5 sm:px-7 py-2.5 sm:py-3 rounded-xl font-black text-xs sm:text-sm tracking-[0.15em] uppercase transition-all duration-300 shadow-xl min-h-[44px] ${
                  canStart
                    ? 'text-white hover:scale-105 active:scale-[0.98]'
                    : 'bg-white/5 text-white/30 border border-white/10 cursor-not-allowed'
                }`}
                style={canStart ? {
                  background: 'linear-gradient(135deg, var(--girgit-muted, #594D99), var(--girgit-accent, #BCA6FF))',
                  boxShadow: '0 8px 32px var(--girgit-accent-glow, rgba(188,166,255,0.35)), inset 0 2px 0 rgba(255,255,255,0.2)',
                } : {}}
              >
                Start Game
              </button>
              {!canStart && (
                <span className="text-[9px] sm:text-[10px] font-bold tracking-widest uppercase text-yellow-500/80">
                  {disabledReason}
                </span>
              )}
            </div>
          </div>
        </header>

        {/* ── TWO-COLUMN CONTENT ── */}
        <div className="flex-1 flex flex-col lg:flex-row gap-4 sm:gap-6 min-h-0">

          {/* LEFT: Players & Spectators */}
          <div className="flex-1 flex flex-col gap-4 sm:gap-6">
            <div>
              <h2 className="text-[9px] sm:text-[10px] text-girgit-accent font-black tracking-[0.3em] uppercase mb-3 sm:mb-4 flex items-center justify-between">
                <span>Agents in Lobby</span>
                <span className="text-white/40">{activePlayers.length} / {maxPlayers}</span>
              </h2>
              <div className="grid grid-cols-3 xs:grid-cols-4 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-2 sm:gap-3">
                {activePlayers.map((p: any) => {
                  const isPlayerHost = String(p.userId._id) === String(room.hostId._id || room.hostId) || (room.coHosts && room.coHosts.some((h: any) => String(h._id || h) === String(p.userId._id)));
                  return (
                    <div key={p.userId._id} className="relative flex flex-col items-center gap-2 p-2 sm:p-3 lg:p-4 rounded-xl sm:rounded-2xl bg-white/[0.02] border border-white/5 backdrop-blur-md shadow-xl hover:bg-white/[0.04] hover:border-white/10 transition-all group">
                      <div className="relative">
                        <div className={`relative p-[2px] rounded-full ${p.isConnected ? 'bg-gradient-to-br from-girgit-muted to-girgit-accent' : 'bg-red-500/30'} shadow-[0_0_12px_var(--girgit-accent-glow)] transition-transform duration-300 group-hover:scale-105`}>
                          <div className="bg-girgit-bg rounded-full p-0.5">
                            <img
                              src={getAvatarUrl(p.userId.avatarUrl) || getDefaultAvatarUrl(p.userId.username)}
                              alt="avatar"
                              className={`w-10 h-10 sm:w-12 sm:h-12 lg:w-14 lg:h-14 rounded-full object-cover ${!p.isConnected && 'grayscale opacity-50'}`}
                            />
                          </div>
                        </div>
                        {isPlayerHost && (
                          <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-10 drop-shadow-[0_2px_8px_rgba(251,191,36,0.6)]">
                            <svg width="20" height="16" viewBox="0 0 24 24" fill="#FBBF24" stroke="#B45309" strokeWidth="1.5">
                              <path d="M3 19c0 2 18 2 18 0L19 7l-4 5-3-9-3 9-4-5 2 12z" />
                              <circle cx="12" cy="3" r="2" fill="#FEF08A" />
                              <circle cx="5" cy="7" r="1.5" fill="#FEF08A" />
                              <circle cx="19" cy="7" r="1.5" fill="#FEF08A" />
                            </svg>
                          </div>
                        )}
                        {!p.isConnected && (
                          <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-red-500 border-2 border-girgit-bg flex items-center justify-center shadow-lg">
                            <span className="block w-2 h-0.5 bg-white rounded" />
                          </div>
                        )}
                      </div>

                      {isHost && String(p.userId._id) !== String(currentUserId) && (
                        <div className="absolute top-2 right-2 z-30" onClick={(e) => e.stopPropagation()}>
                          <button
                            onClick={() => setOpenMenuId(openMenuId === p.userId._id ? null : p.userId._id)}
                            className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-black/60 border border-white/10 hover:bg-black/80 flex items-center justify-center text-white/70 hover:text-white transition-colors shadow-lg backdrop-blur-md"
                            title="Manage Player"
                          >
                            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" /></svg>
                          </button>

                          {openMenuId === p.userId._id && (
                            <div className="absolute top-full right-0 mt-1.5 w-32 bg-girgit-bg border border-white/10 rounded-xl shadow-[0_10px_40px_rgba(0,0,0,0.5)] overflow-hidden py-1 flex flex-col z-[100] backdrop-blur-xl">
                              {!isPlayerHost && (
                                <button
                                  onClick={() => { onPromoteHost?.(p.userId._id); setOpenMenuId(null); }}
                                  className="px-3 py-2 text-[10px] font-bold text-left text-girgit-text hover:bg-girgit-surface-2 uppercase tracking-wider transition-colors"
                                >
                                  Make Co-Host
                                </button>
                              )}
                              <button
                                onClick={() => { onRemovePlayer?.(p.userId._id); setOpenMenuId(null); }}
                                className="px-3 py-2 text-[10px] font-bold text-left text-orange-300 hover:bg-orange-500/10 uppercase tracking-wider transition-colors"
                              >
                                Remove
                              </button>
                              <button
                                onClick={() => { onKickPlayer(p.userId._id); setOpenMenuId(null); }}
                                className="px-3 py-2 text-[10px] font-bold text-left text-red-400 hover:bg-red-500/10 uppercase tracking-wider border-t border-white/5 transition-colors"
                              >
                                Kick (Ban)
                              </button>
                            </div>
                          )}
                        </div>
                      )}

                      <span className="text-[9px] sm:text-[10px] font-black tracking-wider uppercase truncate w-full text-center text-white/80 drop-shadow-md leading-tight">
                        {p.userId.username}
                      </span>
                    </div>
                  );
                })}

                {/* Empty Slots — hidden on mobile, shown sm+ */}
                {Array.from({ length: Math.max(0, maxPlayers - activePlayers.length) }).map((_, i) => (
                  <div key={`empty-${i}`} className="hidden sm:flex flex-col items-center justify-center gap-2 p-3 lg:p-4 rounded-xl sm:rounded-2xl bg-white/[0.01] border border-white/5 border-dashed opacity-30">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 lg:w-14 lg:h-14 rounded-full border-2 border-white/10 flex items-center justify-center bg-white/[0.02]">
                      <svg className="w-5 h-5 text-white/20" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4v16m8-8H4" /></svg>
                    </div>
                    <span className="text-[8px] sm:text-[9px] font-black tracking-widest text-white/30 uppercase">Empty</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Spectators */}
            {room.settings?.allowSpectators && spectators.length > 0 && (
              <div className="border-t border-white/10 pt-4 sm:pt-6">
                <h2 className="text-[9px] sm:text-[10px] text-white/40 font-black tracking-[0.3em] uppercase mb-3 sm:mb-4">Spectators ({spectators.length})</h2>
                <div className="flex flex-wrap gap-2">
                  {spectators.map((p: any) => (
                    <div key={p.userId._id} className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-white/[0.03] border border-white/10 backdrop-blur-sm shadow-sm hover:bg-white/[0.06] transition-colors">
                      <div className="bg-black/50 rounded-full p-[1px]">
                        <img src={getAvatarUrl(p.userId.avatarUrl) || getDefaultAvatarUrl(p.userId.username)} alt="avatar" className="w-5 h-5 sm:w-6 sm:h-6 rounded-full opacity-80" />
                      </div>
                      <span className="text-[9px] sm:text-[10px] font-black tracking-widest uppercase text-white/70">{p.userId.username}</span>
                      {isHost && (
                        <button onClick={() => onKickPlayer(p.userId._id)} className="ml-0.5 flex items-center justify-center w-4 h-4 rounded-full text-white/20 hover:text-red-400 hover:bg-red-400/10 transition-colors">×</button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* RIGHT: Settings Card (Desktop sidebar) */}
          <div className="hidden lg:flex w-[300px] xl:w-[340px] shrink-0 flex-col gap-4">
            <div
              className="rounded-3xl border border-white/10 bg-white/[0.03] backdrop-blur-2xl overflow-hidden flex flex-col shrink-0 shadow-2xl"
              style={{ boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.1), 0 10px 40px rgba(0,0,0,0.3)' }}
            >
              <div className="px-4 py-3.5 border-b border-white/5 bg-white/[0.02] flex items-center justify-between relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />
                <h2 className="text-[10px] sm:text-xs font-bold tracking-widest text-girgit-accent uppercase drop-shadow-sm">Game Settings</h2>
                {isHost && (
                  <button
                    onClick={onEditSettings}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-girgit-accent hover:opacity-90 text-[#010608] text-[10px] font-black uppercase tracking-widest shadow-[0_0_15px_var(--girgit-accent-glow)] transition-all hover:scale-105 active:scale-95"
                  >
                    Edit
                  </button>
                )}
              </div>
              <div className="p-4 grid grid-cols-2 gap-2.5">
                {settingItems.map((item, i) => (
                  <div key={i} className="flex flex-col gap-1 p-3 rounded-xl bg-white/[0.03] border border-white/5 backdrop-blur-sm">
                    <span className="text-[9px] font-bold uppercase tracking-wider text-white/50 flex items-center gap-1.5">
                      {item.icon}
                      {item.label}
                    </span>
                    <div className="flex items-baseline gap-1">
                      <span className="text-sm font-bold text-girgit-text drop-shadow-sm">{item.value}</span>
                      {item.sub && <span className="text-[9px] font-semibold text-girgit-accent/80 uppercase tracking-wide">{item.sub}</span>}
                    </div>
                  </div>
                ))}
                <div className="col-span-2 flex flex-col gap-1 p-3 rounded-xl bg-white/[0.03] border border-white/5 backdrop-blur-sm">
                  <span className="text-[9px] font-bold uppercase tracking-wider text-white/50 flex items-center gap-1.5">
                    <svg className="w-3.5 h-3.5 text-white/40" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>
                    Categories
                  </span>
                  <span className="text-sm font-bold text-girgit-text drop-shadow-sm truncate" title={room.settings?.enabledCategories?.join(', ')}>
                    {room.settings?.enabledCategories?.length === 1 ? room.settings.enabledCategories[0] : `${room.settings?.enabledCategories?.length || 0} selected`}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Floating Chat FAB ── */}
      <div className="fixed bottom-[calc(72px+env(safe-area-inset-bottom,0px))] sm:bottom-6 right-3 sm:right-6 z-50 flex flex-col items-end gap-3">
        {isChatOpen && (
          <div className="w-[calc(100vw-24px)] sm:w-[400px] md:w-[460px] max-h-[70dvh] sm:max-h-[600px] rounded-3xl border border-girgit-border bg-girgit-bg/95 backdrop-blur-xl overflow-hidden shadow-2xl flex flex-col animate-in slide-in-from-bottom-4 origin-bottom-right">
            <div className="flex-1 flex flex-col h-full w-full relative min-h-0" style={{ minHeight: '300px' }}>
              <div className="absolute top-2 right-2 z-10">
                <button onClick={() => setIsChatOpen(false)} className="w-8 h-8 rounded-lg bg-black/40 flex items-center justify-center text-white/50 hover:text-white transition-colors border border-white/10 hover:border-white/20">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
              </div>
              <ChatPanel
                socket={socket}
                code={room.code}
                players={players.map((p: any) => p.userId.username)}
                currentUsername={user?.username}
                currentUserId={currentUserId}
                disabled={players.find((p: any) => String(p.userId._id || p.userId) === String(currentUserId))?.isSpectator}
              />
            </div>
          </div>
        )}
        <button
          onClick={() => setIsChatOpen(!isChatOpen)}
          className={`w-12 h-12 sm:w-14 sm:h-14 rounded-full flex items-center justify-center transition-all duration-300 shadow-[0_0_20px_var(--girgit-accent-glow)] ${isChatOpen ? 'bg-white/10 text-white/50 hover:bg-white/20 hover:text-white' : 'bg-girgit-accent text-girgit-on-accent hover:scale-110 active:scale-95'}`}
        >
          {isChatOpen ? (
            <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" /></svg>
          ) : (
            <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
          )}
        </button>
      </div>
    </div>
  );
}
