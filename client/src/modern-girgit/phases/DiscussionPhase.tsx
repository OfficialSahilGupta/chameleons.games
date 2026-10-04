import React, { useState, useMemo } from 'react';
import ChatPanel from '../../components/ChatPanel';
import { getAvatarUrl, getDefaultAvatarUrl } from '../../utils/avatar';
import { Socket } from 'socket.io-client';
import type { GirgitPublicState, GirgitWordReveal } from '../../../shared/girgit';

interface Props {
  state: GirgitPublicState;
  reveal: GirgitWordReveal | null;
  currentUserId: string;
  timeLeft: number;
  canControlGame: boolean;
  onCallVote: () => void;
  discussionSeconds: number;
  socket: Socket | null;
  code: string;
  user: any;
  submitClueReaction: (clueUserId: string, reactionType: string) => void;
  submitDiscussionReady: () => void;
}

export default function DiscussionPhase({
  state,
  reveal,
  currentUserId,
  timeLeft,
  canControlGame,
  onCallVote,
  discussionSeconds,
  socket,
  code,
  user,
  submitClueReaction,
  submitDiscussionReady,
}: Props) {
  const isUrgent = timeLeft <= 30 && timeLeft > 0;
  
  // Ghost tab toggle
  const [activeTab, setActiveTab] = useState<'chat' | 'girgit_chat'>('chat');
  
  // Mobile clue board toggle
  const [showMobileClueBoard, setShowMobileClueBoard] = useState(false);

  // Am I eliminated/spectator?
  const me = (state.players || []).find(p => p?.id === currentUserId);
  const isSpectator = me?.isSpectator;
  const amIEliminated = useMemo(() => {
    return state.pastRounds?.some((pr: any) => pr.eliminatedId === currentUserId) || isSpectator;
  }, [state.pastRounds, currentUserId, isSpectator]);

  const eliminatedUserIds = useMemo(() => {
    const set = new Set<string>();
    state.pastRounds?.forEach((pr: any) => {
      if (pr.eliminatedId) set.add(pr.eliminatedId);
    });
    return set;
  }, [state.pastRounds]);

  const history = useMemo(() => {
    const rounds: any[] = [];
    if (state.pastRounds) {
      state.pastRounds.forEach((pr: any) => rounds.push(pr));
    }
    rounds.push({
      roundNumber: state.currentRoundNumber,
      clues: state.clues || [],
      eliminatedId: null
    });
    return rounds;
  }, [state.pastRounds, state.clues, state.currentRoundNumber]);

  const hasMarkedReady = state.readyPlayers?.includes(currentUserId);
  const isAlive = !amIEliminated;

  const reactionIcons: Record<string, JSX.Element> = {
    sus: (
      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
      </svg>
    ),
    vague: (
      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
    agree: (
      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.263 21h-4.017c-.163 0-.326-.02-.485-.06L7 20m7-10V5a2 2 0 00-2-2h-.095c-.5 0-.905.405-.905.905 0 .714-.211 1.412-.608 2.006L7 11v9m7-10h-2M7 20H5a2 2 0 01-2-2v-6a2 2 0 012-2h2.5" />
      </svg>
    )
  };

  const ClueBoardContent = () => (
    <div className="absolute inset-0 overflow-y-auto px-3 sm:px-4 pb-4 space-y-4 sm:space-y-6 girgit-scroll">
      {history.map((round, rIdx) => (
        <div key={`round-${round.roundNumber}`} className="space-y-2 sm:space-y-3">
          <div className="flex items-center gap-2 sm:gap-3 py-1">
            <div className="flex-1 h-px bg-girgit-surface-2 opacity-20" />
            <span className="text-xs sm:text-sm font-semibold text-girgit-accent/80 uppercase tracking-wide">
              Round {round.roundNumber} Clues
            </span>
            <div className="flex-1 h-px bg-girgit-surface-2 opacity-20" />
          </div>
          
          <div className="flex flex-col gap-2 sm:gap-3">
            {(round.clues || []).map((clue: any, cIdx: number) => {
              if (!clue) return null;
              const p = (state.players || []).find(pl => pl?.id === clue.userId);
              const isMe = clue.userId === currentUserId;
              const isEliminated = eliminatedUserIds.has(clue.userId);
              const isSystemClue = clue.text === '*time ran out*' || clue.text === '*offline*';
              const ava = getAvatarUrl(p?.avatarUrl) || getDefaultAvatarUrl(p?.username ?? cIdx);
              
              const allowReact = round.roundNumber === state.currentRoundNumber && isAlive && !isSystemClue;

              return (
                <div key={`clue-${rIdx}-${cIdx}`} className={`flex items-start gap-2.5 sm:gap-3 p-2.5 sm:p-3 rounded-2xl border transition-all ${isEliminated ? 'opacity-40 grayscale border-white/5 bg-white/[0.01]' : 'border-white/10 bg-white/[0.03]'}`}>
                  <div className="relative shrink-0">
                    <img src={ava} className="w-8 h-8 sm:w-10 sm:h-10 rounded-full object-cover" alt="" />
                    {isEliminated && (
                      <div className="absolute -bottom-1 -right-1 bg-black/80 rounded-full p-1 border border-white/20 shadow-md">
                        <svg viewBox="0 0 512 512" fill="currentColor" className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-white/70">
                          <path d="M416 208c0-45.9-14.9-88.3-40-122.7C343.8 41.7 296 16 242.6 16 131 16 40 107 40 218.6c0 51.5 19.3 98.4 51 133.7l-42 61.2c-4 5.9-4.2 13.5-.5 19.5 3.6 6 10 9.7 17 9.7h46.6c4.6 31 31.6 55.3 64.1 55.3h160c32.5 0 59.5-24.3 64.1-55.3H448c7 0 13.4-3.7 17-9.7 3.6-6 3.5-13.6-.5-19.5l-42-61.2C454.2 316.9 472 264.4 472 208H416zM176 256c-26.5 0-48-21.5-48-48s21.5-48 48-48 48 21.5 48 48-21.5 48-48 48zm160 0c-26.5 0-48-21.5-48-48s21.5-48 48-48 48 21.5 48 48-21.5 48-48 48z"/>
                        </svg>
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 mb-0.5 sm:mb-1">
                      <span className={`text-xs font-bold tracking-wide truncate ${isMe ? 'text-girgit-accent' : (reveal?.isGirgit && reveal.girgitIds?.includes(clue.userId) && !isMe) ? 'text-girgit-accent' : 'text-white/60'}`}>
                        {isMe ? 'You' : p?.username || 'Unknown'}
                      </span>
                      {(reveal?.isGirgit && reveal.girgitIds?.includes(clue.userId) && !isMe) && (
                        <span className="px-1 py-0.5 rounded-sm bg-girgit-accent/20 border border-girgit-accent/30 text-[8px] font-black uppercase tracking-widest text-girgit-accent shrink-0">
                          Girgit
                        </span>
                      )}
                    </div>
                    <div className={`text-sm sm:text-base font-bold break-words ${isSystemClue ? 'italic text-white/30 text-[10px] sm:text-xs' : 'text-white/90'}`}>
                      {isSystemClue ? (clue.text === '*time ran out*' ? 'No clue (Timeout)' : 'Offline') : clue.text}
                    </div>
                    
                    {/* Reactions */}
                    {(!isSystemClue && (clue.reactions?.length > 0 || allowReact)) && (
                      <div className="flex flex-wrap gap-1.5 mt-1.5 sm:mt-2">
                        {(['sus', 'vague', 'agree'] as const).map(rType => {
                          const count = clue.reactions ? clue.reactions.filter((r: any) => r.type === rType).length : 0;
                          const myReact = clue.reactions ? clue.reactions.find((r: any) => r.type === rType && r.userId === currentUserId) : undefined;
                          if (count === 0 && !allowReact) return null; // hide 0-count if can't react
                          return (
                            <button
                              key={rType}
                              disabled={!allowReact}
                              onClick={() => submitClueReaction(clue.userId, rType)}
                              className={`flex items-center gap-1 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full text-[10px] sm:text-[11px] font-bold border transition-all ${
                                myReact 
                                  ? 'bg-girgit-surface-2/40 border-girgit-accent text-girgit-accent shadow-[0_0_10px_var(--girgit-accent-glow)]' 
                                  : 'bg-girgit-surface/30 border-white/10 text-white/70 hover:bg-white/10 hover:text-white'
                              } ${!allowReact && 'cursor-default opacity-80'}`}
                            >
                              {reactionIcons[rType]}
                              {count > 0 && <span>{count}</span>}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <div className="flex flex-col h-full min-h-0 overflow-hidden relative">
      {/* ── MOBILE ACTIONS ── */}
      <div className="lg:hidden shrink-0 flex items-center justify-end mb-2 sm:mb-4 w-full">
        <button 
          className="w-full sm:w-auto px-4 py-2 sm:py-1.5 rounded-xl border-2 border-girgit-accent bg-girgit-surface-2 shadow-[0_0_10px_var(--girgit-accent-glow)] text-white text-xs font-black tracking-widest uppercase transition-all hover:bg-girgit-accent hover:text-girgit-bg"
          onClick={() => setShowMobileClueBoard(true)}
        >
          View Clue Board
        </button>
      </div>

      {/* ── MAIN LAYOUT (Columns on Desktop) ── */}
      <div className="flex-1 flex flex-col lg:flex-row gap-3 sm:gap-4 min-h-0 relative z-10">
        
        {/* CLUE BOARD (Desktop Panel) */}
        <div className="hidden lg:flex w-72 xl:w-80 shrink-0 flex-col rounded-2xl bg-black/40 border border-girgit-border overflow-hidden relative">
          <div className="p-3 sm:p-4 border-b border-girgit-border shrink-0 bg-black/60 z-10 shadow-md">
            <h3 className="text-[10px] sm:text-xs font-black tracking-widest uppercase text-girgit-accent flex items-center gap-2">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 002-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>
              Clue Board
            </h3>
          </div>
          <div className="flex-1 overflow-hidden relative pt-2">
            {ClueBoardContent()}
          </div>
        </div>

        {/* CHAT & CONTROLS */}
        <div className="flex-1 flex flex-col min-h-0 gap-3 sm:gap-4">
          
          {/* Chat Tabs & Panel */}
          <div className="flex-1 flex flex-col min-h-0 rounded-2xl border border-girgit-border bg-black/40 overflow-hidden relative">
            
            {/* Tabs */}
            {reveal?.isGirgit && (
              <div className="flex shrink-0 border-b border-girgit-border bg-black/60">
                <button
                  onClick={() => setActiveTab('chat')}
                  className={`flex-1 py-2.5 sm:py-3 text-xs font-semibold transition-all ${
                    activeTab === 'chat' 
                      ? 'text-girgit-accent border-b-2 border-girgit-accent bg-girgit-surface-2/20' 
                      : 'text-white/40 hover:text-white/60'
                  }`}
                >
                  Main Chat
                </button>
                <button
                  onClick={() => setActiveTab('girgit_chat')}
                  className={`flex-1 py-2.5 sm:py-3 text-xs font-semibold transition-all ${
                    activeTab === 'girgit_chat' 
                      ? 'text-girgit-accent border-b-2 border-girgit-accent bg-girgit-surface-2/20' 
                      : 'text-white/40 hover:text-white/60'
                  }`}
                >
                  <div className="flex items-center justify-center gap-1.5 sm:gap-2">
                    <svg viewBox="0 0 24 24" fill="none" className="w-3.5 h-3.5 sm:w-4 sm:h-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M12 2C8.5 2 5 4.5 4 8c-1 3.5 1 7 4 9v3l4-2 4 2v-3c3-2 5-5.5 4-9-1-3.5-4.5-6-8-6z"/>
                      <circle cx="12" cy="10" r="2" fill="currentColor"/>
                    </svg>
                    Girgit Chat
                  </div>
                </button>
              </div>
            )}

            {/* Chat Panel Wrapper */}
            <div className="flex-1 relative overflow-hidden">
              <div className="absolute inset-0">
                {activeTab === 'chat' ? (
                  <ChatPanel
                    
                    socket={socket}
                    code={code}
                    players={(state.players || []).map(p => p?.username)}
                    currentUsername={user?.username}
                    currentUserId={currentUserId}
                    disabled={amIEliminated} // living chat is read-only for ghosts
                    eventNamePrefix="chat"
                  />
                ) : (
                  <ChatPanel
                    
                    socket={socket}
                    code={code}
                    players={(state.players || []).map(p => p?.username)}
                    currentUsername={user?.username}
                    currentUserId={currentUserId}
                    disabled={false} // girgits can always type in girgit chat
                    eventNamePrefix="girgit"
                  />
                )}
              </div>
            </div>
          </div>

          {/* Action Footer */}
          {isAlive && (
            <div className="shrink-0 flex items-center gap-2 sm:gap-3">
              <button
                onClick={submitDiscussionReady}
                disabled={hasMarkedReady}
                className="flex-1 py-3 sm:py-3.5 rounded-xl font-black text-[10px] sm:text-[11px] md:text-xs tracking-widest uppercase transition-all flex items-center justify-center gap-1.5 sm:gap-2"
                style={hasMarkedReady ? {
                  background: 'var(--girgit-accent-glow, rgba(188,166,255,0.35))',
                  border: '1px solid var(--girgit-accent-glow, rgba(188,166,255,0.35))',
                  color: "var(--girgit-accent, #BCA6FF)"
                } : {
                  background: 'rgba(255,255,255,0.05)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  color: 'white'
                }}
              >
                {hasMarkedReady ? (
                  <div className="flex items-center gap-1.5 sm:gap-2">
                    <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-girgit-accent drop-shadow-[0_0_8px_rgba(188,166,255,0.5)]" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z" clipRule="evenodd" />
                    </svg>
                    Ready for Vote
                  </div>
                ) : 'Mark Ready to Vote'}
              </button>
              
              {canControlGame && (
                <button
                  onClick={onCallVote}
                  className="px-3 sm:px-5 py-3 sm:py-3.5 rounded-xl font-black text-[10px] sm:text-[11px] md:text-xs tracking-widest uppercase transition-all"
                  style={{
                    background: 'linear-gradient(135deg, var(--girgit-accent-glow, rgba(188,166,255,0.35)), var(--girgit-accent-glow, rgba(188,166,255,0.35)))',
                    border: '1px solid var(--girgit-accent-glow, rgba(188,166,255,0.35))',
                    color: "var(--girgit-accent, #BCA6FF)"
                  }}
                >
                  Force Vote
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ── MOBILE BOTTOM SHEET (Clue Board) ── */}
      {showMobileClueBoard && (
        <div className="absolute inset-0 z-[60] flex flex-col justify-end lg:hidden pointer-events-none">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm pointer-events-auto" onClick={() => setShowMobileClueBoard(false)} />
          <div className="h-[85dvh] bg-girgit-bg border-t border-girgit-border rounded-t-3xl flex flex-col shadow-[0_-20px_50px_rgba(0,0,0,0.5)] pointer-events-auto relative animate-[slideUp_0.3s_ease-out]">
            <div className="shrink-0 flex items-center justify-between p-4 border-b border-white/10">
              <h3 className="text-xs font-black tracking-widest uppercase text-girgit-accent">Clue Board</h3>
              <button onClick={() => setShowMobileClueBoard(false)} className="p-2 bg-white/5 rounded-full text-white/50 hover:text-white hover:bg-white/10">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            <div className="flex-1 overflow-hidden pt-2 relative">
              {ClueBoardContent()}
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes slideUp {
          from { transform: translateY(100%); }
          to { transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}
