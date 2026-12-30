const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const dotenv = require('dotenv');
const cors = require('cors');
const mongoose = require('mongoose');

const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');
const categoryRoutes = require('./routes/categories');
const userRoutes = require('./routes/user');
const feedbackRoutes = require('./routes/feedback');
const socketAuthMiddleware = require('./middleware/socketAuth');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '../.env') });

const fs = require('fs');
const uploadsPath = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsPath)) {
  fs.mkdirSync(uploadsPath, { recursive: true });
}

const app = express();
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:3001',
  credentials: true
}));
app.use(express.json());

const session = require('express-session');
const { RedisStore } = require('connect-redis');
const redisClient = require('./redisClient');

const sessionMiddleware = session({
  store: new RedisStore({ client: redisClient }),
  secret: process.env.JWT_SECRET || 'chameleons_secret_key',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    maxAge: 1000 * 60 * 60 * 24 * 30 // 30 days
  }
});

app.use(sessionMiddleware);
app.use('/api/uploads', express.static(uploadsPath));
app.use('/uploads', express.static(uploadsPath));

// Connect to MongoDB
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/chameleons';
mongoose.connect(MONGO_URI)
  .then(() => console.log('MongoDB connected'))
  .catch(err => console.error('MongoDB connection error:', err));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/user', userRoutes);
app.use('/api/feedback', feedbackRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:3001',
    methods: ['GET', 'POST'],
    credentials: true
  },
});

// Setup Redis adapter for Socket.io
const { createAdapter } = require('@socket.io/redis-adapter');
const pubClient = redisClient.duplicate();
const subClient = redisClient.duplicate();

pubClient.on('error', (err) => console.error('Redis PubClient Error:', err.message));
subClient.on('error', (err) => console.error('Redis SubClient Error:', err.message));

Promise.all([pubClient.connect(), subClient.connect()]).then(() => {
  io.adapter(createAdapter(pubClient, subClient));
  console.log('Redis adapter attached to Socket.io');
}).catch(err => console.error('Redis Adapter Error:', err.message));

const roomService = require('./services/RoomService');
const gameEngine = require('./services/GameEngine');
const girgitEngine = require('./services/GirgitEngine');
const chatService = require('./services/ChatService');

// Socket auth middleware
io.engine.use(sessionMiddleware);
io.use(socketAuthMiddleware);

chatService.setIO(io);
const engine = gameEngine.init(io);
const girgit = girgitEngine.init(io);

const broadcastRooms = async () => {
  const rooms = await roomService.getAllRooms();
  io.emit('rooms:update', rooms);
};

const Round = require('./models/Round');

const activeSessions = new Map();

// Cleanup stale sessions every 10 seconds
const broadcastStats = async () => {
  try {
    let onlineCount = 0;
    if (redisClient.isReady) {
      const cutoff = Date.now() - 12000;
      await redisClient.zRemRangeByScore('active_sessions', '-inf', cutoff);
      onlineCount = await redisClient.zCard('active_sessions');
    } else {
      onlineCount = activeSessions.size;
    }
    io.emit('stats:update', { online: onlineCount });
  } catch(e) {}
};

setInterval(() => {
  const now = Date.now();
  for (const [id, time] of activeSessions.entries()) {
    if (now - time > 12000) activeSessions.delete(id);
  }
  broadcastStats();
}, 3000);

app.post('/api/stats/ping', async (req, res) => {
  try {
    const sessionId = req.body?.sessionId || req.ip;
    if (redisClient.isReady) {
      await redisClient.zAdd('active_sessions', [{ score: Date.now(), value: sessionId }]);
    } else {
      activeSessions.set(sessionId, Date.now());
    }
    res.json({ success: true });
  } catch (err) {
    res.json({ success: false });
  }
});

app.get('/api/stats', async (req, res) => {
  try {
    const roundsCount = await Round.countDocuments({ endedAt: { $exists: true } });
    let onlineCount = 0;
    if (redisClient.isReady) {
      const cutoff = Date.now() - 12000;
      await redisClient.zRemRangeByScore('active_sessions', '-inf', cutoff);
      onlineCount = await redisClient.zCard('active_sessions');
    } else {
      onlineCount = activeSessions.size;
    }
    res.json({ online: onlineCount, gamesPlayed: roundsCount });
  } catch (err) {
    res.json({ online: activeSessions.size || 1, gamesPlayed: 177 });
  }
});

