import React, { useState, useMemo } from 'react';
import { getAvatarUrl, getDefaultAvatarUrl } from '../../utils/avatar';
import type { GirgitPublicState, GirgitWordReveal } from '../../../shared/girgit';

interface Props {
  state: GirgitPublicState;
  reveal: GirgitWordReveal | null;
  currentUserId: string;
  myVote: string | null;
  timeLeft: number;
  onVote: (userId: string) => void;
  votingSeconds: number;
}

export default function VotingPhase({
  state,
  reveal,
  currentUserId,
  myVote,
  timeLeft,
  onVote,
  votingSeconds,
}: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const eliminatedUserIds = useMemo(() => {
    const set = new Set<string>();
    state.pastRounds?.forEach((pr: any) => {
      if (pr.eliminatedId) set.add(pr.eliminatedId);
    });
    return set;
  }, [state.pastRounds]);

  const amIEliminated = eliminatedUserIds.has(currentUserId) || (state.players || []).find(p => p?.id === currentUserId)?.isSpectator;

  // Only alive non-spectator players can be voted for, excluding self
  const votablePlayers = useMemo(() => {
    return (state.players || []).filter(p => !p?.isSpectator && !eliminatedUserIds.has(p.id) && p.id !== currentUserId);
  }, [state.players, eliminatedUserIds, currentUserId]);

  const aliveVotersCount = (state.players || []).filter(p => !p?.isSpectator && !eliminatedUserIds.has(p.id)).length;
  const votedCount = (state.votes || []).length;

  const isUrgent = timeLeft <= 10 && timeLeft > 0;

  const handleConfirm = () => {
    if (selectedId && !myVote && !amIEliminated) {
      onVote(selectedId);
    }
  };

  return (
    <div className="flex flex-col h-full overflow-hidden relative">
      {/* ── VOTING STATUS BAR ── */}
      <div className="shrink-0 flex items-center justify-between bg-black/40 border border-girgit-border rounded-xl px-3 sm:px-4 py-2.5 sm:py-3 mb-3 sm:mb-4 shadow-md">
        <div className="text-white/80 font-bold text-xs sm:text-sm">
          Whose clue was the vaguest?
        </div>
        <div className="text-right">
          <p className="text-[9px] sm:text-[10px] text-girgit-accent font-black tracking-[0.4em] uppercase">Status</p>
          <p className="text-[10px] sm:text-xs text-white font-bold">{votedCount} / {aliveVotersCount} Voted</p>
        </div>
      </div>

      {/* ── VOTING GRID ── */}
      <div className="flex-1 overflow-y-auto px-1 sm:px-4 pb-4 sm:pb-6 girgit-scroll">
        {amIEliminated && (
          <div className="mb-3 sm:mb-4 p-2.5 sm:p-3 rounded-xl bg-white/5 border border-white/10 text-center">
            <span className="text-[9px] sm:text-[10px] text-white/40 font-black tracking-widest uppercase">
              You are eliminated. Spectating vote.
            </span>
          </div>
        )}
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4 p-1 sm:p-2">
          {votablePlayers.map(p => {
            const isSelected = selectedId === p.id;
            const clue = (state.clues || []).find(c => c?.userId === p.id);
            const ava = getAvatarUrl(p?.avatarUrl) || getDefaultAvatarUrl(p?.username);
            const isSystemClue = !clue || clue.text === '*time ran out*' || clue.text === '*offline*';
            
            const votersForThisPlayer = (state.votes || []).filter(v => v.votedForId === p.id).map(v => 
              (state.players || []).find(pl => pl?.id === v.voterId)
            ).filter(Boolean);

            return (
              <button
                key={p.id}
                disabled={!!myVote || amIEliminated}
                onClick={() => setSelectedId(p.id)}
                className={`group flex items-center gap-3 sm:gap-4 p-3 sm:p-4 rounded-2xl sm:rounded-3xl border text-left transition-all relative shadow-md ${
                  isSelected 
                    ? 'border-girgit-accent bg-girgit-surface-2/40 shadow-[0_0_30px_rgba(188,166,255,0.15)] ring-2 ring-girgit-accent/50 z-10' 
                    : myVote 
                      ? 'border-white/5 bg-white/[0.02] opacity-50' 
                      : 'border-white/10 bg-white/[0.03] hover:bg-white/10 hover:border-white/20 hover:shadow-lg'
                }`}
              >
                <img src={ava} className={`w-10 h-10 sm:w-12 sm:h-12 rounded-full border shrink-0 object-cover ${isSelected ? 'border-girgit-accent' : 'border-white/10'}`} alt="" />
                
                <div className="flex-1 min-w-0 py-0.5">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[11px] sm:text-xs font-bold tracking-wide text-white/60 truncate">
                      {p?.username}
                    </span>
                    {(reveal?.isGirgit && reveal.girgitIds?.includes(p.id)) && (
                      <span className="px-1.5 py-0.5 rounded-md bg-girgit-accent/20 border border-girgit-accent/30 text-[8px] sm:text-[9px] font-black uppercase tracking-widest text-girgit-accent shrink-0">
                        Girgit
                      </span>
                    )}
                  </div>
                  <div className={`text-sm sm:text-base font-bold break-words ${isSystemClue ? 'italic text-white/30 text-[10px] sm:text-xs' : 'text-white/90'}`}>
                    {isSystemClue ? (clue?.text === '*time ran out*' ? 'No clue (Timeout)' : 'Offline') : clue.text}
                  </div>
                  
                  {votersForThisPlayer.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-2 sm:mt-2.5">
                      {votersForThisPlayer.map((voter: any) => (
                        <span 
                          key={`voter-${voter.id}`}
                          className="text-[9px] sm:text-[10px] font-bold px-2 py-0.5 bg-black/60 text-white/70 rounded-md border border-white/10 truncate max-w-[80px] sm:max-w-[100px]"
                        >
                          {voter.username}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                
                {/* Selection Checkmark */}
                <div className={`shrink-0 flex items-center justify-center w-6 h-6 sm:w-7 sm:h-7 rounded-full border-2 transition-all ${
                  isSelected 
                    ? 'bg-girgit-accent border-girgit-accent text-white shadow-[0_0_15px_var(--girgit-accent-glow)] scale-100' 
                    : 'bg-black/40 border-white/20 text-transparent scale-90 opacity-0 group-hover:opacity-50'
                }`}>
                  <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── ACTION FOOTER ── */}
      {!amIEliminated && (
        <div className="shrink-0 pt-3 sm:pt-4 flex gap-2 sm:gap-3 z-20 relative">
          <button
            onClick={() => {
              if (!myVote && !amIEliminated) onVote('skip');
            }}
            disabled={!!myVote}
            className="w-1/3 sm:w-1/4 py-3 sm:py-4 rounded-xl font-black text-[10px] sm:text-xs tracking-widest uppercase transition-all flex items-center justify-center border bg-white/5 border-white/10 text-white/50 hover:bg-white/10 hover:text-white disabled:opacity-40"
          >
            {myVote === 'skip' ? 'Skipped' : 'Skip'}
          </button>
          
          <button
            onClick={handleConfirm}
            disabled={!selectedId || !!myVote}
            className="flex-1 py-3 sm:py-4 rounded-xl font-black text-[10px] sm:text-xs tracking-widest uppercase transition-all flex items-center justify-center gap-1.5 sm:gap-2 disabled:opacity-40"
            style={myVote ? {
              background: 'var(--girgit-accent-glow, rgba(188,166,255,0.35))',
              border: '1px solid var(--girgit-accent-glow, rgba(188,166,255,0.35))',
              color: "var(--girgit-accent, #BCA6FF)"
            } : selectedId ? {
              background: 'linear-gradient(135deg, var(--girgit-muted, #594D99), var(--girgit-accent, #BCA6FF))',
              border: '1px solid var(--girgit-accent, #BCA6FF)',
              color: 'white',
              boxShadow: '0 0 20px var(--girgit-accent-glow, rgba(188,166,255,0.35))'
            } : {
              background: 'rgba(255,255,255,0.05)',
              border: '1px solid rgba(255,255,255,0.1)',
              color: 'rgba(255,255,255,0.3)'
            }}
          >
            {myVote ? (
              <div className="flex items-center gap-1.5 sm:gap-2">
                <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-girgit-accent drop-shadow-[0_0_8px_rgba(188,166,255,0.5)]" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z" clipRule="evenodd" />
                </svg>
                Vote Locked
              </div>
            ) : selectedId ? 'Confirm Vote' : 'Select a player'}
          </button>
        </div>
      )}
    </div>
  );
}
