import re

with open('client/src/modern-girgit/phases/VotingPhase.tsx', 'r') as f:
    content = f.read()

# Highlight allies in VotingPhase
# We need `reveal` in VotingPhase. Is it passed?
# Let's check if VotingPhase takes `reveal` as a prop.
