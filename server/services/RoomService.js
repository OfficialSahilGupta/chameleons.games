const Room = require('../models/Room');
const crypto = require('crypto');

const COLORS = [
  'MAGENTA', 'CRIMSON', 'INDIGO', 'COBALT', 'AZURE', 'CYAN', 
  'EMERALD', 'JADE', 'VIOLET', 'ONYX', 'OBSIDIAN', 'AMBER', 
  'RUBY', 'TOPAZ', 'SAPPHIRE', 'SCARLET', 'NEON', 'AQUA'
];

const LIZARDS = [
  'GECKO', 'IGUANA', 'SKINK', 'MONITOR', 'DRAGON', 'AGAMA', 
  'ANOLE', 'TEGU', 'CHAMELEON', 'THORNY', 'GILA', 'BASILISK', 
  'CHUCKWALLA', 'UROMASTYX', 'SWIFT', 'VIPER'
];

class RoomService {
  async getAllRooms() {
    return Room.find({ status: { $in: ['lobby', 'in_progress', 'voting'] } })
      .populate('hostId', 'username avatarUrl')
      .populate('coHosts', 'username avatarUrl')
      .populate('players.userId', 'username avatarUrl')
      .sort({ createdAt: -1 });
  }

  async leaveAllOtherRooms(userId, ignoreCode = null) {
    const activeRooms = await Room.find({
      status: { $ne: 'finished' },
      'players.userId': userId
    });
    
    for (const room of activeRooms) {
      if (room.code !== ignoreCode) {
        await this.leaveRoom(room.code, userId);
      }
    }
  }

  async getRoomByCode(code) {
    return Room.findOne({ code })
      .populate('hostId', 'username avatarUrl')
      .populate('coHosts', 'username avatarUrl')
      .populate('players.userId', 'username avatarUrl');
  }

  async createRoom(hostId, roomData) {
    // Automatically leave any other active rooms before creating a new one
    await this.leaveAllOtherRooms(hostId);

    let code;
    let isUnique = false;
    let attempts = 0;
    while (!isUnique && attempts < 10) {
      const color = COLORS[Math.floor(Math.random() * COLORS.length)].toLowerCase();
      const lizard = LIZARDS[Math.floor(Math.random() * LIZARDS.length)].toLowerCase();
      code = `${color}-${lizard}`;
      const existing = await Room.findOne({ code });
      if (!existing) isUnique = true;
      attempts++;
    }

    if (!isUnique) {
      // Fallback if somehow collisions happen (very unlikely)
      code = crypto.randomBytes(4).toString('hex').toLowerCase();
    }

    const room = new Room({
      code,
      name: roomData.name || `${roomData.hostName}'s Room`,
      hostId,
      settings: {
        maxPlayers: roomData.maxPlayers || 8,
        minPlayers: roomData.minPlayers || 3,
        roundCount: roomData.roundCount || 3,
        timerSeconds: roomData.timerSeconds || 30,
        discussionSeconds: roomData.discussionSeconds || 180,
        votingSeconds: roomData.votingSeconds || 30,
        enabledCategories: roomData.enabledCategories || [],
        isPrivate: roomData.isPrivate || false,
        password: roomData.password || '',
        turnMode: roomData.turnMode || 'simultaneous',
        allowSpectators: roomData.allowSpectators || false,
        gameMode: roomData.gameMode || 'classic',
        girgitCount: roomData.girgitCount || 1,
        girgitAwareness: roomData.girgitAwareness || 'aware',
        girgitsKnowEachOther: roomData.girgitsKnowEachOther || false,
        wordCloseness: roomData.wordCloseness || 'medium',
        girgitWordAssignment: roomData.girgitWordAssignment || 'same',
        tieVote: roomData.tieVote || 'no_elimination',
        lastChanceGuess: roomData.lastChanceGuess || false
      },

      players: [{
        userId: hostId,
        isReady: false,
        isConnected: true
      }]
    });
    return room.save();
  }

