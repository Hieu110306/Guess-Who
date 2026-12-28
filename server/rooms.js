const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateRoomCode(length = 5) {
  let code = '';
  for (let i = 0; i < length; i++) {
    code += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  }
  return code;
}

export class RoomManager {
  constructor() {
    this.rooms = new Map();
  }

  createRoom({ hostSocketId, playerName, roomName, password, deck }) {
    let code = generateRoomCode(5);
    while (this.rooms.has(code)) {
      code = generateRoomCode(5);
    }

    const cleanHost = (playerName || '').trim().slice(0, 24) || 'Người chơi 1';
    const cleanPassword = (password || '').trim().slice(0, 32);
    const cleanRoomName = (roomName || '').trim().slice(0, 36) || `Phòng của ${cleanHost}`;

    const room = {
      code,
      name: cleanRoomName,
      password: cleanPassword,
      deck,
      status: 'waiting', // waiting | picking | playing | finished
      players: [
        {
          id: hostSocketId,
          name: cleanHost,
          secretId: null,
          remainingCount: deck.characters.length,
          flippedIds: [],
          readyForRematch: false,
          askedTraits: {},
        },
      ],
      spectators: [],
      turnSocketId: null,
      winnerSocketId: null,
      lastResult: null,
      messages: [],
      pendingQuestion: null,
      createdAt: Date.now(),
    };

    this.rooms.set(code, room);
    return room;
  }

  getRoom(code) {
    if (!code) return null;
    return this.rooms.get(code.toUpperCase().trim()) || null;
  }

  findRoomBySocket(socketId) {
    for (const room of this.rooms.values()) {
      if (
        room.players.some((p) => p.id === socketId) ||
        room.spectators.some((s) => s.id === socketId)
      ) {
        return room;
      }
    }
    return null;
  }

  listPublicRooms() {
    const list = [];
    for (const room of this.rooms.values()) {
      if (room.players.length === 0) continue;
      list.push({
        code: room.code,
        name: room.name,
        hasPassword: Boolean(room.password),
        status: room.status,
        deckName: room.deck?.name || 'Bộ cổ điển',
        cardCount: room.deck?.characters?.length || 0,
        playerCount: room.players.length,
        playerNames: room.players.map((p) => p.name),
        spectatorCount: room.spectators.length,
        createdAt: room.createdAt,
      });
    }
    // Sort waiting rooms first, then newest first
    return list.sort((a, b) => {
      const aOpen = a.playerCount < 2 ? 0 : 1;
      const bOpen = b.playerCount < 2 ? 0 : 1;
      if (aOpen !== bOpen) return aOpen - bOpen;
      return b.createdAt - a.createdAt;
    });
  }

  joinRoom(code, { socketId, playerName, password, asSpectator = false }) {
    const room = this.getRoom(code);
    if (!room) return { error: 'Không tìm thấy phòng này. Hãy kiểm tra lại mã phòng!' };

    if (room.password && room.password !== (password || '').trim()) {
      return {
        error: 'Mật khẩu phòng không chính xác!',
        needPassword: true,
      };
    }

    const cleanName = (playerName || '').trim().slice(0, 24) || (asSpectator ? 'Khán giả' : 'Người chơi 2');

    if (asSpectator) {
      room.spectators.push({ id: socketId, name: cleanName });
      room.messages.push({
        id: `sys-${Date.now()}`,
        type: 'system',
        text: `👁 ${cleanName} đã vào xem trận đấu (Khán giả).`,
        time: Date.now(),
      });
      return { room, role: 'spectator' };
    }

    if (room.players.length >= 2) {
      return { error: 'Phòng đã đủ 2 người chơi! Bạn có thể chọn vào làm Khán giả để xem.' };
    }

    room.players.push({
      id: socketId,
      name: cleanName,
      secretId: null,
      remainingCount: room.deck.characters.length,
      flippedIds: [],
      readyForRematch: false,
      askedTraits: {},
    });

    this.startMatch(room);
    return { room, role: 'player' };
  }

