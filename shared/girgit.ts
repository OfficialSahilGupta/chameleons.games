/**
 * shared/girgit.ts — Canonical TypeScript types for Modern Girgit mode.
 * Imported by both client and server (where TypeScript is used).
 */

// ── PHASES ──────────────────────────────────────────────────────────────────

export type GirgitPhase =
  | 'LOBBY'
  | 'ROLE_REVEAL'
  | 'CLUE_TURNS'
  | 'DISCUSSION'
  | 'VOTING'
  | 'ELIMINATION'
  | 'NEXT_ROUND'
  | 'GAME_OVER';

// (Legacy phase names mapped directly to the uppercase GirgitPhase now)

// ── ENTITIES ─────────────────────────────────────────────────────────────────

export interface GirgitPlayer {
  id: string;
  username: string;
  avatarUrl?: string;
  score: number;
  isOnline: boolean;
  isSpectator: boolean;
}

export interface GirgitClue {
  userId: string;
  text: string;
  submittedAt: string; // ISO date string
  reactions?: { userId: string; type: string }[];
}

export interface GirgitVote {
  voterId: string;
  votedForId: string;
}

// ── HOST SETTINGS ─────────────────────────────────────────────────────────────

export interface GirgitRoomSettings {
  gameMode: 'girgit';
  maxPlayers: number;
  minPlayers: number;
  roundCount: number;         // 3 | 5 | 7
  timerSeconds: number;       // clue timer per player
  discussionSeconds: number;
  votingSeconds: number;
  enabledCategories: string[];
  isPrivate: boolean;
  password?: string;
  allowSpectators: boolean;
  girgitCount: number;
  girgitAwareness: 'blind' | 'aware';
  girgitsKnowEachOther: boolean;
  wordCloseness: 'easy' | 'medium' | 'hard';
  girgitWordAssignment: 'same' | 'different';
  tieVote: 'no_elimination' | 'revote';
  lastChanceGuess: boolean;
}


// ── PUBLIC BROADCAST STATE ────────────────────────────────────────────────────

/**
 * Sanitized state broadcast to ALL players.
 * Secret info (words, role IDs) hidden until ELIMINATION / GAME_OVER.
 */
export interface GirgitPublicState {
  phase: GirgitPhase;
  currentRoundNumber: number;
  totalRounds: number;
  category: string | null;
  boardWords: string[];
  clueOrder: string[];            // userId[] – the turn order
  currentClueIndex: number;
  currentClueTurnUserId: string | null;
  clues: GirgitClue[];
  pastRounds: any[];
  pastClues?: { round: number; clues: { userId: string; text: string }[] }[];
  votes: GirgitVote[];
  players: GirgitPlayer[];
  settings: GirgitRoomSettings;
  deadlineTs: number | null;      // Unix ms timestamp; clients compute countdown
  readyPlayers?: string[];
  eliminatedIds?: string[];
  history?: any[];
  scoreDeltas?: Record<string, number>;
  outcome?: string | null;

  // Only non-null at reveal / game_over
  girgitIds: string[];
  secretWord: string | null;
  girgitWord: string | null;

  // Set during ELIMINATION broadcast extra payload
  eliminatedId?: string | null;
  isGirgitEliminated?: boolean | null;

  // Win state
  winner?: 'girgits' | 'agents' | null;
  winnerClueUserId?: string | null; // set when a Girgit wins by submitting the exact secret word as their clue
  isRevote?: boolean;

  // Legacy compat fields (may be present from GirgitEngine.js)
  endsAt?: number;
}

// ── PRIVATE REVEAL ─────────────────────────────────────────────────────────────

/**
 * Sent privately (socket room `user:<id>`) after role assignment.
 * Reconnecting players also receive this.
 */
export interface GirgitWordReveal {
  category: string;
  boardWords: string[];
  isGirgit: boolean;
  word: string | null;          // The player's secret word (agent) or decoy (girgit)
  girgitIds: string[];          // Non-empty only for Girgits (they see ally IDs)
  /** Alias: same as girgitIds for clarity in client code */
  allyIds?: string[];
}

// ── SOCKET EVENTS ─────────────────────────────────────────────────────────────

// Client → Server
export interface GirgitClueSubmitPayload {
  code: string;
  text: string;
}

export interface GirgitVoteSubmitPayload {
  code: string;
  votedForId: string;
}

export interface GirgitCallVotePayload {
  code: string;
}

// Server → Client
export interface GirgitClueTurnPayload {
  currentUserId: string;
}

export interface GirgitClueSubmittedPayload {
  userId: string;
  text: string;
}

export interface GirgitVoteSubmittedPayload {
  userId: string;
  votes: GirgitVote[];
}
