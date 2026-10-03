import React from 'react';
import { renderToString } from 'react-dom/server';
import DiscussionPhase from './client/src/modern-girgit/phases/DiscussionPhase';

const mockState = {
  phase: 'DISCUSSION',
  currentRoundNumber: 1,
  players: [{ id: '1', username: 'sahil' }, undefined], // undefined player
  clues: [{ userId: '1', text: 'hello' }],
  pastRounds: []
};

try {
  console.log('Rendering...');
  renderToString(
    <DiscussionPhase
      state={mockState as any}
      reveal={null}
      currentUserId="1"
      timeLeft={10}
      canControlGame={true}
      onCallVote={() => {}}
      discussionSeconds={60}
      socket={null as any}
      code="test"
      user={{ username: 'sahil' }}
      submitClueReaction={() => {}}
      submitDiscussionReady={() => {}}
    />
  );
  console.log('Rendered successfully!');
} catch (e) {
  console.error('Error rendering:', e);
}