  startMatch(room) {
    const chars = room.deck.characters;
    for (const p of room.players) {
      p.secretId = null;
      p.remainingCount = chars.length;
      p.flippedIds = [];
      p.readyForRematch = false;
      p.askedTraits = {};
    }
    room.status = 'picking';
    room.winnerSocketId = null;
    room.lastResult = null;
    room.pendingQuestion = null;
    room.turnSocketId = null;
    room.messages = [
      {
        id: `sys-${Date.now()}`,
        type: 'system',
        text: 'Hãy chọn nhân vật bí mật của bạn! Khi cả hai chọn xong, trận đấu sẽ bắt đầu.',
        time: Date.now(),
      },
    ];
  }

  removeParticipant(socketId) {
    const room = this.findRoomBySocket(socketId);
    if (!room) return null;

    const wasPlayer = room.players.some((p) => p.id === socketId);
    if (wasPlayer) {
      const leaving = room.players.find((p) => p.id === socketId);
      room.players = room.players.filter((p) => p.id !== socketId);
      if (room.players.length === 0) {
        this.rooms.delete(room.code);
        return { roomCode: room.code, deleted: true };
      }

      room.status = 'waiting';
      room.pendingQuestion = null;
      room.messages.push({
        id: `sys-${Date.now()}`,
        type: 'system',
        text: `${leaving?.name || 'Đối thủ'} đã rời phòng. Đang chờ người chơi mới vào lại...`,
        time: Date.now(),
      });
      return { room, deleted: false, wasPlayer: true };
    }

    // Was a spectator
    const spec = room.spectators.find((s) => s.id === socketId);
    room.spectators = room.spectators.filter((s) => s.id !== socketId);
    if (spec) {
      room.messages.push({
        id: `sys-${Date.now()}`,
        type: 'system',
        text: `${spec.name} đã rời khỏi vị trí khán giả.`,
        time: Date.now(),
      });
    }
    return { room, deleted: false, wasPlayer: false };
  }

  serializeForSocket(room, socketId) {
    const isPlayer = room.players.some((p) => p.id === socketId);
    const me = isPlayer ? room.players.find((p) => p.id === socketId) : null;
    const opponent = isPlayer ? room.players.find((p) => p.id !== socketId) : null;
    const spectatorMe = !isPlayer ? room.spectators.find((s) => s.id === socketId) : null;

    return {
      code: room.code,
      name: room.name,
      hasPassword: Boolean(room.password),
      role: isPlayer ? 'player' : 'spectator',
      deck: room.deck,
      status: room.status,
      turnSocketId: room.turnSocketId,
      isMyTurn: isPlayer && room.turnSocketId === socketId,
      winnerSocketId: room.winnerSocketId,
      lastResult: room.lastResult,
      pendingQuestion: room.pendingQuestion,
      messages: room.messages.slice(-100),
      spectatorCount: room.spectators.length,
      spectatorName: spectatorMe?.name || null,
      // Safe public overview of both players (no secretId while playing!)
      // flippedIds is only exposed to spectators (or after match finishes)
      playersInfo: room.players.map((p) => ({
        id: p.id,
        name: p.name,
        hasPicked: Boolean(p.secretId),
        remainingCount: p.remainingCount,
        flippedIds: !isPlayer || room.status === 'finished' ? (p.flippedIds || []) : [],
        isTurn: room.turnSocketId === p.id,
        secretId: room.status === 'finished' ? p.secretId : null,
      })),
      me: me
        ? {
            id: me.id,
            name: me.name,
            secretId: me.secretId,
            remainingCount: me.remainingCount,
            readyForRematch: me.readyForRematch,
            askedTraits: me.askedTraits || {},
          }
        : null,
      opponent: opponent
        ? {
            id: opponent.id,
            name: opponent.name,
            hasPicked: Boolean(opponent.secretId),
            secretId: room.status === 'finished' ? opponent.secretId : null,
            remainingCount: opponent.remainingCount,
            readyForRematch: opponent.readyForRematch,
          }
        : null,
    };
  }
}
