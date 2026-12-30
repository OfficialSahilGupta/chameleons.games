const { GameEngine, ACTIVE_GAMES } = require('../services/GameEngine');

describe('GameEngine Unit Tests (canonical free4talk rules)', () => {
  let engine;
  let mockIo;

  beforeEach(() => {
    mockIo = {
      to: jest.fn().mockReturnThis(),
      emit: jest.fn(),
    };
    engine = new GameEngine(mockIo);
  });

  afterEach(() => {
    for (const [code, g] of ACTIVE_GAMES.entries()) {
      if (g?.timerTimeout) clearTimeout(g.timerTimeout);
      ACTIVE_GAMES.delete(code);
    }
    jest.clearAllMocks();
  });

  test('callVote is disabled (no Call Vote Early) and handleDiscussionReady starts voting when all ready', () => {
    const code = 'TEST1';
    const mockGame = {
      code,
      phase: 'discussion',
      settings: { votingSeconds: 30 },
      players: [{ id: 'u1', isOnline: true }, { id: 'u2', isOnline: true }],
      votes: [],
      discussionReadyIds: [],
      timerTimeout: setTimeout(() => {}, 1000),
    };
    ACTIVE_GAMES.set(code, mockGame);

    engine.callVote(code, 'u1');
    expect(mockGame.phase).toBe('discussion');

    engine.handleDiscussionReady(code, 'u1');
    expect(mockGame.phase).toBe('discussion');

    engine.handleDiscussionReady(code, 'u2');
    expect(mockGame.phase).toBe('voting');
    expect(mockIo.to).toHaveBeenCalledWith(`room:${code}`);
    expect(mockIo.emit).toHaveBeenCalledWith('game:state', expect.objectContaining({ phase: 'voting' }));
  });

  test('handleVote should tally votes and trigger endVoting if all voted', () => {
    const code = 'TEST2';
    const mockGame = {
      code,
      settings: { votingSeconds: 30 },
      phase: 'voting',
      players: [{ id: 'u1', isOnline: true }, { id: 'u2', isOnline: true }, { id: 'u3', isOnline: true }],
      votes: [],
      timerTimeout: setTimeout(() => {}, 1000),
    };
    ACTIVE_GAMES.set(code, mockGame);

    engine.endVoting = jest.fn();

    engine.handleVote(code, 'u1', 'u2');
    expect(mockGame.votes).toHaveLength(1);
    expect(engine.endVoting).not.toHaveBeenCalled();

    engine.handleVote(code, 'u2', 'u2');
    expect(mockGame.votes).toHaveLength(2);

    engine.handleVote(code, 'u2', 'u3');
    engine.handleVote(code, 'u3', 'u2');
    expect(engine.endVoting).toHaveBeenCalledWith(code);
  });

  test('handleClueSubmit sends peek strictly to chameleon and strips public clues during clue_writing', () => {
    const code = 'TEST3';
    const mockGame = {
      code,
      phase: 'clue_writing',
      chameleonId: 'u3',
      peekProviderId: 'u2',
      peekSent: false,
      settings: { timerSeconds: 60 },
      players: [
        { id: 'u1', username: 'A', isOnline: true },
        { id: 'u2', username: 'B', isOnline: true },
        { id: 'u3', username: 'C', isOnline: true },
      ],
      clues: [],
      submittedClueIds: [],
      agentClueFeed: [],
      timerTimeout: setTimeout(() => {}, 1000),
    };
    ACTIVE_GAMES.set(code, mockGame);

    engine.handleClueSubmit(code, 'u1', 'First clue');
    expect(mockIo.emit).not.toHaveBeenCalledWith('clue:peek', expect.anything());
    // Public state must never leak clue texts during clue_writing
    expect(mockIo.emit).toHaveBeenCalledWith(
      'game:state',
      expect.objectContaining({ phase: 'clue_writing', clues: [], submittedClueIds: ['u1'] })
    );

    engine.handleClueSubmit(code, 'u2', 'Peek clue');
    expect(mockIo.to).toHaveBeenCalledWith('user:u3');
    expect(mockIo.emit).toHaveBeenCalledWith('clue:peek', {
      fromUserId: 'u2',
      text: 'Peek clue',
    });
  });

  test('endRound awards +50 to ALL Agents when Chameleon is caught and fails guess', async () => {
    const code = 'TEST4';
    const mockGame = {
      code,
      phase: 'chameleon_guess',
      currentRoundNumber: 1,
      chameleonId: 'u3',
      secretWord: 'Lion',
      category: 'Animals',
      settings: { roundCount: 3 },
      players: [
        { id: 'u1', username: 'A', score: 0, isOnline: true },
        { id: 'u2', username: 'B', score: 0, isOnline: true },
        { id: 'u3', username: 'C', score: 0, isOnline: true },
      ],
      votes: [
        { voterId: 'u1', votedForId: 'u3' },
        { voterId: 'u2', votedForId: 'u1' }, // Even Agent who missed gets +50!
        { voterId: 'u3', votedForId: 'u3' },
      ],
      history: [],
      timerTimeout: setTimeout(() => {}, 1000),
    };
    ACTIVE_GAMES.set(code, mockGame);

    await engine.endRound(code, 'u3', false);
    expect(mockGame.players.find((p) => p.id === 'u1').score).toBe(50);
    expect(mockGame.players.find((p) => p.id === 'u2').score).toBe(50);
    expect(mockGame.players.find((p) => p.id === 'u3').score).toBe(0);
    expect(mockGame.phase).toBe('reveal');
  });
});
