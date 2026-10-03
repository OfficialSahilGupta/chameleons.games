import React, { useState, useMemo } from 'react';
import { getAvatarUrl, getDefaultAvatarUrl } from '../../utils/avatar';
import GirgitCountdownRing from '../components/GirgitCountdownRing';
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
      {/* ── HIGHLIGHTED TIMER & VOTING STATUS ── */}
      <div className="shrink-0 relative overflow-hidden rounded-2xl border border-girgit-accent/30 bg-gradient-to-r from-girgit-surface-2 to-girgit-surface p-4 mb-4 shadow-[0_0_20px_var(--girgit-accent-glow)] flex flex-col sm:flex-row items-center justify-between gap-4">
        {/* Glow backdrop */}
        <div className="absolute inset-0 bg-girgit-accent/10 animate-pulse mix-blend-overlay pointer-events-none"></div>
        
        <div className="relative z-10 flex items-center gap-4 w-full sm:w-auto">
          <div className="relative shadow-[0_0_15px_var(--girgit-accent-glow)] rounded-full shrink-0">
            <GirgitCountdownRing seconds={timeLeft} totalSeconds={votingSeconds} size={64} strokeWidth={4} />
          </div>
          <div>
            <p className="text-xs sm:text-sm text-girgit-accent font-black tracking-[0.3em] uppercase drop-shadow-md">
              {state.isRevote ? 'Tie Revote' : 'Voting'}
            </p>
            <p className="text-sm sm:text-base text-white font-bold mt-0.5 drop-shadow-md">
              Whose clue was the vaguest?
            </p>
          </div>
        </div>
        
        <div className="relative z-10 sm:text-right shrink-0 bg-black/40 px-4 py-2 rounded-xl border border-white/10 w-full sm:w-auto flex justify-between sm:block">
          <p className="text-[9px] sm:text-[10px] text-girgit-accent font-black tracking-[0.4em] uppercase">Status</p>
          <p className="text-sm sm:text-base text-white font-black">{votedCount} / {aliveVotersCount} Voted</p>
        </div>
      </div>

      {/* ── VOTING GRID ── */}
      <div className="flex-1 overflow-y-auto px-1 pb-4">
        {amIEliminated && (
          <div className="mb-4 p-3 rounded-xl bg-white/5 border border-white/10 text-center">
            <span className="text-[10px] text-white/40 font-black tracking-widest uppercase">
              You are eliminated. Spectating vote.
            </span>
          </div>
        )}
        
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                className={`flex items-start gap-3 p-3 rounded-2xl border text-left transition-all ${
                  isSelected 
                    ? 'border-girgit-accent bg-girgit-surface-2/40 ring-2 ring-girgit-accent-glow' 
                    : myVote 
                      ? 'border-white/5 bg-white/[0.02] opacity-50' 
                      : 'border-white/10 bg-white/[0.05] hover:bg-white/10 hover:border-white/20'
                }`}
              >
                <img src={ava} className="w-10 h-10 rounded-full shrink-0 object-cover" alt="" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 mb-1">
                    <div className="text-[10px] font-black tracking-widest uppercase text-white/60">
                      {p?.username}
                    </div>
                    {(reveal?.isGirgit && reveal.girgitIds?.includes(p.id)) && (
                      <span className="px-1 py-0.5 rounded-sm bg-girgit-accent/20 border border-girgit-accent/30 text-[8px] font-black uppercase tracking-widest text-girgit-accent">
                        Girgit
                      </span>
                    )}
                  </div>
                  <div className={`text-sm font-bold break-words ${isSystemClue ? 'italic text-white/30 text-xs' : 'text-white/90'}`}>
                    {isSystemClue ? (clue?.text === '*time ran out*' ? 'No clue (Timeout)' : 'Offline') : clue.text}
                  </div>
                  
                  {votersForThisPlayer.length > 0 && (
                    <div className="flex -space-x-1.5 mt-2">
                      {votersForThisPlayer.map((voter: any) => (
                        <img 
                          key={`voter-${voter.id}`}
                          src={getAvatarUrl(voter.avatarUrl) || getDefaultAvatarUrl(voter.username)}
                          className="w-5 h-5 rounded-full border-2 border-girgit-bg object-cover"
                          title={`${voter.username} voted for ${p?.username}`}
                          alt={voter.username}
                        />
                      ))}
                    </div>
                  )}
                </div>
                
                {isSelected && !myVote && (
                  <div className="shrink-0 flex items-center justify-center w-6 h-6 rounded-full bg-girgit-accent text-white shadow-[0_0_15px_var(--girgit-accent-glow)] mt-2">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── ACTION FOOTER ── */}
      {!amIEliminated && (
        <div className="shrink-0 pt-4 flex gap-3">
          <button
            onClick={() => {
              if (!myVote && !amIEliminated) onVote('skip');
            }}
            disabled={!!myVote}
            className="w-1/3 sm:w-1/4 py-4 rounded-xl font-black text-xs tracking-widest uppercase transition-all flex items-center justify-center border bg-white/5 border-white/10 text-white/50 hover:bg-white/10 hover:text-white disabled:opacity-40"
          >
            {myVote === 'skip' ? 'Skipped' : 'Skip'}
          </button>
          
          <button
            onClick={handleConfirm}
            disabled={!selectedId || !!myVote}
            className="flex-1 py-4 rounded-xl font-black text-xs tracking-widest uppercase transition-all flex items-center justify-center gap-2 disabled:opacity-40"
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
            {myVote ? '✅ Vote Locked' : selectedId ? 'Confirm Vote' : 'Select a player'}
          </button>
        </div>
      )}
    </div>
  );
}
