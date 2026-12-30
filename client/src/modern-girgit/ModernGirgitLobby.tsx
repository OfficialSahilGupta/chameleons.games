import { useEffect, useState } from 'react';
import { Socket } from 'socket.io-client';
import { getAvatarUrl, getDefaultAvatarUrl } from '../utils/avatar';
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

export default function ModernGirgitLobby({
  room,
  socket,
  user,
  onStartGame,
  onKickPlayer,
  onRemovePlayer,
  onPromoteHost,
  onEditSettings,
  onLeaveRoom,
}: Props) {
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const handleClick = () => setOpenMenuId(null);
    document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, []);

  const currentUserId = String((user as any)?._id || user?.id || '');
  const hostIdStr = String(room.hostId?._id || room.hostId || '');
  const isHost =
    hostIdStr === currentUserId ||
    Boolean(room.coHosts?.some((h: any) => String(h._id || h) === currentUserId));

  const players = room.players || [];
  const activePlayers = players.filter((p: any) => !p?.isSpectator);
  const spectators = players.filter((p: any) => p?.isSpectator);
  const maxPlayers = room.settings?.maxPlayers || 12;

  // Keep girgitCount within valid bounds for current lobby size
  useEffect(() => {
    if (!isHost || !socket) return;
    const maxAllowed = Math.max(1, Math.floor((activePlayers.length - 1) / 2));
    const currentGirgitCount = room.settings?.girgitCount || 1;
    if (activePlayers.length >= 3 && currentGirgitCount > maxAllowed) {
      socket.emit('room:updateSettings', {
        code: room.code,
        settings: { ...room.settings, girgitCount: maxAllowed },
      });
    }
  }, [activePlayers.length, room.settings?.girgitCount, isHost, socket, room.code, room.settings]);

  const minPlayers = Math.max(3, room.settings?.minPlayers || 3);
  const canStart = isHost && activePlayers.length >= minPlayers;
  let disabledReason = '';
  if (!isHost) disabledReason = 'Waiting for host to start';
  else if (activePlayers.length < minPlayers) disabledReason = `Need ${minPlayers - activePlayers.length} more`;

  const copyLink = () => {
    const url = `${window.location.origin}/room/${room.code}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const settingItems = [
    {
      label: 'Girgits',
      value: `${room.settings?.girgitCount || 1}`,
      sub: 'Allies Aware',
    },
    {
      label: 'Rounds',
      value: `${room.settings?.roundCount || 3}`,
    },
    {
      label: 'Turn Timer',
      value: `${room.settings?.timerSeconds || 30}s`,
    },
    {
      label: 'Discussion',
      value: `${room.settings?.discussionSeconds || 90}s`,
    },
    {
      label: 'Voting',
      value: `${room.settings?.votingSeconds || 30}s`,
    },
    {
      label: 'Tie Vote',
      value: room.settings?.tieVote === 'no_elimination' ? 'No Out' : '15s Revote',
    },
  ];

  const catCount = room.settings?.enabledCategories?.length || 0;

  return (
    <div
      data-theme="girgit"
      className="flex flex-col h-full overflow-y-auto girgit-scroll text-[#f8fafc] font-sans bg-[#090b12] relative mobile-nav-clearance"
    >
      <div className="relative z-10 flex flex-col min-h-full gap-5 sm:gap-6 w-full max-w-screen-2xl mx-auto p-4 sm:p-6 lg:p-10">
        {/* ── HEADER (Flat solid colors, zero gradients) ── */}
        <header className="flex flex-col gap-4 shrink-0 border-b border-[#a5b4fc]/15 pb-5 relative z-50">
          <div className="flex items-start justify-between gap-3">
            <div className="flex flex-col gap-2.5 min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-[#1a2033] border border-[#6366f1]/45 text-[#a5b4fc] text-[10px] font-black uppercase tracking-[0.18em]">
                  Modern Girgit Lobby
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl md:text-4xl font-black tracking-tight text-[#f8fafc] leading-tight truncate">
                {room.name}
              </h1>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center px-3 py-1.5 rounded-xl bg-[#121624] border border-[#a5b4fc]/18 gap-2">
                  <span className="text-[10px] text-[#94a3b8] font-black uppercase tracking-widest">
                    Code
                  </span>
                  <span className="text-sm font-mono font-black text-[#f8fafc] tracking-widest">
                    {room.code}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={copyLink}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-[10px] font-black uppercase tracking-widest transition-colors min-h-[36px] ${
                    copied
                      ? 'bg-[#6366f1] border-[#6366f1] text-[#ffffff]'
                      : 'bg-[#1a2033] border-[#a5b4fc]/18 text-[#cbd5e1] hover:bg-[#242c44] hover:text-[#f8fafc]'
                  }`}
                >
                  {copied ? (
                    <>
                      <svg className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                      Copied!
                    </>
                  ) : (
                    <>
                      <svg className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                        <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
                      </svg>
                      Copy Link
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="pl-3 border-l border-[#a5b4fc]/15 flex items-center shrink-0">
              <UserMenu />
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              type="button"
              onClick={onLeaveRoom}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl font-black text-xs tracking-wider uppercase transition-colors bg-[#1a2033] hover:bg-[#fb7185]/20 border border-[#a5b4fc]/18 hover:border-[#fb7185]/50 text-[#cbd5e1] hover:text-[#fda4af] min-h-[42px]"
            >
              <svg className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
              Leave
            </button>

            {isHost && (
              <button
                type="button"
                onClick={onEditSettings}
                className="flex lg:hidden items-center gap-1.5 px-4 py-2.5 rounded-xl font-black text-xs tracking-wider uppercase transition-colors bg-[#1a2033] hover:bg-[#242c44] border border-[#a5b4fc]/20 text-[#f8fafc] min-h-[42px]"
              >
                Settings
              </button>
            )}

            <div className="flex-1" />

            <div className="flex flex-col items-end gap-1">
              <button
                type="button"
                onClick={onStartGame}
                disabled={!canStart}
                className={`px-6 sm:px-8 py-2.5 sm:py-3 rounded-xl font-black text-xs sm:text-sm tracking-[0.12em] uppercase transition-colors min-h-[44px] ${
                  canStart
                    ? 'bg-[#6366f1] hover:bg-[#4f46e5] active:bg-[#4338ca] text-[#ffffff]'
                    : 'bg-[#1a2033] text-[#64748b] border border-[#a5b4fc]/14 cursor-not-allowed'
                }`}
              >
                Start Game
              </button>
              {!canStart && (
                <span className="text-[10px] font-bold tracking-wider uppercase text-[#fbbf24]">
                  {disabledReason}
                </span>
              )}
            </div>
          </div>
        </header>

        {/* ── TWO-COLUMN CONTENT ── */}
        <div className="flex-1 flex flex-col lg:flex-row gap-5 sm:gap-6 min-h-0">
          {/* LEFT: Players & Spectators */}
          <div className="flex-1 flex flex-col gap-5">
            <div>
              <h2 className="text-[11px] text-[#a5b4fc] font-black tracking-[0.2em] uppercase mb-3 flex items-center justify-between">
                <span>Players in Lobby</span>
                <span className="text-[#94a3b8]">
                  {activePlayers.length} / {maxPlayers}
                </span>
              </h2>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-3">
                {activePlayers.map((p: any) => {
                  const pid = String(p.userId._id);
                  const isPlayerHost =
                    pid === hostIdStr ||
                    Boolean(room.coHosts?.some((h: any) => String(h._id || h) === pid));
                  return (
                    <div
                      key={pid}
                      className="relative flex flex-col items-center gap-2.5 p-3.5 rounded-2xl bg-[#121624] border border-[#a5b4fc]/16 hover:bg-[#1a2033] hover:border-[#6366f1]/55 transition-colors"
                    >
                      <div className="relative">
                        <img
                          src={getAvatarUrl(p.userId.avatarUrl) || getDefaultAvatarUrl(p.userId.username)}
                          alt=""
                          className={`w-12 h-12 sm:w-14 sm:h-14 rounded-full object-cover border-2 ${
                            p.isConnected
                              ? 'border-[#6366f1]'
                              : 'border-[#fb7185]/60 grayscale opacity-55'
                          }`}
                        />
                        {isPlayerHost && (
                          <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-10">
                            <svg width="18" height="14" viewBox="0 0 24 24" fill="#f59e0b">
                              <path d="M3 19c0 2 18 2 18 0L19 7l-4 5-3-9-3 9-4-5 2 12z" />
                            </svg>
                          </div>
                        )}
                        <span
                          className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-[#121624] ${
                            p.isConnected ? 'bg-[#22c55e]' : 'bg-[#fb7185]'
                          }`}
                        />
                      </div>

                      {isHost && pid !== currentUserId && (
                        <div className="absolute top-2 right-2 z-30" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={() => setOpenMenuId(openMenuId === pid ? null : pid)}
                            className="w-7 h-7 rounded-lg bg-[#1a2033] hover:bg-[#242c44] border border-[#a5b4fc]/16 flex items-center justify-center text-[#94a3b8] hover:text-[#f8fafc]"
                            title="Manage Player"
                          >
                            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01" />
                            </svg>
                          </button>

                          {openMenuId === pid && (
                            <div className="absolute top-full right-0 mt-1 w-32 bg-[#0d101b] border border-[#a5b4fc]/20 rounded-xl shadow-2xl overflow-hidden py-1 flex flex-col z-[100]">
                              {!isPlayerHost && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    onPromoteHost?.(pid);
                                    setOpenMenuId(null);
                                  }}
                                  className="px-3 py-2 text-[10px] font-bold text-left text-[#f8fafc] hover:bg-[#1a2033] uppercase tracking-wider"
                                >
                                  Make Co-Host
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  onRemovePlayer?.(pid);
                                  setOpenMenuId(null);
                                }}
                                className="px-3 py-2 text-[10px] font-bold text-left text-[#fde68a] hover:bg-[#f59e0b]/15 uppercase tracking-wider"
                              >
                                Remove
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  onKickPlayer(pid);
                                  setOpenMenuId(null);
                                }}
                                className="px-3 py-2 text-[10px] font-bold text-left text-[#fda4af] hover:bg-[#fb7185]/15 uppercase tracking-wider border-t border-[#a5b4fc]/12"
                              >
                                Kick (Ban)
                              </button>
                            </div>
                          )}
                        </div>
                      )}

                      <div className="flex flex-col items-center gap-0.5 w-full">
                        <span className="text-xs font-extrabold tracking-wide truncate w-full text-center text-[#f8fafc]">
                          {p.userId.username}
                        </span>
                        {isPlayerHost && (
                          <span className="text-[9px] font-black uppercase tracking-widest text-[#fbbf24]">
                            Host
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}

                {Array.from({ length: Math.max(0, maxPlayers - activePlayers.length) }).map((_, i) => (
                  <div
                    key={`empty-${i}`}
                    className="hidden sm:flex flex-col items-center justify-center gap-2 p-3.5 rounded-2xl bg-[#0d101b] border border-dashed border-[#a5b4fc]/12"
                  >
                    <div className="w-12 h-12 rounded-full border border-dashed border-[#a5b4fc]/20 flex items-center justify-center text-[#64748b]">
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.6} d="M12 4v16m8-8H4" />
                      </svg>
                    </div>
                    <span className="text-[10px] font-bold tracking-widest text-[#64748b] uppercase">
                      Empty
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {room.settings?.allowSpectators && spectators.length > 0 && (
              <div className="border-t border-[#a5b4fc]/14 pt-4">
                <h2 className="text-[10px] text-[#94a3b8] font-black tracking-[0.2em] uppercase mb-3">
                  Spectators ({spectators.length})
                </h2>
                <div className="flex flex-wrap gap-2">
                  {spectators.map((p: any) => (
                    <div
                      key={p.userId._id}
                      className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#121624] border border-[#a5b4fc]/16"
                    >
                      <img
                        src={getAvatarUrl(p.userId.avatarUrl) || getDefaultAvatarUrl(p.userId.username)}
                        alt=""
                        className="w-5 h-5 rounded-full object-cover"
                      />
                      <span className="text-xs font-bold text-[#cbd5e1]">{p.userId.username}</span>
                      {isHost && (
                        <button
                          type="button"
                          onClick={() => onKickPlayer(p.userId._id)}
                          className="text-[#94a3b8] hover:text-[#fda4af]"
                        >
                          ×
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* RIGHT: Game Settings Card (Desktop) */}
          <div className="hidden lg:flex w-[320px] xl:w-[340px] shrink-0 flex-col gap-4">
            <div className="rounded-2xl border border-[#a5b4fc]/16 bg-[#121624] overflow-hidden flex flex-col shrink-0">
              <div className="px-4 py-3.5 border-b border-[#a5b4fc]/14 bg-[#0d101b] flex items-center justify-between">
                <h2 className="text-xs font-black tracking-[0.14em] text-[#a5b4fc] uppercase">
                  Game Settings
                </h2>
                {isHost && (
                  <button
                    type="button"
                    onClick={onEditSettings}
                    className="px-3 py-1.5 rounded-lg bg-[#6366f1] hover:bg-[#4f46e5] text-[#ffffff] text-[10px] font-black uppercase tracking-widest transition-colors"
                  >
                    Edit
                  </button>
                )}
              </div>

              <div className="p-4 grid grid-cols-2 gap-2.5">
                {settingItems.map((item) => (
                  <div
                    key={item.label}
                    className="flex flex-col gap-1 p-3 rounded-xl bg-[#1a2033] border border-[#a5b4fc]/12"
                  >
                    <span className="text-[9px] font-bold uppercase tracking-wider text-[#94a3b8]">
                      {item.label}
                    </span>
                    <div className="flex items-baseline gap-1.5 flex-wrap">
                      <span className="text-sm font-black text-[#f8fafc]">{item.value}</span>
                      {item.sub && (
                        <span className="text-[9px] font-bold text-[#a5b4fc] uppercase">
                          {item.sub}
                        </span>
                      )}
                    </div>
                  </div>
                ))}

                <div className="col-span-2 flex flex-col gap-1 p-3 rounded-xl bg-[#1a2033] border border-[#a5b4fc]/12">
                  <span className="text-[9px] font-bold uppercase tracking-wider text-[#94a3b8]">
                    Categories (Excel Decoy Bank)
                  </span>
                  <span
                    className="text-sm font-black text-[#f8fafc] truncate"
                    title={room.settings?.enabledCategories?.join(', ')}
                  >
                    {catCount === 1
                      ? room.settings.enabledCategories[0]
                      : `${catCount} selected`}
                  </span>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-[#6366f1]/30 bg-[#121624] p-4 text-xs text-[#cbd5e1] leading-relaxed">
              No word board · Secret vs decoy word pairs · Multiple Girgits always see each other and unlock Girgit Comms · Exact-word clue = Instant Win.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
