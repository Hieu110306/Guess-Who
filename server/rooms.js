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

  createRoom({ hostSocketId, playerName, deck }) {
    let code = generateRoomCode(5);
    while (this.rooms.has(code)) {
      code = generateRoomCode(5);
    }

    const room = {
      code,
      deck,
      status: 'waiting', // waiting | playing | finished
      players: [
        {
          id: hostSocketId,
          name: playerName || 'Người chơi 1',
          secretId: null,
          remainingCount: deck.characters.length,
          readyForRematch: false,
        },
      ],
      turnSocketId: null,
      winnerSocketId: null,
      lastResult: null,
      messages: [],
      pendingQuestion: null, // { id, fromId, fromName, text }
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
      if (room.players.some((p) => p.id === socketId)) {
        return room;
      }
    }
    return null;
  }

  joinRoom(code, { socketId, playerName }) {
    const room = this.getRoom(code);
    if (!room) return { error: 'Không tìm thấy phòng này. Hãy kiểm tra lại mã phòng!' };
    if (room.players.length >= 2) return { error: 'Phòng đã đủ 2 người chơi!' };

    room.players.push({
      id: socketId,
      name: playerName || 'Người chơi 2',
      secretId: null,
      remainingCount: room.deck.characters.length,
      readyForRematch: false,
    });

    this.startMatch(room);
    return { room };
  }

  startMatch(room) {
    const chars = room.deck.characters;
    for (const p of room.players) {
      p.secretId = null;
      p.remainingCount = chars.length;
      p.readyForRematch = false;
      p.askedTraits = {}; // { [traitId]: true/false }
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

  removePlayer(socketId) {
    const room = this.findRoomBySocket(socketId);
    if (!room) return null;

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
      text: 'Đối thủ đã rời phòng. Bạn có thể chờ người mới vào lại bằng mã phòng.',
      time: Date.now(),
    });
    return { room, deleted: false };
  }

  serializeForPlayer(room, socketId) {
    const me = room.players.find((p) => p.id === socketId);
    const opponent = room.players.find((p) => p.id !== socketId);

    return {
      code: room.code,
      deck: room.deck,
      status: room.status,
      turnSocketId: room.turnSocketId,
      isMyTurn: room.turnSocketId === socketId,
      winnerSocketId: room.winnerSocketId,
      lastResult: room.lastResult,
      pendingQuestion: room.pendingQuestion,
      messages: room.messages.slice(-100),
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
            // Only reveal opponent secret when match is finished!
            secretId: room.status === 'finished' ? opponent.secretId : null,
            remainingCount: opponent.remainingCount,
            readyForRematch: opponent.readyForRematch,
          }
        : null,
    };
  }
}
