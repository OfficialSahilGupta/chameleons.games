import React, { useState, useRef, useEffect } from 'react';
import { getAvatarUrl, getDefaultAvatarUrl } from '../../utils/avatar';

interface Player {
  id: string;
  username: string;
  avatarUrl?: string;
  isOnline: boolean;
  isSpectator: boolean;
}

interface Props {
  room: any;
  players: Player[];
  currentUserId: string;
  onKickPlayer: (id: string) => void;
  onRemovePlayer?: (id: string) => void;
  onPromoteHost?: (id: string) => void;
}

export default function GamePlayersMenu({ room, players, currentUserId, onKickPlayer, onRemovePlayer, onPromoteHost }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const isHost = String(room.hostId._id || room.hostId) === String(currentUserId);
  const isCoHost = room.coHosts?.some((id: any) => String(id._id || id) === String(currentUserId));
  const canControl = isHost || isCoHost;

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setOpenMenuId(null);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const activePlayers = players.filter(p => !p.isSpectator);
  const spectators = players.filter(p => p.isSpectator);

  return (
    <div className="relative z-[60]" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center justify-center gap-1.5 px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/20 transition-all rounded-xl shadow-sm text-white"
        title="Players"
      >
        <svg className="w-4 h-4 text-white/70" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
        </svg>
        <span className="text-[10px] sm:text-xs font-bold">{players.length}</span>
      </button>

      {isOpen && (
        <div className="absolute top-full right-0 mt-2 w-64 sm:w-72 bg-girgit-surface border border-girgit-border rounded-2xl shadow-2xl overflow-hidden py-2 flex flex-col z-[100] backdrop-blur-xl max-h-[70vh] overflow-y-auto girgit-scroll">
          <div className="px-4 py-2 border-b border-white/5 mb-2">
            <h3 className="text-xs font-black tracking-widest text-girgit-accent uppercase">Players</h3>
          </div>

          <div className="flex flex-col gap-1 px-2">
            {activePlayers.map((p) => {
              const isPlayerHost = String(p.id) === String(room.hostId._id || room.hostId) || (room.coHosts && room.coHosts.some((h: any) => String(h._id || h) === String(p.id)));
              const isSelf = p.id === currentUserId;
              
              return (
                <div key={p.id} className="relative flex items-center justify-between p-2 rounded-xl hover:bg-white/5 transition-colors group">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="relative shrink-0">
                      <img
                        src={getAvatarUrl(p.avatarUrl) || getDefaultAvatarUrl(p.username)}
                        alt="avatar"
                        className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full object-cover border ${isPlayerHost ? 'border-amber-400/80 shadow-[0_0_10px_rgba(251,191,36,0.3)]' : 'border-white/10'} ${!p.isOnline ? 'grayscale opacity-50' : ''}`}
                      />
                      {isPlayerHost && (
                        <div className="absolute -top-1.5 left-1/2 -translate-x-1/2 z-10 drop-shadow-[0_1px_3px_rgba(251,191,36,0.5)]">
                          <svg width="12" height="10" viewBox="0 0 24 24" fill="#FBBF24" stroke="#B45309" strokeWidth="1.5">
                            <path d="M3 19c0 2 18 2 18 0L19 7l-4 5-3-9-3 9-4-5 2 12z" />
                          </svg>
                        </div>
                      )}
                      {!p.isOnline && (
                        <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-red-500 rounded-full border border-girgit-surface" title="Offline" />
                      )}
                    </div>
                    <div className="flex flex-col min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] sm:text-xs font-bold text-white/90 truncate">{p.username}</span>
                        {isSelf && <span className="text-[8px] font-black tracking-widest text-white/40 uppercase shrink-0">(You)</span>}
                      </div>
                      {isPlayerHost && <span className="text-[8px] font-black tracking-widest text-amber-400 uppercase">Host</span>}
                    </div>
                  </div>

                  {canControl && !isSelf && (
                    <div className="relative shrink-0">
                      <button
                        onClick={() => setOpenMenuId(openMenuId === p.id ? null : p.id)}
                        className="w-6 h-6 rounded-full hover:bg-white/10 flex items-center justify-center text-white/50 hover:text-white transition-colors"
                      >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
                        </svg>
                      </button>

                      {openMenuId === p.id && (
                        <div className="absolute top-full right-0 mt-1 w-32 bg-girgit-surface-2 border border-girgit-border rounded-xl shadow-xl overflow-hidden py-1 z-[110] backdrop-blur-xl">
                          {!isPlayerHost && (
                            <button
                              onClick={() => { onPromoteHost?.(p.id); setOpenMenuId(null); }}
                              className="w-full px-3 py-2 text-[9px] font-bold text-left text-girgit-text hover:bg-white/5 uppercase tracking-wider transition-colors"
                            >
                              Make Co-Host
                            </button>
                          )}
                          <button
                            onClick={() => { onRemovePlayer?.(p.id); setOpenMenuId(null); }}
                            className="w-full px-3 py-2 text-[9px] font-bold text-left text-orange-400 hover:bg-orange-500/10 uppercase tracking-wider transition-colors border-t border-white/5"
                          >
                            Remove
                          </button>
                          <button
                            onClick={() => { onKickPlayer?.(p.id); setOpenMenuId(null); }}
                            className="w-full px-3 py-2 text-[9px] font-bold text-left text-red-400 hover:bg-red-500/10 uppercase tracking-wider transition-colors border-t border-white/5"
                          >
                            Kick (Ban)
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {spectators.length > 0 && (
            <>
              <div className="px-4 py-2 border-b border-t border-white/5 mt-2 mb-2">
                <h3 className="text-[10px] font-black tracking-widest text-white/40 uppercase">Spectators</h3>
              </div>
              <div className="flex flex-col gap-1 px-2">
                {spectators.map((p) => {
                  const isSelf = p.id === currentUserId;
                  return (
                    <div key={p.id} className="relative flex items-center justify-between p-2 rounded-xl hover:bg-white/5 transition-colors group opacity-70 hover:opacity-100">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={getAvatarUrl(p.avatarUrl) || getDefaultAvatarUrl(p.username)}
                          alt="avatar"
                          className="w-6 h-6 rounded-full grayscale opacity-80"
                        />
                        <span className="text-[10px] font-bold text-white/70 truncate">{p.username} {isSelf && '(You)'}</span>
                      </div>
                      
                      {canControl && !isSelf && (
                        <div className="relative shrink-0">
                          <button
                            onClick={() => setOpenMenuId(openMenuId === p.id ? null : p.id)}
                            className="w-6 h-6 rounded-full hover:bg-white/10 flex items-center justify-center text-white/50 hover:text-white transition-colors"
                          >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
                            </svg>
                          </button>

                          {openMenuId === p.id && (
                            <div className="absolute top-full right-0 mt-1 w-32 bg-girgit-surface-2 border border-girgit-border rounded-xl shadow-xl overflow-hidden py-1 z-[110] backdrop-blur-xl">
                              <button
                                onClick={() => { onKickPlayer?.(p.id); setOpenMenuId(null); }}
                                className="w-full px-3 py-2 text-[9px] font-bold text-left text-red-400 hover:bg-red-500/10 uppercase tracking-wider transition-colors"
                              >
                                Kick (Ban)
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
