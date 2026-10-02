import React, { useState, useMemo } from 'react';
import GirgitCountdownRing from '../components/GirgitCountdownRing';
import ChatPanel from '../../components/ChatPanel';
import { getAvatarUrl } from '../../utils/avatar';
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
  const [activeTab, setActiveTab] = useState<'chat' | 'ghost'>('chat');
  
  // Mobile clue board toggle
  const [showMobileClueBoard, setShowMobileClueBoard] = useState(false);

  // Am I eliminated/spectator?
  const me = state.players.find(p => p.id === currentUserId);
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

  const reactionEmojis: Record<string, string> = {
    sus: '🤨',
    vague: '🌫️',
    agree: '💯'
  };

  const ClueBoardContent = () => (
    <div className="flex-1 overflow-y-auto px-1 pb-4 space-y-6">
      {history.map((round, rIdx) => (
        <div key={`round-${round.roundNumber}`} className="space-y-3">
          <div className="flex items-center gap-3 py-1">
            <div className="flex-1 h-px bg-emerald-500/20" />
            <span className="text-[9px] text-emerald-400/50 font-black tracking-widest uppercase">
              Round {round.roundNumber} Clues
            </span>
            <div className="flex-1 h-px bg-emerald-500/20" />
          </div>
          
          <div className="flex flex-col gap-3">
            {round.clues.map((clue: any, cIdx: number) => {
              const p = state.players.find(pl => pl.id === clue.userId);
              const isMe = clue.userId === currentUserId;
              const isEliminated = eliminatedUserIds.has(clue.userId);
              const isSystemClue = clue.text === '*time ran out*' || clue.text === '*offline*';
              const ava = getAvatarUrl(p?.avatarUrl) || `https://api.dicebear.com/7.x/avataaars/svg?seed=${p?.username ?? cIdx}`;
              
              // Only current round allows reactions for now, to keep it relevant (or all, up to choice)
              const allowReact = round.roundNumber === state.currentRoundNumber && isAlive && !isSystemClue;

              return (
                <div key={`clue-${rIdx}-${cIdx}`} className={`flex items-start gap-3 p-3 rounded-2xl border transition-all ${isEliminated ? 'opacity-40 grayscale border-white/5 bg-white/[0.01]' : 'border-white/10 bg-white/[0.03]'}`}>
                  <div className="relative shrink-0">
                    <img src={ava} className="w-8 h-8 sm:w-10 sm:h-10 rounded-full" alt="" />
                    {isEliminated && <div className="absolute -bottom-1 -right-1 bg-black rounded-full p-0.5 text-[10px]">👻</div>}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline justify-between mb-1">
                      <span className={`text-[10px] font-black tracking-widest uppercase ${isMe ? 'text-emerald-400' : 'text-white/60'}`}>
                        {isMe ? 'You' : p?.username || 'Unknown'}
                      </span>
                    </div>
                    <div className={`text-sm sm:text-base font-bold break-words ${isSystemClue ? 'italic text-white/30 text-xs' : 'text-white/90'}`}>
                      {isSystemClue ? (clue.text === '*time ran out*' ? 'No clue (Timeout)' : 'Offline') : clue.text}
                    </div>
                    
                    {/* Reactions */}
                    {(!isSystemClue && (clue.reactions?.length > 0 || allowReact)) && (
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {(['sus', 'vague', 'agree'] as const).map(rType => {
                          const count = clue.reactions?.filter((r: any) => r.type === rType).length || 0;
                          const myReact = clue.reactions?.find((r: any) => r.type === rType && r.userId === currentUserId);
                          if (count === 0 && !allowReact) return null; // hide 0-count if can't react
                          return (
                            <button
                              key={rType}
                              disabled={!allowReact}
                              onClick={() => submitClueReaction(clue.userId, rType)}
                              className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border transition-all ${
                                myReact 
                                  ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-200' 
                                  : 'bg-black/40 border-white/10 text-white/40 hover:bg-white/10'
                              } ${!allowReact && 'cursor-default opacity-80'}`}
                            >
                              <span>{reactionEmojis[rType]}</span>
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
    <div className="flex flex-col h-full overflow-hidden relative">
      {/* ── TOP COUNTDOWN BAR ── */}
      <div className="shrink-0 flex items-center justify-between bg-black/40 border border-emerald-500/20 rounded-xl px-4 py-2 mb-4">
        <div className="flex items-center gap-3">
          <GirgitCountdownRing seconds={timeLeft} totalSeconds={discussionSeconds} size={32} strokeWidth={3} />
          <div>
            <p className="text-[9px] text-emerald-400 font-black tracking-[0.4em] uppercase">
              Discussion
            </p>
            <p className="text-xs text-white/80 font-bold truncate">
              {isUrgent ? <span className="text-orange-400 animate-pulse">Voting soon!</span> : 'Debate and find the Girgit'}
            </p>
          </div>
        </div>
        
        {/* Mobile View Clues Toggle */}
        <button 
          className="lg:hidden px-3 py-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-300 text-[10px] font-black tracking-widest uppercase"
          onClick={() => setShowMobileClueBoard(true)}
        >
          View Clues
        </button>
      </div>

      {/* ── MAIN LAYOUT (Columns on Desktop) ── */}
      <div className="flex-1 flex flex-col lg:flex-row gap-4 min-h-0 relative z-10">
        
        {/* CLUE BOARD (Desktop Panel) */}
        <div className="hidden lg:flex w-80 shrink-0 flex-col rounded-2xl bg-black/40 border border-emerald-500/20 overflow-hidden relative">
          <div className="p-4 border-b border-emerald-500/20 shrink-0 bg-black/60 z-10 shadow-md">
            <h3 className="text-xs font-black tracking-widest uppercase text-emerald-400 flex items-center gap-2">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 002-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>
              Clue Board
            </h3>
          </div>
          <div className="flex-1 overflow-hidden relative pt-2">
            <ClueBoardContent />
          </div>
        </div>

        {/* CHAT & CONTROLS */}
        <div className="flex-1 flex flex-col min-h-0 gap-4">
          
          {/* Chat Tabs & Panel */}
          <div className="flex-1 flex flex-col min-h-0 rounded-2xl border border-emerald-500/20 bg-black/40 overflow-hidden relative">
            
            {/* Tabs */}
            {amIEliminated && (
              <div className="flex shrink-0 border-b border-emerald-500/20 bg-black/60">
                <button
                  onClick={() => setActiveTab('chat')}
                  className={`flex-1 py-3 text-[10px] font-black tracking-widest uppercase transition-all ${
                    activeTab === 'chat' 
                      ? 'text-emerald-400 border-b-2 border-emerald-500 bg-emerald-500/5' 
                      : 'text-white/40 hover:text-white/60'
                  }`}
                >
                  Main Chat (Read-only)
                </button>
                <button
                  onClick={() => setActiveTab('ghost')}
                  className={`flex-1 py-3 text-[10px] font-black tracking-widest uppercase transition-all ${
                    activeTab === 'ghost' 
                      ? 'text-emerald-400 border-b-2 border-emerald-500 bg-emerald-500/5' 
                      : 'text-white/40 hover:text-white/60'
                  }`}
                >
                  👻 Ghost Chat
                </button>
              </div>
            )}

            {/* Chat Panel Wrapper */}
            <div className="flex-1 relative overflow-hidden">
              <style>{`
                /* Re-tint ChatPanel green -> emerald */
                .chat-tint-override .bg-green-500,
                .chat-tint-override .bg-emerald-500 { background-color: #10b981 !important; }
                .chat-tint-override .text-green-500,
                .chat-tint-override .text-emerald-500 { color: #c084fc !important; }
                .chat-tint-override .border-green-500 { border-color: #10b981 !important; }
                .chat-tint-override .border-green-500\\/50 { border-color: rgba(16,185,129,0.5) !important; }
                .chat-tint-override .bg-green-500\\/10 { background-color: rgba(16,185,129,0.1) !important; }
                .chat-tint-override .hover\\:bg-green-600:hover { background-color: #9333ea !important; }
              `}</style>
              
              <div className="chat-tint-override absolute inset-0">
                {activeTab === 'chat' ? (
                  <ChatPanel
                    socket={socket}
                    code={code}
                    players={state.players.map(p => p.username)}
                    currentUsername={user?.username}
                    currentUserId={currentUserId}
                    disabled={amIEliminated} // living chat is read-only for ghosts
                    eventNamePrefix="chat"
                  />
                ) : (
                  <ChatPanel
                    socket={socket}
                    code={code}
                    players={state.players.map(p => p.username)}
                    currentUsername={user?.username}
                    currentUserId={currentUserId}
                    disabled={!amIEliminated} // technically only ghosts can see this tab anyway
                    eventNamePrefix="ghost"
                  />
                )}
              </div>
            </div>
          </div>

          {/* Action Footer */}
          {isAlive && (
            <div className="shrink-0 flex items-center gap-3">
              <button
                onClick={submitDiscussionReady}
                disabled={hasMarkedReady}
                className="flex-1 py-3.5 rounded-xl font-black text-[11px] sm:text-xs tracking-widest uppercase transition-all flex items-center justify-center gap-2"
                style={hasMarkedReady ? {
                  background: 'rgba(34,197,94,0.15)',
                  border: '1px solid rgba(34,197,94,0.3)',
                  color: '#4ade80'
                } : {
                  background: 'rgba(255,255,255,0.05)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  color: 'white'
                }}
              >
                {hasMarkedReady ? '✅ Ready for Vote' : 'Mark Ready to Vote'}
              </button>
              
              {canControlGame && (
                <button
                  onClick={onCallVote}
                  className="px-5 py-3.5 rounded-xl font-black text-[11px] sm:text-xs tracking-widest uppercase transition-all"
                  style={{
                    background: 'linear-gradient(135deg, rgba(16,185,129,0.2), rgba(217,70,239,0.2))',
                    border: '1px solid rgba(16,185,129,0.4)',
                    color: '#e9d5ff'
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
        <div className="absolute inset-0 z-50 flex flex-col justify-end lg:hidden pointer-events-none">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm pointer-events-auto" onClick={() => setShowMobileClueBoard(false)} />
          <div className="h-[80%] bg-gray-900 border-t border-emerald-500/30 rounded-t-3xl flex flex-col shadow-[0_-20px_50px_rgba(0,0,0,0.5)] pointer-events-auto relative animate-[slideUp_0.3s_ease-out]">
            <div className="shrink-0 flex items-center justify-between p-4 border-b border-white/10">
              <h3 className="text-xs font-black tracking-widest uppercase text-emerald-400">Clue Board</h3>
              <button onClick={() => setShowMobileClueBoard(false)} className="p-2 bg-white/5 rounded-full text-white/50">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            <div className="flex-1 overflow-hidden pt-2">
              <ClueBoardContent />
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