  async joinRoom(code, userId, password = '') {
    // Automatically leave any other active rooms before joining this one
    await this.leaveAllOtherRooms(userId, code);

    const room = await this.getRoomByCode(code);
    if (!room) throw new Error('Room not found');
    
    // Check if player is banned
    if (room.bannedPlayers && room.bannedPlayers.some(bannedId => bannedId.toString() === userId.toString())) {
      throw new Error('You have been kicked and cannot rejoin this room.');
    }
    
    // Check if player is already in room
    const existingPlayer = room.players.find(p => p.userId._id.toString() === userId.toString());
    
    if (existingPlayer) {
      existingPlayer.isConnected = true;
      room.emptySince = null; // Clear grace period if rejoining
      return room.save();
    }

    // New player trying to join
    if (room.settings.isPrivate) {
      if (!password || room.settings.password !== password) {
        throw new Error('Invalid or missing password for this private room.');
      }
    }

    if (room.players.length >= room.settings.maxPlayers) {
      throw new Error('Room is full');
    }

    room.players.push({
      userId,
      isReady: false,
      isConnected: true,
      isSpectator: room.status !== 'lobby'
    });
    
    room.emptySince = null; // Clear grace period when someone joins
    
    return room.save();
  }

  async updateRoomSettings(code, userId, newSettings) {
    const room = await this.getRoomByCode(code);
    if (!room) throw new Error('Room not found');
    const isHost = room.hostId._id.toString() === userId.toString() || (room.coHosts && room.coHosts.some(id => id._id ? id._id.toString() === userId.toString() : id.toString() === userId.toString()));
    if (!isHost) throw new Error('Only the host can update settings');

    if (newSettings.name) {
      room.name = newSettings.name;
      delete newSettings.name;
    }
    
    // Explicitly update settings to trigger mongoose change tracking
    for (const key in newSettings) {
      room.settings[key] = newSettings[key];
    }
    room.markModified('settings');
    
    return room.save();
  }

  async leaveRoom(code, userId) {
    const room = await this.getRoomByCode(code);
    if (!room) throw new Error('Room not found');

    const initialLength = room.players.length;
    room.players = room.players.filter(p => p.userId._id.toString() !== userId.toString());

    if (room.players.length === 0) {
      // Room explicitly abandoned by all players, destroy it immediately
      room.status = 'finished';
    } else if (room.hostId._id.toString() === userId.toString()) {
      // Host migration: prefer a coHost if available
      if (room.coHosts && room.coHosts.length > 0) {
        room.hostId = room.coHosts[0];
        room.coHosts = room.coHosts.slice(1);
      } else {
        room.hostId = room.players[0].userId;
      }
    }

    if (room.coHosts) {
      room.coHosts = room.coHosts.filter(id => id._id ? id._id.toString() !== userId.toString() : id.toString() !== userId.toString());
    }

    if (initialLength !== room.players.length) {
      return room.save();
    }
    return room;
  }

  async setConnected(code, userId, connected) {
    const room = await this.getRoomByCode(code);
    if (!room) return;
    const player = room.players.find(p => p.userId && p.userId._id && p.userId._id.toString() === userId.toString());
    if (player) {
      player.isConnected = connected;
      if (!connected) {
        player.offlineSince = new Date();
      } else {
        player.offlineSince = null;
      }
      if (connected) room.emptySince = null; // reset grace period if someone reconnected
      await room.save();
    }
  }



  async startGame(code, userId) {
    const room = await this.getRoomByCode(code);
    if (!room) throw new Error('Room not found');
    const isHost = room.hostId._id.toString() === userId.toString() || (room.coHosts && room.coHosts.some(id => id._id ? id._id.toString() === userId.toString() : id.toString() === userId.toString()));
    if (!isHost) throw new Error('Only the host can start the game');

    if (room.players.length < room.settings.minPlayers) {
      throw new Error(`Need at least ${room.settings.minPlayers} players`);
    }

    room.status = 'in_progress';
    room.currentRound = 1;
    return room.save();
  }

  async resetRoom(code, userId) {
    const room = await this.getRoomByCode(code);
    if (!room) throw new Error('Room not found');
    const isHost = room.hostId._id.toString() === userId.toString() || (room.coHosts && room.coHosts.some(id => id._id ? id._id.toString() === userId.toString() : id.toString() === userId.toString()));
    if (!isHost) throw new Error('Only the host can reset the room');

    room.status = 'lobby';
    room.currentRound = 0;

    return room.save();
  }
}

module.exports = new RoomService();