const socketRooms = new Map();

io.on('connection', (socket) => {
  console.log(`Socket connected: ${socket.id}, User: ${socket.user?.username}`);
  
  if (socket.user && socket.user.id) {
    socket.join(`user:${socket.user.id}`);

    // Notify friends that this user came online
    (async () => {
      try {
        const User = require('./models/User');
        const me = await User.findById(socket.user.id).select('friends').lean();
        if (me?.friends?.length) {
          const onlinePayload = { userId: String(socket.user.id) };
          const onlineFriends = [];
          
          for (const friendId of me.friends) {
            // Tell this friend that I am online
            io.to(`user:${friendId}`).emit('user:online', onlinePayload);
            
            // Check if this friend is online so I know
            const friendRoom = io.sockets.adapter.rooms.get(`user:${friendId}`);
            if (friendRoom && friendRoom.size > 0) {
              onlineFriends.push(String(friendId));
            }
          }
          
          // Tell the newly connected socket which of their friends are currently online
          socket.emit('friends:online_list', { onlineFriends });
        }
      } catch (e) { /* silent */ }
    })();
  }
  
  // Send initial room list when user connects
  broadcastRooms();
  
  socket.on('rooms:create', async (roomData, callback) => {
    try {
      const room = await roomService.createRoom(socket.user.id, roomData);
      socket.join(`room:${room.code}`);
      socketRooms.set(socket.id, room.code);
      broadcastRooms();
      if (callback) callback({ success: true, roomCode: room.code });
    } catch (err) {
      if (callback) callback({ success: false, message: err.message });
    }
  });

  socket.on('rooms:join', async ({ code, password }, callback) => {
    try {
      const room = await roomService.joinRoom(code, socket.user.id, password);
      socket.join(`room:${room.code}`);
      socketRooms.set(socket.id, room.code);

      // Mark player as connected
      await roomService.setConnected(code, socket.user.id, true);

      emitRoomState(code); // Notify everyone in the room
      broadcastRooms();
      await chatService.addSystemMessage(code, `${socket.user.username} joined the room`);
      if (callback) callback({ success: true, roomCode: room.code });
    } catch (err) {
      if (callback) callback({ success: false, message: err.message });
    }
  });

  const emitRoomState = async (code) => {
    try {
      const room = await roomService.getRoomByCode(code);
      if (room) {
        engine.syncPlayerProfiles(code, room);
        girgit.syncPlayerProfiles(code, room);
        io.to(`room:${code}`).emit('room:stateUpdated', room);
      }
    } catch (err) {
      console.error('Error emitting room state:', err);
    }
  };

  socket.on('room:get', async ({ code }, callback) => {
    try {
      const room = await roomService.getRoomByCode(code);
      socket.join(`room:${code}`);
      socketRooms.set(socket.id, code);

      // Mark player as online/connected
      await roomService.setConnected(code, socket.user.id, true);
      emitRoomState(code);

      if (callback) callback({ success: true, room });

      // Send current game state if in progress
      if (room.status === 'in_progress' || room.status === 'finished') {
        const isGirgitMode = room?.settings?.gameMode === 'girgit';
        if (isGirgitMode) {
          if (!girgit.isGameActive(code)) {
            room.status = 'lobby';
            room.currentRound = 0;
            await room.save();
            emitRoomState(code);
          } else {
            girgit.sendStateToUser(code, socket.id, socket.user.id);
          }
        } else {
          if (!engine.isGameActive(code)) {
            // The in-memory game state was lost (e.g., server restart). Gracefully recover by resetting to lobby.
            room.status = 'lobby';
            room.currentRound = 0;
            await room.save();
            emitRoomState(code);
          } else {
            engine.sendStateToUser(code, socket.id, socket.user.id);
          }
        }
      }
    } catch (err) {
      if (callback) callback({ success: false, message: err.message });
    }
  });

  socket.on('room:updateSettings', async ({ code, settings }, callback) => {
    try {
      await roomService.updateRoomSettings(code, socket.user.id, settings);
      emitRoomState(code);
      broadcastRooms();
      if (callback) callback({ success: true });
    } catch (err) {
      if (callback) callback({ success: false, message: err.message });
    }
  });

  socket.on('room:nextRound', async ({ code }, callback) => {
    try {
      const room = await roomService.getRoomByCode(code);
      if (!room) throw new Error('Room not found');
      const isHost = room.hostId._id.toString() === socket.user.id || (room.coHosts && room.coHosts.some(id => id._id ? id._id.toString() === socket.user.id : id.toString() === socket.user.id));
      if (!isHost) throw new Error('Only the host can proceed to the next round');

      const isGirgitMode = room?.settings?.gameMode === 'girgit';
      if (isGirgitMode) {
        girgit.nextRound(code);
      } else {
        engine.nextRound(code);
      }

      if (callback) callback({ success: true });
    } catch (err) {
      if (callback) callback({ success: false, message: err.message });
    }
  });

  socket.on('room:startGame', async ({ code }, callback) => {
    try {
      await roomService.startGame(code, socket.user.id);
      emitRoomState(code);
      broadcastRooms();

      // Dispatch to the correct engine based on gameMode
      const room = await roomService.getRoomByCode(code);
      const isGirgitMode = room?.settings?.gameMode === 'girgit';

      if (isGirgitMode) {
        await girgit.initializeGame(code);
      } else {
        await engine.initializeGame(code);
      }

      if (callback) callback({ success: true });
    } catch (err) {
      console.error('[Start Game Error]', err);
      try {
        await roomService.resetRoom(code, socket.user.id);
        emitRoomState(code);
        broadcastRooms();
      } catch (rollbackErr) {
        console.error('[Rollback Error]', rollbackErr);
      }
      if (callback) callback({ success: false, message: err.message });
    }
  });

  socket.on('game:requestState', async ({ code }) => {
    try {
      const room = await roomService.getRoomByCode(code);
      if (room && (room.status === 'in_progress' || room.status === 'finished')) {
        const isGirgitMode = room?.settings?.gameMode === 'girgit';
        if (isGirgitMode) {
          if (!girgit.isGameActive(code)) {
            room.status = 'lobby';
            room.currentRound = 0;
            await room.save();
            emitRoomState(code);
          } else {
            girgit.sendStateToUser(code, socket.id, socket.user.id);
          }
        } else {
          if (!engine.isGameActive(code)) {
            room.status = 'lobby';
            room.currentRound = 0;
            await room.save();
            emitRoomState(code);
          } else {
            engine.sendStateToUser(code, socket.id, socket.user.id);
          }
        }
      }
    } catch (err) {
      console.error(err);
    }
  });

  socket.on('room:kickPlayer', async ({ code, targetUserId }) => {
    try {
      const room = await roomService.getRoomByCode(code);
      const isHost = room && (room.hostId._id.toString() === socket.user.id || (room.coHosts && room.coHosts.some(id => (id._id ? id._id.toString() : id.toString()) === socket.user.id)));
      if (isHost) {
        await roomService.leaveRoom(code, targetUserId);
        
        // Notify game engine that the player left
        engine.handleDisconnect(code, targetUserId);
        
        // Add to banned players so they cannot rejoin
        if (!room.bannedPlayers) room.bannedPlayers = [];
        room.bannedPlayers.push(targetUserId);
        await room.save();
        
        emitRoomState(code);
        broadcastRooms();
        io.to(`room:${code}`).emit('room:kicked', { kickedUserId: targetUserId });
      }
    } catch (err) {
      console.error('Error kicking player:', err);
    }
  });

  socket.on('room:removePlayer', async ({ code, targetUserId }) => {
    try {
      const room = await roomService.getRoomByCode(code);
      const isHost = room && (room.hostId._id.toString() === socket.user.id || (room.coHosts && room.coHosts.some(id => (id._id ? id._id.toString() : id.toString()) === socket.user.id)));
      if (isHost) {
        await roomService.leaveRoom(code, targetUserId);
        
        // Notify game engine that the player left
        engine.handleDisconnect(code, targetUserId);
        
        emitRoomState(code);
        broadcastRooms();
        io.to(`room:${code}`).emit('room:removed', { removedUserId: targetUserId });
      }
    } catch (err) {
      console.error('Error removing player:', err);
    }
  });

  socket.on('room:leave', async ({ code }, callback) => {
    try {
      await roomService.leaveRoom(code, socket.user.id);
      socket.leave(`room:${code}`);
      socketRooms.delete(socket.id);
      
      // Notify game engine that the player left
      engine.handleDisconnect(code, socket.user.id);
      girgit.handleDisconnect(code, socket.user.id);
      
      emitRoomState(code);
      broadcastRooms();
      await chatService.addSystemMessage(code, `${socket.user.username} left the room`);
      if (callback) callback({ success: true });
    } catch (err) {
      if (callback) callback({ success: false, message: err.message });
    }
  });

  socket.on('room:promoteHost', async ({ code, targetUserId }, callback) => {
    try {
      const room = await roomService.getRoomByCode(code);
      const isHost = room && (room.hostId._id.toString() === socket.user.id || (room.coHosts && room.coHosts.some(id => (id._id ? id._id.toString() : id.toString()) === socket.user.id)));
      if (isHost) {
        if (room.status !== 'lobby') {
          if (callback) callback({ success: false, message: 'Cannot promote host while game is active.' });
          return;
        }
        
        if (!room.coHosts) room.coHosts = [];
        if (!room.coHosts.some(id => (id._id ? id._id.toString() : id.toString()) === targetUserId)) {
          room.coHosts.push(targetUserId);
          await room.save();
        }
        
        emitRoomState(code);
        broadcastRooms();
        if (callback) callback({ success: true });
      } else {
        if (callback) callback({ success: false, message: 'You are not the host.' });
      }
    } catch (err) {
      console.error('Error transferring host:', err);
      if (callback) callback({ success: false, message: 'Server error.' });
    }
  });

  socket.on('room:playAgain', async ({ code }, callback) => {
    try {
      await roomService.resetRoom(code, socket.user.id);
      engine.resetGame(code);
      girgit.resetGame(code);
      emitRoomState(code);
      broadcastRooms();
      if (callback) callback({ success: true });
    } catch (err) {
      if (callback) callback({ success: false, message: err.message });
    }
  });

  // GAME ENGINE EVENTS — Classic
  socket.on('game:ready', ({ code }) => {
    engine.handlePlayerReady(code, socket.user.id);
  });

  socket.on('game:clue:submit', ({ code, text }) => {
    engine.handleClueSubmit(code, socket.user.id, text);
  });

  socket.on('game:clue_reaction', ({ code, clueUserId, reactionType }) => {
    engine.handleClueReaction(code, socket.user.id, clueUserId, reactionType);
  });

  socket.on('game:discussion_ready', ({ code }) => {
    engine.handleDiscussionReady(code, socket.user.id);
  });

  socket.on('game:vote:submit', ({ code, votedForId }) => {
    engine.handleVote(code, socket.user.id, votedForId);
  });

  socket.on('game:callVote', () => {
    // Disabled per canonical rules: voting starts only when all online players are Ready to Vote or timer expires.
  });

  socket.on('game:chameleonGuess', ({ code, guess }) => {
    engine.handleChameleonGuess(code, socket.user.id, guess);
  });

  socket.on('game:playWithoutOffline', ({ code }) => {
    engine.playWithoutOffline(code);
  });

  // GAME ENGINE EVENTS — Modern Girgit
  socket.on('girgit:clue:submit', ({ code, text }) => {
    girgit.handleClueSubmit(code, socket.user.id, text);
  });

  socket.on('girgit:vote:submit', ({ code, votedForId }) => {
    girgit.handleVote(code, socket.user.id, votedForId);
  });

  socket.on('girgit:callVote', () => {
    // Disabled per canonical rules: voting starts only when all online alive players are Ready to Vote or timer expires.
  });

  socket.on('girgit:ready', ({ code }) => {
    girgit.handlePlayerReady(code, socket.user.id);
  });

  socket.on('girgit:clue_reaction', ({ code, clueUserId, reactionType }) => {
    girgit.handleClueReaction(code, socket.user.id, clueUserId, reactionType);
  });

  socket.on('girgit:discussion_ready', ({ code }) => {
    girgit.handleDiscussionReady(code, socket.user.id);
  });

  socket.on('girgit:guess_word', ({ code, word }) => {
    girgit.handleGirgitGuess(code, socket.user.id, word);
  });

  // CHAT EVENTS
  socket.on('chat:history', async ({ code }, callback) => {
    try {
      const history = await chatService.getHistory(code);
      if (callback) callback({ success: true, history: history.reverse() });
    } catch (err) {
      if (callback) callback({ success: false, message: err.message });
    }
  });

  socket.on('chat:send', async ({ code, text, replyTo }, callback) => {
    try {
      await chatService.addMessage(code, socket.user.id, socket.user.username, text, 'chat', replyTo);
      if (callback) callback({ success: true });
    } catch (err) {
      if (callback) callback({ success: false, message: err.message });
    }
  });

  socket.on('chat:react', async ({ code, messageId, emoji }, callback) => {
    try {
      await chatService.toggleReaction(code, messageId, socket.user.id, emoji);
      if (callback) callback({ success: true });
    } catch (err) {
      if (callback) callback({ success: false, message: err.message });
    }
  });

  
  // GHOST CHAT EVENTS
  socket.on('ghost:history', async ({ code }, callback) => {
    try {
      const history = await chatService.getHistory(code, 'ghost');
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

  // GIRGIT CHAT EVENTS (strictly restricted to active Girgits when 2+ Girgits exist)
  socket.on('girgit:history', async ({ code }, callback) => {
    try {
      const { GIRGIT_GAMES } = require('./services/GirgitEngine');
      const g = GIRGIT_GAMES.get(code);
      if (!g || g.girgitIds.length < 2 || !g.girgitIds.includes(socket.user.id)) {
        if (callback) callback({ success: true, history: [] });
        return;
      }
      const history = await chatService.getHistory(code, 'girgit');
      if (callback) callback({ success: true, history: history.reverse() });
    } catch (err) {
      if (callback) callback({ success: false, message: err.message });
    }
  });

  socket.on('girgit:send', async ({ code, text, replyTo }, callback) => {
    try {
      const { GIRGIT_GAMES } = require('./services/GirgitEngine');
      const g = GIRGIT_GAMES.get(code);
      if (!g || g.girgitIds.length < 2 || !g.girgitIds.includes(socket.user.id)) {
        if (callback) callback({ success: false, message: 'Girgit comms unavailable.' });
        return;
      }
      await chatService.addMessage(code, socket.user.id, socket.user.username, text, 'girgit', replyTo);
      if (callback) callback({ success: true });
    } catch (err) {
      if (callback) callback({ success: false, message: err.message });
    }
  });

  socket.on('girgit:react', async ({ code, messageId, emoji }, callback) => {
    try {
      const { GIRGIT_GAMES } = require('./services/GirgitEngine');
      const g = GIRGIT_GAMES.get(code);
      if (!g || g.girgitIds.length < 2 || !g.girgitIds.includes(socket.user.id)) {
        if (callback) callback({ success: false, message: 'Girgit comms unavailable.' });
        return;
      }
      await chatService.toggleReaction(code, messageId, socket.user.id, emoji);
      if (callback) callback({ success: true });
    } catch (err) {
      if (callback) callback({ success: false, message: err.message });
    }
  });

  // DM EVENTS
  socket.on('dm:history', async ({ targetUserId }, callback) => {
    try {
      const DirectMessage = require('./models/DirectMessage');
      const history = await DirectMessage.find({
        $or: [
          { senderId: socket.user.id, receiverId: targetUserId },
          { senderId: targetUserId, receiverId: socket.user.id }
        ]
      }).sort({ createdAt: 1 }).limit(100).lean();
      if (callback) callback({ success: true, history });
    } catch (err) {
      if (callback) callback({ success: false, message: err.message });
    }
  });

  socket.on('dm:send', async ({ targetUserId, text, replyTo }, callback) => {
    console.log(`[dm:send] from=${socket.user.id} (${socket.user.username}) to=${targetUserId} text="${text}"`);
    try {
      const DirectMessage = require('./models/DirectMessage');
      const chatService = require('./services/ChatService');
      const cleanText = chatService.filterProfanity(text);

      const msgData = {
        senderId: socket.user.id,
        receiverId: targetUserId,
        text: cleanText
      };

      // Attach reply context if provided
      if (replyTo?.messageId) {
        const original = await DirectMessage.findById(replyTo.messageId)
          .populate('senderId', 'username').lean();
        if (original) {
          msgData.replyTo = {
            messageId: original._id,
            text: original.text,
            senderUsername: original.senderId?.username || 'Unknown'
          };
        }
      }

      const msg = new DirectMessage(msgData);
      await msg.save();
      console.log(`[dm:send] saved msg._id=${msg._id}`);

      const payload = {
        _id: String(msg._id),
        senderId: String(socket.user.id),
        receiverId: String(targetUserId),
        text: cleanText,
        replyTo: msg.replyTo || null,
        reactions: [],
        createdAt: msg.createdAt
      };

      const senderRoom = `user:${socket.user.id}`;
      const recipientRoom = `user:${targetUserId}`;
      console.log(`[dm:send] emitting to ${senderRoom} and ${recipientRoom}`);

      io.to(senderRoom).emit('dm:receive', payload);
      io.to(recipientRoom).emit('dm:receive', payload);

      if (callback) callback({ success: true });
      console.log(`[dm:send] callback sent: success`);
    } catch (err) {
      console.error('[dm:send] ERROR:', err);
      if (callback) callback({ success: false, message: err.message });
    }
  });

  // React to a DM
  socket.on('dm:react', async ({ messageId, emoji, targetUserId }, callback) => {
    try {
      const DirectMessage = require('./models/DirectMessage');
      const msg = await DirectMessage.findById(messageId);
      if (!msg) return callback && callback({ success: false, message: 'Message not found' });

      const userId = socket.user.id;
      const existingIdx = msg.reactions.findIndex(
        r => r.userId.toString() === userId && r.emoji === emoji
      );

      if (existingIdx !== -1) {
        // Toggle off
        msg.reactions.splice(existingIdx, 1);
      } else {
        msg.reactions.push({ emoji, userId });
      }
      await msg.save();

      const payload = {
        messageId: String(messageId),
        reactions: msg.reactions.map(r => ({ emoji: r.emoji, userId: String(r.userId) }))
      };

      io.to(`user:${socket.user.id}`).emit('dm:reaction_update', payload);
      io.to(`user:${targetUserId}`).emit('dm:reaction_update', payload);

      if (callback) callback({ success: true });
    } catch (err) {
      console.error('[dm:react] ERROR:', err);
      if (callback) callback({ success: false, message: err.message });
    }
  });

  socket.on('user:updateAvatar', async ({ seed }, callback) => {
    try {
      const User = require('./models/User');
      const user = await User.findById(socket.user.id);
      if (user) {
        const gender = Math.random() > 0.5 ? 'male' : 'female';
        const num = Math.floor(Math.random() * 20) + 1;
        user.avatarUrl = `/avatars/${gender}/${num}.webp`;
        await user.save();
        
        // Update room state if they are in a room
        const code = socketRooms.get(socket.id);
        if (code) {
          const roomService = require('./services/RoomService');
          const room = await roomService.getRoomByCode(code);
          if (room) {
            const p = room.players.find(p => p.userId._id.toString() === socket.user.id);
            if (p) {
              p.userId.avatarUrl = user.avatarUrl; // Update populated obj locally before broadcast
            }
            io.to(`room:${code}`).emit('room:stateUpdated', room);
          }
        }
        
        if (callback) callback({ success: true, avatarUrl: user.avatarUrl });
      }
    } catch (err) {
      if (callback) callback({ success: false, message: err.message });
    }
  });

  const currentRoom = socketRooms.get(socket.id);
  if (currentRoom) {
    engine.handleDisconnect(currentRoom, socket.user?.id);
    socketRooms.delete(socket.id);
  }

  socket.on('disconnect', async () => {
    console.log(`Socket disconnected: ${socket.id}`);
    const code = socketRooms.get(socket.id);
    if (code && socket.user) {
      engine.handleDisconnect(code, socket.user.id);
      girgit.handleDisconnect(code, socket.user.id);
      socketRooms.delete(socket.id);
      await roomService.setConnected(code, socket.user.id, false);
      emitRoomState(code);
    }

    // Notify friends that this user went offline (only if no other sockets for this user)
    if (socket.user?.id) {
      const userRoom = io.sockets.adapter.rooms.get(`user:${socket.user.id}`);
      const stillConnected = userRoom && userRoom.size > 0;
      if (!stillConnected) {
        try {
          const User = require('./models/User');
          const me = await User.findById(socket.user.id).select('friends').lean();
          if (me?.friends?.length) {
            const offlinePayload = { userId: String(socket.user.id) };
            for (const friendId of me.friends) {
              io.to(`user:${friendId}`).emit('user:offline', offlinePayload);
            }
          }
        } catch (e) { /* silent */ }
      }
    }
  });
});

// Periodic Room Cleanup Job (Runs every 30 seconds)
setInterval(async () => {
  try {
    const Room = require('./models/Room');
    const allRooms = await Room.find({ status: { $ne: 'finished' } });
    
    let cleanedCount = 0;
    for (const room of allRooms) {
      const roomClients = io.sockets.adapter.rooms.get(`room:${room.code}`);
      if (!roomClients || roomClients.size === 0) {
        // No active socket connections for this room
        if (!room.emptySince) {
          // Just became empty (or wasn't tracked), start the timer
          room.emptySince = new Date();
          await room.save();
        } else if (Date.now() - new Date(room.emptySince).getTime() > 60 * 1000) {
          // Empty for > 1 mins, now we can safely destroy it
          room.status = 'finished';
          await room.save();
          
          // Delete chat messages for this vanished room
          const ChatMessage = require('./models/ChatMessage');
          await ChatMessage.deleteMany({ roomId: room._id });
          
          // Also cleanup both game engines if active (clears timers & maps)
          const engineMod = require('./services/GameEngine');
          const girgitMod = require('./services/GirgitEngine');
          if (engineMod.getInstance()) {
            engineMod.getInstance().resetGame(room.code);
          } else if (engineMod.ACTIVE_GAMES) {
            engineMod.ACTIVE_GAMES.delete(room.code);
          }
          if (girgitMod.getInstance()) {
            girgitMod.getInstance().resetGame(room.code);
          } else if (girgitMod.GIRGIT_GAMES) {
            girgitMod.GIRGIT_GAMES.delete(room.code);
          }
          cleanedCount++;
        }
      } else {
        // Has active connections, make sure empty timer is cleared
        if (room.emptySince) {
          room.emptySince = null;
          await room.save();
        }
        
        // Also check for individual stale players and kick them if they've been gone for 1 minute
        let hasKicked = false;
        const roomService = require('./services/RoomService');
        for (const player of [...room.players]) {
          if (!player.isConnected && player.offlineSince && (Date.now() - new Date(player.offlineSince).getTime() > 60 * 1000)) {
            await roomService.leaveRoom(room.code, player.userId || player.userId._id);
            hasKicked = true;
          }
        }
        if (hasKicked) {
          cleanedCount++;
          // Notify room so UI updates for remaining players
          const updatedRoom = await roomService.getRoomByCode(room.code);
          if (updatedRoom) {
            io.to(`room:${room.code}`).emit('room:stateUpdated', updatedRoom);
          }
        }
      }
    }
    
    if (cleanedCount > 0) {
      console.log(`[Cleanup] Finished ${cleanedCount} inactive rooms.`);
      broadcastRooms();
    }
  } catch (err) {
    console.error('Room cleanup error:', err);
  }
}, 30 * 1000); // 30 seconds

const PORT = process.env.PORT || 4001;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});


