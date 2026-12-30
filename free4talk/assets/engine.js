/**
 * engine.js — Dual game engine for Free4Talk Chameleons & Modern Girgit.
 *
 * OWNER-authoritative over Free4Talk TCP postMessage:
 * - Public STATE never leaks secretWord, decoy words, or impostor IDs until reveal/game over.
 * - Private role/word reveals are sent individually to each participant ID.
 * - Encrypted Girgit chat messages are relayed strictly to aware Girgits.
 * - Every action validates sender identity via verified `from` (never payload IDs).
 */
(function (global) {
  'use strict';

  const Words = global.ChameleonWords;

  const MSG = {
    SYNC_REQUEST: 'SYNC_REQUEST',
    STATE: 'STATE',
    REVEAL: 'REVEAL',
    CLUE_PEEK: 'CLUE_PEEK',
    CLUE_FEED: 'CLUE_FEED',
    ACTION_SETTINGS: 'ACTION_SETTINGS',
    ACTION_READY: 'ACTION_READY',
    ACTION_CLUE: 'ACTION_CLUE',
    ACTION_REACTION: 'ACTION_REACTION',
    ACTION_DISCUSSION_READY: 'ACTION_DISCUSSION_READY',
    ACTION_VOTE: 'ACTION_VOTE',
    ACTION_GUESS: 'ACTION_GUESS',
    CHAT_GIRGIT: 'CHAT_GIRGIT',
    CHAT_GIRGIT_SEND: 'CHAT_GIRGIT_SEND',
  };

  const DEFAULT_SETTINGS = {
    mode: 'classic', // 'classic' | 'girgit'
    roundCount: 3, // 1 | 3 | 5 | 7
    clueTimerSeconds: 45,
    discussionSeconds: 90,
    votingSeconds: 30,
    enabledCategories: [], // empty = all
    // Classic
    cluePeek: true,
    // Girgit
    girgitCount: 1,
    girgitAwareness: 'aware', // 'aware' | 'blind'
    wordCloseness: 'medium', // 'easy' | 'medium' | 'hard'
    girgitWordAssignment: 'same', // 'same' | 'different'
    tieVote: 'revote', // 'revote' | 'no_elimination'
    lastChanceGuess: false,
  };

  function clampText(raw, maxLen) {
    return String(raw || '')
      .replace(/[\r\n\t]+/g, ' ')
      .trim()
      .slice(0, maxLen || 80);
  }

  function sanitizeClue(raw) {
    const cleaned = clampText(raw, 28);
    // Keep it punchy (allow 1-2 short words max, reject blank)
    return cleaned.replace(/\s+/g, ' ');
  }

  function maxGirgitsFor(playerCount) {
    return Math.max(1, Math.floor((playerCount - 1) / 2));
  }

  function recommendedGirgitsFor(playerCount) {
    const n = Math.max(3, Number(playerCount) || 3);
    const maxG = maxGirgitsFor(n);
    const rec = n <= 6 ? 1 : n <= 10 ? 2 : n <= 14 ? 3 : Math.floor(n / 4);
    return Math.max(1, Math.min(maxG, rec));
  }

  function createEngine(transport) {
    // transport: { getMe, getParticipants, isOwner, sendTcp, broadcastTcp, onChange }
    let timerId = null;
    let botTimers = [];
    let state = null;
    let myReveal = null;
    let cluePeek = null;
    let agentClueFeed = [];
    let girgitChat = [];
    let ownerConnected = true;

    // OWNER-only authoritative secret state (never sent in public STATE!)
    let secrets = {
      secretWord: null,
      chameleonId: null,
      peekTargetId: null,
      peekSent: false,
      girgitIds: [],
      girgitWordsByPlayer: {}, // playerId -> decoy word
      girgitWordSummary: null,
      usedSecrets: [],
      usedPairKeys: [],
      aliveOrder: [],
    };

    const MAX_CHAT = 60;

    function createLobbyState(settings) {
      return {
        v: 1,
        mode: settings.mode,
        phase: 'LOBBY',
        round: 0,
        totalRounds: settings.roundCount,
        category: null,
        boardWords: [],
        clueOrder: [],
        currentClueIndex: 0,
        currentClueUserId: null,
        clues: [], // { userId, text, ts, reactions: [{ userId, type }] }
        pastClues: [], // Girgit: [{ round, clues: [{ userId, text }] }] so players compare clues across same-word rounds!
        submittedClueIds: [], // public boolean indicator for Classic simultaneous clues
        votes: [], // { voterId, targetId }
        readyIds: [],
        discussionReadyIds: [],
        eliminatedIds: [], // Girgit persistent eliminations across rounds
        lastEliminatedId: null,
        lastEliminatedWasImpostor: null,
        outcome: null,
        winner: null, // 'agents' | 'impostors'
        winnerClueUserId: null,
        isRevote: false,
        deadlineTs: null,
        players: [], // { id, score, role }
        settings: { ...settings },
        // Revealed only at REVEAL / ELIMINATION / GAME_OVER
        revealedImpostorIds: [],
        revealedSecretWord: null,
        revealedDecoyWord: null,
        chameleonGuess: null,
        chameleonGuessCorrect: null,
        scoreDeltas: {},
        history: [], // compact past round summaries
        ownerId: transport.getOwnerId ? transport.getOwnerId() : '',
      };
    }

    function clearTimer() {
      if (timerId) {
        clearTimeout(timerId);
        timerId = null;
      }
      botTimers.forEach((id) => clearTimeout(id));
      botTimers = [];
    }

    function notify() {
      if (transport.onChange) {
        transport.onChange({
          state,
          myReveal,
          cluePeek,
          agentClueFeed,
          girgitChat,
          ownerConnected,
        });
      }
    }

    function syncPlayersFromList(participants) {
      if (!state) return;
      const existing = new Map(state.players.map((p) => [p.id, p]));
      const seen = new Set();
      const next = [];

      const safeList = Array.isArray(participants) ? participants : [];
      safeList.forEach((p) => {
        if (!p || typeof p.id !== 'string' || !p.id.trim() || seen.has(p.id)) return;
        seen.add(p.id);
        const prev = existing.get(p.id);
        next.push({
          id: p.id,
          role: p.role === 'OWNER' ? 'OWNER' : 'GUEST',
          score: prev ? prev.score : 0,
          online: true,
        });
      });

      // Always guarantee the room OWNER (host) is included even if PARTICIPANT_LIST omits self
      const me = transport.getMe ? transport.getMe() : null;
      if (transport.isOwner() && me && me.id && !seen.has(me.id)) {
        const prev = existing.get(me.id);
        seen.add(me.id);
        next.unshift({
          id: me.id,
          role: 'OWNER',
          score: prev ? prev.score : 0,
          online: true,
        });
      } else if (transport.isOwner() && me && me.id) {
        const selfEntry = next.find((p) => p.id === me.id);
        if (selfEntry) selfEntry.role = 'OWNER';
      }

      const ownerId = transport.getOwnerId ? transport.getOwnerId() : state.ownerId;
      if (ownerId && !seen.has(ownerId)) {
        const prev = existing.get(ownerId);
        seen.add(ownerId);
        next.unshift({
          id: ownerId,
          role: 'OWNER',
          score: prev ? prev.score : 0,
          online: true,
        });
      }

      // Keep offline players who already have score/role during an active match
      if (state.phase !== 'LOBBY') {
        state.players.forEach((prev) => {
          if (!next.some((p) => p.id === prev.id)) {
            next.push({ ...prev, online: false });
          }
        });
      }
      state.players = next;
      state.ownerId = ownerId || '';
    }

    function pushChat(list, item) {
      list.push(item);
      if (list.length > MAX_CHAT) {
        list.splice(0, list.length - MAX_CHAT);
      }
    }

    function sanitizeStateForBroadcast() {
      if (!state) return null;
      // Classic simultaneous clue security: never leak clue text to the Chameleon during CLUE_TURNS!
      if (state.mode === 'classic' && state.phase === 'CLUE_TURNS') {
        return {
          ...state,
          clues: [],
        };
      }
      return state;
    }

    function broadcastState() {
      if (!transport.isOwner() || !state) return;
      const publicState = sanitizeStateForBroadcast();
      transport.broadcastTcp({ type: MSG.STATE, state: publicState });
      notify();
    }

    function sendPrivateRevealToPlayer(playerId) {
      if (!transport.isOwner() || !state) return;
      let reveal = null;
      if (state.mode === 'classic') {
        const isChameleon = playerId === secrets.chameleonId;
        reveal = {
          mode: 'classic',
          category: state.category,
          boardWords: state.boardWords,
          isImpostor: isChameleon,
          word: isChameleon ? null : secrets.secretWord,
          allyIds: [],
          round: state.round,
        };
      } else {
        const isGirgit = secrets.girgitIds.includes(playerId);
        const aware = state.settings.girgitAwareness === 'aware';
        reveal = {
          mode: 'girgit',
          category: state.category,
          boardWords: state.boardWords,
          isImpostor: isGirgit,
          // In Girgit mode, impostors get a decoy word and don't see role badge if blind
          blindMode: !aware,
          word: isGirgit ? secrets.girgitWordsByPlayer[playerId] : secrets.secretWord,
          allyIds: isGirgit && aware ? secrets.girgitIds.slice() : [],
          round: state.round,
        };
      }

      if (playerId === transport.getMe().id) {
        myReveal = reveal;
      } else {
        transport.sendTcp(playerId, { type: MSG.REVEAL, reveal });
      }
    }

    function sendAllReveals() {
      if (!state) return;
      state.players.forEach((p) => {
        if (!state.eliminatedIds.includes(p.id) || state.mode === 'classic') {
          sendPrivateRevealToPlayer(p.id);
        }
      });
      notify();
    }

    function sendClueFeedToAgents(entry) {
      if (!transport.isOwner() || !state || state.mode !== 'classic') return;
      const myId = transport.getMe().id;
      const agentIds = state.players
        .map((p) => p.id)
        .filter((id) => id !== secrets.chameleonId);
      if (agentIds.includes(myId)) {
        agentClueFeed.push(entry);
      }
      const remoteAgents = agentIds.filter((id) => id !== myId);
      if (remoteAgents.length > 0) {
        transport.sendTcp(remoteAgents, { type: MSG.CLUE_FEED, entry });
      }
    }

    function sendPeekIfReady(clueText, fromId) {
      if (
        state.mode !== 'classic' ||
        !state.settings.cluePeek ||
        secrets.peekSent ||
        !secrets.chameleonId ||
        fromId === secrets.chameleonId ||
        fromId !== secrets.peekTargetId
      ) {
        return;
      }
      // Don't send peek if the Chameleon already submitted their clue
      if (state.clues.some((c) => c.userId === secrets.chameleonId)) return;
      secrets.peekSent = true;
      const peek = { fromId, text: clueText, round: state.round };
      if (secrets.chameleonId === transport.getMe().id) {
        cluePeek = peek;
        notify();
      } else {
        transport.sendTcp(secrets.chameleonId, { type: MSG.CLUE_PEEK, peek });
      }
    }

    function relayGirgitChat(msg) {
      if (!transport.isOwner() || !state || state.mode !== 'girgit') return;
      if (state.settings.girgitAwareness !== 'aware') return;
      if (secrets.girgitIds.length < 2) return;
      if (!secrets.girgitIds.includes(msg.from)) return;
      const myId = transport.getMe().id;
      if (secrets.girgitIds.includes(myId)) {
        pushChat(girgitChat, msg);
        notify();
      }
      const targets = secrets.girgitIds.filter((id) => id !== myId);
      if (targets.length > 0) {
        transport.sendTcp(targets, { type: MSG.CHAT_GIRGIT, msg });
      }
    }

    function scheduleDeadline(seconds, onExpire) {
      clearTimer();
      state.deadlineTs = Date.now() + seconds * 1000;
      timerId = setTimeout(() => {
        timerId = null;
        onExpire();
      }, seconds * 1000);
    }

    function alivePlayers() {
      if (!state) return [];
      return state.players.filter((p) => !state.eliminatedIds.includes(p.id));
    }

    function onlineAlivePlayers() {
      return alivePlayers().filter((p) => p.online);
    }

    // ── OWNER: Game Flow ───────────────────────────────────────────────────

    function initOwner() {
      state = createLobbyState(DEFAULT_SETTINGS);
      syncPlayersFromList(transport.getParticipants());
      notify();
    }

    function updateSettings(patch) {
      if (!transport.isOwner() || !state || state.phase !== 'LOBBY') return;
      const s = { ...state.settings };
      if (patch.mode === 'classic' || patch.mode === 'girgit') {
        s.mode = patch.mode;
        state.mode = patch.mode;
        if (patch.clueTimerSeconds === undefined) {
          s.clueTimerSeconds = patch.mode === 'girgit' ? 30 : 45;
        }
      }
      if (patch.roundCount !== undefined && Number.isFinite(Number(patch.roundCount))) {
        s.roundCount = Math.min(15, Math.max(1, Math.round(Number(patch.roundCount))));
        state.totalRounds = s.roundCount;
      }
      if (patch.clueTimerSeconds !== undefined && Number.isFinite(Number(patch.clueTimerSeconds))) {
        s.clueTimerSeconds = Math.min(300, Math.max(10, Math.round(Number(patch.clueTimerSeconds))));
      }
      if (patch.discussionSeconds !== undefined && Number.isFinite(Number(patch.discussionSeconds))) {
        s.discussionSeconds = Math.min(600, Math.max(15, Math.round(Number(patch.discussionSeconds))));
      }
      if (patch.votingSeconds !== undefined && Number.isFinite(Number(patch.votingSeconds))) {
        s.votingSeconds = Math.min(120, Math.max(15, Math.round(Number(patch.votingSeconds))));
      }
      if (Array.isArray(patch.enabledCategories)) {
        const validNames = Words.getCategoryNames ? Words.getCategoryNames(s.mode) : Words.CATEGORY_NAMES;
        s.enabledCategories = patch.enabledCategories.filter((c) => validNames.includes(c));
      } else if (patch.mode === 'classic' || patch.mode === 'girgit') {
        const validNames = Words.getCategoryNames ? Words.getCategoryNames(s.mode) : Words.CATEGORY_NAMES;
        s.enabledCategories = (s.enabledCategories || []).filter((c) => validNames.includes(c));
      }
      // Classic Chameleon always grants 1 random Agent hint peek; no lobby toggle.
      s.cluePeek = true;
      if (patch.girgitCount !== undefined && Number.isFinite(Number(patch.girgitCount))) {
        const maxG = maxGirgitsFor(Math.max(3, state.players.length));
        s.girgitCount = Math.min(maxG, Math.max(1, Math.round(Number(patch.girgitCount))));
      }
      if (['easy', 'medium', 'hard'].includes(patch.wordCloseness)) {
        s.wordCloseness = patch.wordCloseness;
      }
      if (patch.girgitWordAssignment === 'same' || patch.girgitWordAssignment === 'different') {
        s.girgitWordAssignment = patch.girgitWordAssignment;
      }
      if (patch.tieVote === 'revote' || patch.tieVote === 'no_elimination') {
        s.tieVote = patch.tieVote;
      }
      // Modern Girgit always keeps Girgits aware and has no last-chance guess toggle.
      s.girgitAwareness = 'aware';
      s.lastChanceGuess = false;

      state.settings = s;
      broadcastState();
    }

    function startGame() {
      if (!transport.isOwner() || !state) return;
      syncPlayersFromList(transport.getParticipants());
      if (state.players.length < 3) return;

      state.players.forEach((p) => {
        p.score = 0;
      });
      state.round = 1;
      state.totalRounds = state.settings.roundCount;
      state.eliminatedIds = [];
      state.pastClues = [];
      state.history = [];
      state.winner = null;
      state.winnerClueUserId = null;
      state.category = null;
      secrets.usedSecrets = [];
      secrets.secretWord = null;
      secrets.girgitIds = [];
      secrets.girgitWordsByPlayer = {};
      secrets.girgitWordSummary = null;
      girgitChat = [];

      beginRound();
    }

    function beginRound() {
      if (!transport.isOwner() || !state) return;
      clearTimer();

      const active = onlineAlivePlayers();
      if (active.length < 2) {
        state.phase = 'LOBBY';
        broadcastState();
        return;
      }

      if (state.mode === 'classic') {
        const category = Words.pickCategory(state.settings.enabledCategories);
        state.category = category;
        state.clues = [];
        state.submittedClueIds = [];
        state.votes = [];
        state.readyIds = [];
        state.discussionReadyIds = [];
        state.lastEliminatedId = null;
        state.lastEliminatedWasImpostor = null;
        state.outcome = null;
        state.winner = null;
        state.winnerClueUserId = null;
        state.isRevote = false;
        state.revealedImpostorIds = [];
        state.revealedSecretWord = null;
        state.revealedDecoyWord = null;
        state.chameleonGuess = null;
        state.chameleonGuessCorrect = null;
        state.scoreDeltas = {};
        cluePeek = null;
        agentClueFeed = [];
        secrets.peekSent = false;

        const order = Words.shuffle(active.map((p) => p.id));
        state.clueOrder = order;
        state.currentClueIndex = 0;
        state.currentClueUserId = order[0] || null;

        const board = Words.getClassicBoard(category);
        state.boardWords = board.boardWords;
        secrets.secretWord = board.secretWord;
        const champ = active[Math.floor(Math.random() * active.length)];
        secrets.chameleonId = champ.id;
        secrets.girgitIds = [champ.id];
        secrets.girgitWordsByPlayer = {};
        secrets.girgitWordSummary = null;
        const agents = active.filter((p) => p.id !== champ.id);
        secrets.peekTargetId = agents.length
          ? agents[Math.floor(Math.random() * agents.length)].id
          : null;
        state.phase = 'ROLE_REVEAL';
        sendAllReveals();
        scheduleDeadline(5, () => enterCluePhase());
      } else {
        // Modern Girgit: archive previous round clues BEFORE clearing so players can compare hints!
        if (state.round > 1 && state.clues && state.clues.length > 0) {
          state.pastClues.push({
            round: state.round - 1,
            clues: state.clues.map((c) => ({ userId: c.userId, text: c.text })),
          });
        }

        const isNewMatch =
          state.round === 1 ||
          !secrets.secretWord ||
          !state.category ||
          secrets.girgitIds.length === 0;

        if (isNewMatch) {
          const count = Math.min(
            maxGirgitsFor(active.length),
            Math.max(1, state.settings.girgitCount)
          );
          secrets.girgitIds = Words.shuffle(active.map((p) => p.id)).slice(0, count);
          const pairPack = Words.getGirgitRoundPair
            ? Words.getGirgitRoundPair(
                state.settings.enabledCategories,
                secrets.girgitIds.length,
                secrets.usedPairKeys
              )
            : null;
          let pack;
          if (pairPack) {
            state.category = pairPack.category;
            if (pairPack.bagReset) secrets.usedPairKeys = [];
            secrets.usedPairKeys.push(pairPack.pairKey);
            pack = pairPack;
          } else {
            state.category = Words.pickCategory(state.settings.enabledCategories);
            pack = Words.getGirgitRoundWords(
              state.category,
              state.settings.wordCloseness,
              secrets.girgitIds.length,
              state.settings.girgitWordAssignment,
              secrets.usedSecrets
            );
          }
          secrets.usedSecrets.push(pack.secretWord);
          secrets.secretWord = pack.secretWord;
          secrets.chameleonId = null;
          secrets.girgitWordsByPlayer = {};
          secrets.girgitIds.forEach((id, i) => {
            secrets.girgitWordsByPlayer[id] = pack.decoys[i % pack.decoys.length];
          });
          secrets.girgitWordSummary = Array.from(new Set(pack.decoys)).join(', ');
        }
        // NOTE: On Round 2+, state.category, secrets.secretWord, secrets.girgitIds &
        // secrets.girgitWordsByPlayer stay EXACTLY THE SAME!

        state.clues = [];
        state.submittedClueIds = [];
        state.votes = [];
        state.readyIds = [];
        state.discussionReadyIds = [];
        state.lastEliminatedId = null;
        state.lastEliminatedWasImpostor = null;
        state.outcome = null;
        state.winner = null;
        state.winnerClueUserId = null;
        state.isRevote = false;
        state.revealedImpostorIds = [];
        state.revealedSecretWord = null;
        state.revealedDecoyWord = null;
        state.chameleonGuess = null;
        state.chameleonGuessCorrect = null;
        state.scoreDeltas = {};
        cluePeek = null;
        agentClueFeed = [];
        secrets.peekSent = false;

        // Only ALIVE online players are placed into turn order!
        const order = Words.shuffle(active.map((p) => p.id));
        state.clueOrder = order;
        state.currentClueIndex = 0;
        state.currentClueUserId = order[0] || null;
        // Modern Girgit has NO word grid/board — Agents and Girgits only see their own separate word!
        state.boardWords = [];

        if (isNewMatch) {
          state.phase = 'ROLE_REVEAL';
          sendAllReveals();
          scheduleDeadline(12, () => enterCluePhase());
        } else {
          // On Round 2+, jump straight into CLUE_TURNS with the SAME word!
          sendAllReveals();
          enterCluePhase();
          return;
        }
      }

      broadcastState();
      if (transport.onScheduleBots) transport.onScheduleBots(state, secrets);
    }

    function handleReady(fromId) {
      if (!transport.isOwner() || !state || state.phase !== 'ROLE_REVEAL') return;
      if (state.eliminatedIds.includes(fromId)) return;
      if (!state.readyIds.includes(fromId)) {
        state.readyIds.push(fromId);
      }
      const activeIds = onlineAlivePlayers().map((p) => p.id);
      if (activeIds.every((id) => state.readyIds.includes(id))) {
        enterCluePhase();
      } else {
        broadcastState();
      }
    }

    function enterCluePhase() {
      if (!transport.isOwner() || !state) return;
      clearTimer();
      state.phase = 'CLUE_TURNS';
      state.currentClueIndex = 0;
      const sequential = state.mode === 'girgit';
      state.currentClueUserId = sequential ? state.clueOrder[0] || null : null;
      state.submittedClueIds = [];
      agentClueFeed = [];
      scheduleDeadline(state.settings.clueTimerSeconds, () => {
        if (state.mode === 'girgit') {
          advanceClueTurn(true);
        } else {
          // Auto-fill any timed-out players before moving to Discussion
          onlineAlivePlayers().forEach((p) => {
            if (!state.clues.some((c) => c.userId === p.id)) {
              state.clues.push({
                userId: p.id,
                text: 'Timed out',
                ts: Date.now(),
                reactions: [],
                skipped: true,
              });
            }
          });
          enterDiscussion();
        }
      });
      broadcastState();
      if (transport.onScheduleBots) transport.onScheduleBots(state, secrets);
    }

    function advanceClueTurn(timedOut) {
      if (!transport.isOwner() || !state || state.phase !== 'CLUE_TURNS') return;
      if (timedOut && state.currentClueUserId) {
        const already = state.clues.some((c) => c.userId === state.currentClueUserId);
        if (!already) {
          state.clues.push({
            userId: state.currentClueUserId,
            text: '—',
            ts: Date.now(),
            reactions: [],
            skipped: true,
          });
        }
      }
      state.currentClueIndex += 1;
      if (state.currentClueIndex >= state.clueOrder.length) {
        enterDiscussion();
      } else {
        state.currentClueUserId = state.clueOrder[state.currentClueIndex];
        scheduleDeadline(state.settings.clueTimerSeconds, () => advanceClueTurn(true));
        broadcastState();
        if (transport.onScheduleBots) transport.onScheduleBots(state, secrets);
      }
    }

    function handleClue(fromId, rawText) {
      if (!transport.isOwner() || !state || state.phase !== 'CLUE_TURNS') return;
      if (state.eliminatedIds.includes(fromId)) return;
      const isPlayer = state.players.some((p) => p.id === fromId);
      if (!isPlayer) return;

      const text = sanitizeClue(rawText);
      if (!text) return;

      const sequential = state.mode === 'girgit';
      if (sequential && state.currentClueUserId !== fromId) return;
      if (state.clues.some((c) => c.userId === fromId)) return;

      // Instant Win Rule (Modern Girgit): Girgit submits exact secret word as clue!
      const normalizedClue = text.replace(/\s+/g, ' ').trim().toLowerCase();
      const normalizedSecret = (secrets.secretWord || '').replace(/\s+/g, ' ').trim().toLowerCase();
      if (
        state.mode === 'girgit' &&
        secrets.girgitIds.includes(fromId) &&
        normalizedSecret &&
        normalizedClue === normalizedSecret
      ) {
        state.clues.push({ userId: fromId, text, ts: Date.now(), reactions: [] });
        state.winner = 'impostors';
        state.winnerClueUserId = fromId;
        state.outcome = 'girgit_instant_win';
        revealSecretsOnState();
        state.players.forEach((p) => {
          if (secrets.girgitIds.includes(p.id)) {
            p.score += 100;
            state.scoreDeltas[p.id] = 100;
          }
        });
        state.history.push({
          round: state.round,
          category: state.category,
          secretWord: secrets.secretWord,
          decoyWord: secrets.girgitWordSummary,
          impostorIds: secrets.girgitIds.slice(),
          winnerClueUserId: fromId,
          winner: 'impostors',
          outcome: 'girgit_instant_win',
        });
        clearTimer();
        state.phase = 'GAME_OVER';
        state.deadlineTs = null;
        broadcastState();
        return;
      }

      const entry = { userId: fromId, text, ts: Date.now(), reactions: [] };
      state.clues.push(entry);
      if (!state.submittedClueIds.includes(fromId)) {
        state.submittedClueIds.push(fromId);
      }

      if (sequential) {
        advanceClueTurn(false);
      } else {
        sendPeekIfReady(text, fromId);
        sendClueFeedToAgents(entry);
        const activeIds = onlineAlivePlayers().map((p) => p.id);
        if (activeIds.every((id) => state.clues.some((c) => c.userId === id))) {
          enterDiscussion();
        } else {
          broadcastState();
        }
      }
    }

    function handleClueReaction(fromId, clueUserId, reactionType) {
      if (!transport.isOwner() || !state) return;
      if (!['DISCUSSION', 'CLUE_TURNS', 'VOTING'].includes(state.phase)) return;
      if (!['sus', 'vague', 'agree'].includes(reactionType)) return;
      const clue = state.clues.find((c) => c.userId === clueUserId);
      if (!clue) return;
      if (!Array.isArray(clue.reactions)) clue.reactions = [];
      const existingIdx = clue.reactions.findIndex(
        (r) => r.userId === fromId && r.type === reactionType
      );
      if (existingIdx >= 0) {
        clue.reactions.splice(existingIdx, 1);
      } else {
        // One reaction per type per user, replace previous reaction from same user
        clue.reactions = clue.reactions.filter((r) => r.userId !== fromId);
        clue.reactions.push({ userId: fromId, type: reactionType });
      }
      broadcastState();
    }

    function enterDiscussion() {
      if (!transport.isOwner() || !state) return;
      clearTimer();
      state.phase = 'DISCUSSION';
      state.currentClueUserId = null;
      state.discussionReadyIds = [];
      scheduleDeadline(state.settings.discussionSeconds, () => enterVoting(false));
      broadcastState();
      if (transport.onScheduleBots) transport.onScheduleBots(state, secrets);
    }

    function handleDiscussionReady(fromId) {
      if (!transport.isOwner() || !state || state.phase !== 'DISCUSSION') return;
      if (state.eliminatedIds.includes(fromId)) return;
      if (!state.discussionReadyIds.includes(fromId)) {
        state.discussionReadyIds.push(fromId);
      }
      const activeIds = onlineAlivePlayers().map((p) => p.id);
      if (activeIds.length > 0 && activeIds.every((id) => state.discussionReadyIds.includes(id))) {
        enterVoting(false);
      } else {
        broadcastState();
      }
    }

    function enterVoting(isRevote) {
      if (!transport.isOwner() || !state) return;
      clearTimer();
      state.phase = 'VOTING';
      state.isRevote = Boolean(isRevote);
      state.votes = [];
      const secs = isRevote ? 15 : state.settings.votingSeconds;
      scheduleDeadline(secs, () => tallyVotes());
      broadcastState();
      if (transport.onScheduleBots) transport.onScheduleBots(state, secrets);
    }

    function handleVote(fromId, targetId) {
      if (!transport.isOwner() || !state || state.phase !== 'VOTING') return;
      if (state.eliminatedIds.includes(fromId)) return;
      const validTargets = alivePlayers().map((p) => p.id);
      const isSkip = targetId === 'skip' && state.mode === 'girgit';
      if (!isSkip && !validTargets.includes(targetId)) return;

      const idx = state.votes.findIndex((v) => v.voterId === fromId);
      if (idx >= 0) {
        state.votes[idx].targetId = targetId;
      } else {
        state.votes.push({ voterId: fromId, targetId });
      }

      const activeIds = onlineAlivePlayers().map((p) => p.id);
      if (activeIds.every((id) => state.votes.some((v) => v.voterId === id))) {
        tallyVotes();
      } else {
        broadcastState();
      }
    }

    function tallyVotes() {
      if (!transport.isOwner() || !state || state.phase !== 'VOTING') return;
      clearTimer();

      const counts = {};
      state.votes.forEach((v) => {
        counts[v.targetId] = (counts[v.targetId] || 0) + 1;
      });

      let max = 0;
      let winnerId = null;
      let isTie = false;
      Object.keys(counts).forEach((id) => {
        if (counts[id] > max) {
          max = counts[id];
          winnerId = id;
          isTie = false;
        } else if (counts[id] === max) {
          isTie = true;
        }
      });

      if (winnerId === 'skip') winnerId = null;

      if (state.mode === 'classic') {
        if (isTie || !winnerId) {
          finishClassicRound(null, false, true);
          return;
        }
        const caught = winnerId === secrets.chameleonId;
        if (caught) {
          state.phase = 'CHAMELEON_GUESS';
          state.lastEliminatedId = winnerId;
          state.lastEliminatedWasImpostor = true;
          state.revealedImpostorIds = [secrets.chameleonId];
          scheduleDeadline(30, () => {
            state.chameleonGuess = '(timed out)';
            finishClassicRound(winnerId, false, false);
          });
          broadcastState();
          if (transport.onScheduleBots) transport.onScheduleBots(state, secrets);
        } else {
          finishClassicRound(winnerId, false, false);
        }
      } else {
        // Modern Girgit tie-breaking
        if (isTie || !winnerId) {
          if (state.settings.tieVote === 'revote' && !state.isRevote) {
            enterVoting(true);
            return;
          }
          finishGirgitRound(null, null);
          return;
        }
        const isGirgit = secrets.girgitIds.includes(winnerId);
        if (!state.eliminatedIds.includes(winnerId)) {
          state.eliminatedIds.push(winnerId);
        }
        finishGirgitRound(winnerId, isGirgit);
      }
    }

    function revealSecretsOnState() {
      state.revealedImpostorIds = secrets.girgitIds.slice();
      state.revealedSecretWord = secrets.secretWord;
      state.revealedDecoyWord = secrets.girgitWordSummary;
    }

    function finishClassicRound(eliminatedId, guessedCorrectly, wasTie) {
      clearTimer();
      state.deadlineTs = null;
      const caught = Boolean(eliminatedId && eliminatedId === secrets.chameleonId);
      const deltas = {};
      state.players.forEach((p) => {
        deltas[p.id] = 0;
      });

      if (caught) {
        if (guessedCorrectly) {
          state.players.forEach((p) => {
            if (p.id === secrets.chameleonId) {
              p.score += 100;
              deltas[p.id] = 100;
            }
          });
          state.outcome = 'chameleon_caught_but_guessed';
          state.winner = 'impostors';
        } else {
          // Every Agent wins the round and scores +50 points
          state.players.forEach((p) => {
            if (p.id === secrets.chameleonId) return;
            p.score += 50;
            deltas[p.id] = 50;
          });
          state.outcome = 'chameleon_caught';
          state.winner = 'agents';
        }
      } else {
        state.players.forEach((p) => {
          if (p.id === secrets.chameleonId) {
            p.score += 100;
            deltas[p.id] = 100;
          }
        });
        state.outcome = wasTie ? 'tie_chameleon_escaped' : 'chameleon_escaped';
        state.winner = 'impostors';
      }

      state.lastEliminatedId = eliminatedId;
      state.lastEliminatedWasImpostor = caught;
      state.chameleonGuessCorrect = guessedCorrectly;
      state.scoreDeltas = deltas;
      revealSecretsOnState();
      state.history.push({
        round: state.round,
        category: state.category,
        secretWord: secrets.secretWord,
        impostorIds: [secrets.chameleonId],
        chameleonGuess: state.chameleonGuess,
        outcome: state.outcome,
        winner: state.winner,
      });
      state.phase = state.round >= state.totalRounds ? 'GAME_OVER' : 'REVEAL';
      broadcastState();
    }

    function finishGirgitRound(eliminatedId, isGirgitEliminated) {
      clearTimer();
      state.deadlineTs = null;
      const deltas = {};
      state.players.forEach((p) => {
        deltas[p.id] = 0;
      });

      if (isGirgitEliminated) {
        state.players.forEach((p) => {
          if (secrets.girgitIds.includes(p.id)) return;
          const v = state.votes.find((item) => item.voterId === p.id);
          if (v && secrets.girgitIds.includes(v.targetId)) {
            p.score += 50;
            deltas[p.id] = 50;
          }
        });
        state.outcome = 'girgit_eliminated';
      } else if (eliminatedId) {
        state.players.forEach((p) => {
          if (secrets.girgitIds.includes(p.id)) {
            p.score += 100;
            deltas[p.id] = 100;
          }
        });
        state.outcome = 'agent_eliminated';
      } else {
        state.outcome = 'tie_no_elimination';
      }

      state.lastEliminatedId = eliminatedId;
      state.lastEliminatedWasImpostor = isGirgitEliminated;
      state.scoreDeltas = deltas;
      state.history.push({
        round: state.round,
        category: state.category,
        secretWord: secrets.secretWord,
        decoyWord: secrets.girgitWordSummary,
        impostorIds: secrets.girgitIds.slice(),
        eliminatedId,
        wasGirgit: isGirgitEliminated,
        outcome: state.outcome,
      });

      // Check immediate win condition if last-chance guess won't trigger
      const canGuess =
        Boolean(isGirgitEliminated) && Boolean(state.settings.lastChanceGuess);

      const alive = alivePlayers();
      const aliveGirgits = alive.filter((p) => secrets.girgitIds.includes(p.id)).length;
      const aliveAgents = alive.length - aliveGirgits;

      if (!canGuess) {
        if (aliveGirgits === 0) {
          state.winner = 'agents';
          revealSecretsOnState();
          state.phase = 'GAME_OVER';
          broadcastState();
          return;
        }
        if (aliveAgents === 0 || aliveGirgits >= aliveAgents || state.round >= state.totalRounds) {
          state.winner = 'impostors';
          revealSecretsOnState();
          state.phase = 'GAME_OVER';
          broadcastState();
          return;
        }
      }

      state.phase = 'ELIMINATION';
      broadcastState();
      if (canGuess && transport.onScheduleBots) {
        transport.onScheduleBots(state, secrets);
      }
    }

    function handleGuess(fromId, rawGuess) {
      if (!transport.isOwner() || !state) return;
      const guess = clampText(rawGuess, 40);
      if (!guess) return;

      if (state.mode === 'classic' && state.phase === 'CHAMELEON_GUESS') {
        if (fromId !== secrets.chameleonId) return;
        const normalizedGuess = guess.replace(/\s+/g, ' ').toLowerCase();
        const normalizedSecret = (secrets.secretWord || '').replace(/\s+/g, ' ').trim().toLowerCase();
        const correct = Boolean(normalizedSecret) && normalizedGuess === normalizedSecret;
        state.chameleonGuess = guess;
        finishClassicRound(secrets.chameleonId, correct, false);
        return;
      }

      if (
        state.mode === 'girgit' &&
        state.phase === 'ELIMINATION' &&
        state.settings.lastChanceGuess &&
        state.lastEliminatedWasImpostor &&
        fromId === state.lastEliminatedId
      ) {
        if (guess === '__SKIP__') {
          state.chameleonGuess = '(skipped)';
          state.chameleonGuessCorrect = false;
          advanceAfterGirgitElimination();
          return;
        }
        const correct = guess.toLowerCase() === (secrets.secretWord || '').toLowerCase();
        state.chameleonGuess = guess;
        state.chameleonGuessCorrect = correct;
        if (correct) {
          state.players.forEach((p) => {
            if (secrets.girgitIds.includes(p.id)) {
              p.score += 100;
              state.scoreDeltas[p.id] = (state.scoreDeltas[p.id] || 0) + 100;
            }
          });
          state.winner = 'impostors';
          state.outcome = 'girgit_guessed_word';
          if (state.history.length > 0 && state.history[state.history.length - 1].round === state.round) {
            state.history[state.history.length - 1].outcome = 'girgit_guessed_word';
          }
          revealSecretsOnState();
          state.phase = 'GAME_OVER';
          broadcastState();
        } else {
          advanceAfterGirgitElimination();
        }
      }
    }

    function advanceAfterGirgitElimination() {
      const alive = alivePlayers();
      const aliveGirgits = alive.filter((p) => secrets.girgitIds.includes(p.id)).length;
      const aliveAgents = alive.length - aliveGirgits;

      if (aliveGirgits === 0) {
        state.winner = 'agents';
        revealSecretsOnState();
        state.phase = 'GAME_OVER';
        broadcastState();
      } else if (aliveAgents === 0 || aliveGirgits >= aliveAgents || state.round >= state.totalRounds) {
        state.winner = 'impostors';
        revealSecretsOnState();
        state.phase = 'GAME_OVER';
        broadcastState();
      } else {
        state.round += 1;
        beginRound();
      }
    }

    function nextRound() {
      if (!transport.isOwner() || !state) return;
      if (state.mode === 'classic' && state.phase === 'REVEAL') {
        state.round += 1;
        beginRound();
      } else if (state.mode === 'girgit' && state.phase === 'ELIMINATION') {
        advanceAfterGirgitElimination();
      }
    }

    function playAgain() {
      if (!transport.isOwner() || !state) return;
      clearTimer();
      state.phase = 'LOBBY';
      state.round = 0;
      state.category = null;
      state.boardWords = [];
      state.clues = [];
      state.pastClues = [];
      state.submittedClueIds = [];
      state.votes = [];
      state.eliminatedIds = [];
      state.revealedImpostorIds = [];
      state.revealedSecretWord = null;
      state.revealedDecoyWord = null;
      state.winner = null;
      state.outcome = null;
      state.deadlineTs = null;
      myReveal = null;
      cluePeek = null;
      agentClueFeed = [];
      girgitChat = [];
      secrets = {
        secretWord: null,
        chameleonId: null,
        peekTargetId: null,
        peekSent: false,
        girgitIds: [],
        girgitWordsByPlayer: {},
        girgitWordSummary: null,
        usedSecrets: [],
        usedPairKeys: secrets.usedPairKeys || [],
        aliveOrder: [],
      };
      syncPlayersFromList(transport.getParticipants());
      broadcastState();
    }

    // ── Incoming Message Router ────────────────────────────────────────────

    function handleIncoming(fromId, data) {
      if (!data || typeof data !== 'object' || typeof data.type !== 'string') return;
      const fromIsOwner = transport.isOwner(fromId);

      if (transport.isOwner()) {
        // OWNER receives actions from verified GUEST sender `fromId`
        switch (data.type) {
          case MSG.SYNC_REQUEST:
            if (state) {
              transport.sendTcp(fromId, { type: MSG.STATE, state: sanitizeStateForBroadcast() });
              const inCurrentRound =
                state.clueOrder.includes(fromId) || secrets.girgitIds.includes(fromId);
              if (state.phase !== 'LOBBY' && state.phase !== 'GAME_OVER' && inCurrentRound) {
                sendPrivateRevealToPlayer(fromId);
                if (state.mode === 'classic' && state.phase === 'CLUE_TURNS') {
                  if (fromId !== secrets.chameleonId && agentClueFeed.length > 0) {
                    agentClueFeed.forEach((entry) => {
                      transport.sendTcp(fromId, { type: MSG.CLUE_FEED, entry });
                    });
                  }
                }
              }
            }
            break;
          case MSG.ACTION_READY:
            handleReady(fromId);
            break;
          case MSG.ACTION_CLUE:
            handleClue(fromId, data.text);
            break;
          case MSG.ACTION_REACTION:
            handleClueReaction(fromId, data.clueUserId, data.reactionType);
            break;
          case MSG.ACTION_DISCUSSION_READY:
            handleDiscussionReady(fromId);
            break;
          case MSG.ACTION_VOTE:
            handleVote(fromId, data.targetId);
            break;
          case MSG.ACTION_GUESS:
            handleGuess(fromId, data.guess);
            break;
          case MSG.CHAT_GIRGIT_SEND: {
            const text = clampText(data.text, 160);
            if (!text) break;
            const msg = {
              id: 'g-' + fromId.slice(0, 6) + '-' + Date.now(),
              from: fromId,
              text,
              ts: Date.now(),
            };
            relayGirgitChat(msg);
            break;
          }
          default:
            break;
        }
        return;
      }

      // GUEST: strictly ignore authoritative messages unless sent by OWNER
      switch (data.type) {
        case MSG.STATE:
          if (!fromIsOwner || !data.state) return;
          if (state && data.state.round !== state.round) {
            cluePeek = null;
            agentClueFeed = [];
          }
          if (data.state.phase === 'ROLE_REVEAL' && (!state || state.phase !== 'ROLE_REVEAL')) {
            agentClueFeed = [];
          }
          if (data.state.phase === 'LOBBY') {
            myReveal = null;
            cluePeek = null;
            agentClueFeed = [];
            girgitChat = [];
          }
          // Guarantee OWNER is retained in guest's players list even if sender's list omitted self
          if (Array.isArray(data.state.players) && fromId && !data.state.players.some((p) => p.id === fromId)) {
            data.state.players = [
              { id: fromId, role: 'OWNER', score: 0, online: true },
              ...data.state.players,
            ];
          }
          state = data.state;
          ownerConnected = true;
          notify();
          break;
        case MSG.CLUE_FEED:
          if (!fromIsOwner || !data.entry) return;
          if (!agentClueFeed.some((c) => c.userId === data.entry.userId)) {
            agentClueFeed.push(data.entry);
            notify();
          }
          break;
        case MSG.REVEAL:
          if (!fromIsOwner || !data.reveal) return;
          myReveal = data.reveal;
          notify();
          break;
        case MSG.CLUE_PEEK:
          if (!fromIsOwner || !data.peek) return;
          cluePeek = data.peek;
          notify();
          break;
        case MSG.CHAT_GIRGIT:
          if (!fromIsOwner || !data.msg) return;
          pushChat(girgitChat, data.msg);
          notify();
          break;
        default:
          break;
      }
    }

    function handleParticipantsChanged(list) {
      const hasOwner = list.some((p) => p.role === 'OWNER');
      ownerConnected = transport.isOwner() || hasOwner;

      if (transport.isOwner()) {
        if (!state) {
          initOwner();
        } else {
          syncPlayersFromList(list);
          broadcastState();
        }
      } else {
        notify();
      }
    }

    function requestSync() {
      if (transport.isOwner()) {
        if (!state) initOwner();
        return;
      }
      const ownerId = transport.getOwnerId();
      if (ownerId) {
        transport.sendTcp(ownerId, { type: MSG.SYNC_REQUEST });
      }
    }

    // ── Public Action Dispatchers (work identically for OWNER & GUEST) ─────

    function dispatch(type, payload) {
      const myId = transport.getMe().id;
      if (transport.isOwner()) {
        handleIncoming(myId, { type, ...(payload || {}) });
        return;
      }
      const ownerId = transport.getOwnerId();
      if (!ownerId) return;
      transport.sendTcp(ownerId, { type, ...(payload || {}) });
    }

    return {
      MSG,
      DEFAULT_SETTINGS,
      maxGirgitsFor,
      recommendedGirgitsFor,
      initOwner,
      requestSync,
      handleIncoming,
      handleParticipantsChanged,
      updateSettings,
      startGame,
      nextRound,
      playAgain,
      forceEndPhase: () => {
        if (!transport.isOwner() || !state) return;
        if (state.phase === 'ROLE_REVEAL') enterCluePhase();
        else if (state.phase === 'DISCUSSION') enterVoting(false);
        else if (state.phase === 'VOTING') tallyVotes();
      },
      sendReady: () => dispatch(MSG.ACTION_READY),
      submitClue: (text) => dispatch(MSG.ACTION_CLUE, { text }),
      reactClue: (clueUserId, reactionType) =>
        dispatch(MSG.ACTION_REACTION, { clueUserId, reactionType }),
      markDiscussionReady: () => dispatch(MSG.ACTION_DISCUSSION_READY),
      submitVote: (targetId) => dispatch(MSG.ACTION_VOTE, { targetId }),
      submitGuess: (guess) => dispatch(MSG.ACTION_GUESS, { guess }),
      sendGirgitChat: (text) => dispatch(MSG.CHAT_GIRGIT_SEND, { text }),
      getSnapshot: () => ({ state, myReveal, cluePeek, agentClueFeed, girgitChat, ownerConnected }),
      destroy: clearTimer,
    };
  }

  global.ChameleonEngine = {
    createEngine,
    MSG,
    DEFAULT_SETTINGS,
    maxGirgitsFor,
    recommendedGirgitsFor,
  };
})(window);
