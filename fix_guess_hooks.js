const fs = require('fs');
let code = fs.readFileSync('client/src/modern-girgit/useGirgitGame.ts', 'utf8');

code = code.replace(
  /  submitDiscussionReady: \(\) => void;/,
  `  submitDiscussionReady: () => void;
  submitGirgitGuess: (word: string) => void;`
);

code = code.replace(
  /    submitDiscussionReady,\n    callVote,/,
  `    submitDiscussionReady,
    submitGirgitGuess,
    callVote,`
);

fs.writeFileSync('client/src/modern-girgit/useGirgitGame.ts', code);
