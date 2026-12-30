/**
 * useGirgitGame.ts — Custom React hook for the Modern Girgit game.
 *
 * Subscribes to all `girgit:*` socket events, manages local state,
 * and exposes action callbacks. Handles reconnect by re-requesting state
 * on mount and re-hydrating from the broadcast.
 */
import { useState, useEffect, useRef, useCallback } from 'react';
import { Socket } from 'socket.io-client';
import type {
  GirgitPublicState,
  GirgitWordReveal,
  GirgitClue,
  GirgitVote,
} from '../../shared/girgit';

export interface GirgitGameAPI {
  // State
  gameState: GirgitPublicState | null;
  myReveal: GirgitWordReveal | null;
  timeLeft: number;                 // seconds remaining in current timer
  myVote: string | null;
  hasSubmittedClue: boolean;
  scoreDeltas: Record<string, number>;
  showDeltas: boolean;

  // Actions
  submitClue: (text: string) => void;
  submitVote: (votedForId: string) => void;
  submitClueReaction: (clueUserId: string, reactionType: string) => void;
  submitDiscussionReady: () => void;
  submitGirgitGuess: (word: string) => void;
  callVote: () => void;
  nextRound: () => void;
  playAgain: () => void;
}

export function useGirgitGame(
  socket: Socket | null,
  code: string,
  userId: string,
): GirgitGameAPI {
  const [gameState, setGameState] = useState<GirgitPublicState | null>(null);
  const [myReveal, setMyReveal] = useState<GirgitWordReveal | null>(null);
  const [timeLeft, setTimeLeft] = useState(0);
  const [myVote, setMyVote] = useState<string | null>(null);
  const [hasSubmittedClue, setHasSubmittedClue] = useState(false);

  // Score animation
  const [scoreDeltas, setScoreDeltas] = useState<Record<string, number>>({});
  const [showDeltas, setShowDeltas] = useState(false);
  const prevScoresRef = useRef<Record<string, number>>({});
  const prevPhaseRef = useRef<string | null>(null);

  // Countdown timer
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const startTimer = useCallback((endsAt: number) => {
    if (timerRef.current) clearInterval(timerRef.current);
    const update = () => {
      const remaining = Math.max(0, Math.floor((endsAt - Date.now()) / 1000));
      setTimeLeft(remaining);
      if (remaining <= 0 && timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
    update();
    timerRef.current = setInterval(update, 1000);
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  // Reset per-round local state when the phase changes
  const resetRoundState = useCallback((phase: string) => {
    if (phase === 'CLUE_TURNS' || phase === 'ROLE_REVEAL') {
      setHasSubmittedClue(false);
      setMyVote(null);
    }
    if (phase === 'VOTING') {
      setMyVote(null);
    }
  }, []);

  useEffect(() => {
    if (!socket) return;

    // Request current state on mount (handles reconnect)
    socket.emit('game:requestState', { code });

    const handleState = (state: GirgitPublicState) => {
      if (!state) return;

      // Score delta animation
      const newScores: Record<string, number> = {};
      state.players?.forEach((p) => { newScores[p.id] = p.score || 0; });

      if (state.phase === 'ELIMINATION' && prevPhaseRef.current !== 'ELIMINATION') {
        const deltas: Record<string, number> = {};
        state.players?.forEach((p) => {
          deltas[p.id] = (p.score || 0) - (prevScoresRef.current[p.id] || 0);
        });
        setScoreDeltas(state.scoreDeltas || deltas);
        setShowDeltas(true);
      } else if (state.phase !== 'ELIMINATION') {
        setShowDeltas(false);
      }

      prevScoresRef.current = newScores;

      // Reset local ephemeral state on phase change
      if (state.phase !== prevPhaseRef.current) {
        resetRoundState(state.phase);
        prevPhaseRef.current = state.phase;
      }

      // Start/update countdown
      const deadline = state.deadlineTs ?? state.endsAt ?? null;
      if (deadline) {
        startTimer(deadline);
      } else {
        setTimeLeft(0);
        if (timerRef.current) {
          clearInterval(timerRef.current);
          timerRef.current = null;
        }
      }

      setGameState(state);
    };

    const handleWordReveal = (reveal: GirgitWordReveal) => {
      setMyReveal(reveal);
    };

    const handleVoteSubmitted = ({ userId: payloadUserId, votes }: { userId: string; votes: GirgitVote[] }) => {
      setGameState(prev => {
        if (!prev) return prev;
        return { ...prev, votes };
      });
      if (payloadUserId === userId) {
        // Update myVote if server echoes our own vote
        const myVoteData = votes.find((v) => v.voterId === userId);
        if (myVoteData) setMyVote(myVoteData.votedForId);
      }
    };

    const handleRefreshRoles = () => {
      socket.emit('game:requestState', { code });
    };

    socket.on('girgit:state', handleState);
    socket.on('girgit:word_reveal', handleWordReveal);
    socket.on('girgit:vote_submitted', handleVoteSubmitted);
    socket.on('girgit:refresh_roles', handleRefreshRoles);

    return () => {
      socket.off('girgit:state', handleState);
      socket.off('girgit:word_reveal', handleWordReveal);
      socket.off('girgit:vote_submitted', handleVoteSubmitted);
      socket.off('girgit:refresh_roles', handleRefreshRoles);
    };
  }, [socket, code, startTimer, resetRoundState, userId]);

  // ── Actions ──────────────────────────────────────────────────────────────

  const submitClue = useCallback(
    (text: string) => {
      if (!socket || !text.trim()) return;
      socket.emit('girgit:clue:submit', { code, text: text.trim() });
      setHasSubmittedClue(true);
    },
    [socket, code],
  );

  const submitVote = useCallback(
    (votedForId: string) => {
      if (!socket) return;
      socket.emit('girgit:vote:submit', { code, votedForId });
      setMyVote(votedForId);
    },
    [socket, code],
  );

  const callVote = useCallback(() => {
    // Disabled per canonical free4talk rules: voting starts when all online alive players click Ready to Vote or timer expires.
  }, []);

  const submitClueReaction = useCallback((clueUserId: string, reactionType: string) => {
    socket?.emit('girgit:clue_reaction', { code, clueUserId, reactionType });
  }, [socket, code]);

  const submitDiscussionReady = useCallback(() => {
    socket?.emit('girgit:discussion_ready', { code });
  }, [socket, code]);

  const submitGirgitGuess = useCallback((word: string) => {
    socket?.emit('girgit:guess_word', { code, word });
  }, [socket, code]);

  const nextRound = useCallback(() => {
    socket?.emit('room:nextRound', { code });
  }, [socket, code]);

  const playAgain = useCallback(() => {
    socket?.emit('room:playAgain', { code });
  }, [socket, code]);

  return {
    gameState,
    myReveal,
    timeLeft,
    myVote,
    hasSubmittedClue,
    scoreDeltas,
    showDeltas,
    submitClue,
    submitVote,
    submitClueReaction,
    submitDiscussionReady,
    submitGirgitGuess,
    callVote,
    nextRound,
    playAgain,
  };
}
