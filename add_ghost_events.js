const fs = require('fs');
let code = fs.readFileSync('server/index.js', 'utf8');

const ghostEvents = `
  // GHOST CHAT EVENTS
  socket.on('ghost:history', async ({ code }, callback) => {
    try {
      const history = await chatService.getHistory(code, true);
      if (callback) callback({ success: true, history: history.reverse() });
    } catch (err) {
      if (callback) callback({ success: false, message: err.message });
    }
  });

  socket.on('ghost:send', async ({ code, text, replyTo }, callback) => {
    try {
      // For ghost chat, ensure we emit it only to ghost listeners by using ghost as type
      await chatService.addMessage(code, socket.user.id, socket.user.username, text, 'ghost', replyTo);
      if (callback) callback({ success: true });
    } catch (err) {
      if (callback) callback({ success: false, message: err.message });
    }
  });

  socket.on('ghost:react', async ({ code, messageId, emoji }, callback) => {
    try {
      await chatService.toggleReaction(code, messageId, socket.user.id, emoji);
      if (callback) callback({ success: true });
    } catch (err) {
      if (callback) callback({ success: false, message: err.message });
    }
  });
`;

code = code.replace(
  /\/\/ DM EVENTS/,
  `${ghostEvents}\n  // DM EVENTS`
);

fs.writeFileSync('server/index.js', code);
