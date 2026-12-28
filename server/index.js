import express from 'express';
import http from 'http';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { Server } from 'socket.io';
import { RoomManager } from './rooms.js';
import { TRAIT_QUESTIONS } from '../client/src/data/characters.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
  // Allow syncing custom deck DataURL images smoothly
  maxHttpBufferSize: 10 * 1024 * 1024,
});

const rooms = new RoomManager();

function emitRoomState(room) {
  for (const p of room.players) {
    io.to(p.id).emit('room:state', rooms.serializeForPlayer(room, p.id));
  }
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, activeRooms: rooms.rooms.size });
});

// Serve built client in production if dist exists
const clientDist = path.join(__dirname, '..', 'client', 'dist');
app.use(express.static(clientDist));
app.get('/{*splat}', (_req, res) => {
  res.sendFile(path.join(clientDist, 'index.html'));
});

io.on('connection', (socket) => {
  socket.on('room:create', ({ playerName, deck }, cb) => {
    try {
      if (!deck || !Array.isArray(deck.characters) || deck.characters.length < 4) {
        return cb?.({ error: 'Bộ nhân vật cần ít nhất 4 thẻ!' });
      }
      // Clean up previous room if any
      const prev = rooms.removePlayer(socket.id);
      if (prev && !prev.deleted) emitRoomState(prev.room);

      const room = rooms.createRoom({
        hostSocketId: socket.id,
        playerName: (playerName || '').trim().slice(0, 24) || 'Người chơi 1',
        deck,
      });
      socket.join(room.code);
      const state = rooms.serializeForPlayer(room, socket.id);
      cb?.({ ok: true, state });
    } catch (err) {
      cb?.({ error: 'Không thể tạo phòng. Vui lòng thử lại.' });
    }
  });

  socket.on('room:join', ({ code, playerName }, cb) => {
    try {
      const prev = rooms.removePlayer(socket.id);
      if (prev && !prev.deleted) emitRoomState(prev.room);

      const result = rooms.joinRoom(code, {
        socketId: socket.id,
        playerName: (playerName || '').trim().slice(0, 24) || 'Người chơi 2',
      });
      if (result.error) return cb?.({ error: result.error });

      socket.join(result.room.code);
      emitRoomState(result.room);
      cb?.({ ok: true, state: rooms.serializeForPlayer(result.room, socket.id) });
    } catch (err) {
      cb?.({ error: 'Không thể vào phòng. Vui lòng thử lại.' });
    }
  });

  socket.on('room:leave', () => {
    const res = rooms.removePlayer(socket.id);
    if (res && !res.deleted) {
      socket.leave(res.room.code);
      emitRoomState(res.room);
    }
  });

  socket.on('game:pickSecret', ({ characterId }) => {
    const room = rooms.findRoomBySocket(socket.id);
    if (!room || room.status !== 'picking') return;
    const me = room.players.find((p) => p.id === socket.id);
    if (!me) return;
    const exists = room.deck.characters.some((c) => c.id === characterId);
    if (!exists) return;

    me.secretId = characterId;

    if (room.players.length === 2 && room.players.every((p) => Boolean(p.secretId))) {
      room.status = 'playing';
      room.turnSocketId = room.players[Math.floor(Math.random() * room.players.length)].id;
      room.messages = [
        {
          id: `sys-${Date.now()}`,
          type: 'system',
          text: room.deck?.isBuiltIn
            ? 'Cả hai đã chọn xong! Hệ thống tự động trả lời CÓ/KHÔNG chính xác để chống gian lận.'
            : 'Cả hai đã chọn xong! Hãy hỏi câu hỏi Có/Không để tìm ra nhân vật bí mật của đối thủ.',
          time: Date.now(),
        },
      ];
    }
    emitRoomState(room);
  });

  socket.on('game:updateRemaining', ({ count }) => {
    const room = rooms.findRoomBySocket(socket.id);
    if (!room) return;
    const p = room.players.find((pl) => pl.id === socket.id);
    if (!p) return;
    p.remainingCount = Math.max(0, Math.min(room.deck.characters.length, Number(count) || 0));
    emitRoomState(room);
  });

  socket.on('game:ask', ({ text, traitId }) => {
    const room = rooms.findRoomBySocket(socket.id);
    if (!room || room.status !== 'playing') return;
    if (room.turnSocketId !== socket.id) return;
    if (room.pendingQuestion) return;

    const me = room.players.find((p) => p.id === socket.id);
    const opponent = room.players.find((p) => p.id !== socket.id);
    if (!me || !opponent) return;

    // Server-authoritative auto-answer for built-in trait questions (prevents cheating!)
    if (traitId && room.deck?.isBuiltIn) {
      const traitQ = TRAIT_QUESTIONS.find((q) => q.id === traitId);
      if (!traitQ) return;
      const oppSecretChar = room.deck.characters.find((c) => c.id === opponent.secretId);
      if (!oppSecretChar) return;

      const isYes = Boolean(traitQ.test(oppSecretChar));
      me.askedTraits = { ...(me.askedTraits || {}), [traitId]: isYes };

      const now = Date.now();
      room.messages.push({
        id: `q-${now}`,
        type: 'question',
        senderId: socket.id,
        senderName: me.name,
        text: traitQ.label,
        time: now,
      });
      room.messages.push({
        id: `a-${now + 1}`,
        type: 'answer',
        senderId: 'system',
        senderName: `Hệ thống (trả lời thay ${opponent.name})`,
        text: isYes ? 'CÓ' : 'KHÔNG',
        isYes,
        autoAnswered: true,
        time: now + 1,
      });
      room.pendingQuestion = null;
      room.turnSocketId = opponent.id;
      emitRoomState(room);
      return;
    }

    const clean = (text || '').trim().slice(0, 180);
    if (!clean) return;

    const q = {
      id: `q-${Date.now()}`,
      fromId: socket.id,
      fromName: me.name,
      text: clean,
    };
    room.pendingQuestion = q;
    room.messages.push({
      id: q.id,
      type: 'question',
      senderId: socket.id,
      senderName: me.name,
      text: clean,
      time: Date.now(),
    });
    emitRoomState(room);
  });

  socket.on('game:answer', ({ answer }) => {
    const room = rooms.findRoomBySocket(socket.id);
    if (!room || room.status !== 'playing') return;
    if (!room.pendingQuestion) return;
    if (room.pendingQuestion.fromId === socket.id) return;

    const me = room.players.find((p) => p.id === socket.id);
    const questioner = room.players.find((p) => p.id === room.pendingQuestion.fromId);
    if (!me || !questioner) return;

    const isYes = answer === 'yes';
    room.messages.push({
      id: `a-${Date.now()}`,
      type: 'answer',
      senderId: socket.id,
      senderName: me.name,
      text: isYes ? 'CÓ' : 'KHÔNG',
      isYes,
      time: Date.now(),
    });
    room.pendingQuestion = null;
    // After answering, it becomes the answering player's turn to ask/guess
    room.turnSocketId = socket.id;
    emitRoomState(room);
  });

  socket.on('game:chat', ({ text }) => {
    const room = rooms.findRoomBySocket(socket.id);
    if (!room) return;
    const clean = (text || '').trim().slice(0, 200);
    if (!clean) return;
    const me = room.players.find((p) => p.id === socket.id);
    if (!me) return;

    room.messages.push({
      id: `m-${Date.now()}`,
      type: 'chat',
      senderId: socket.id,
      senderName: me.name,
      text: clean,
      time: Date.now(),
    });
    emitRoomState(room);
  });

  socket.on('game:endTurn', () => {
    const room = rooms.findRoomBySocket(socket.id);
    if (!room || room.status !== 'playing') return;
    if (room.turnSocketId !== socket.id || room.pendingQuestion) return;
    const other = room.players.find((p) => p.id !== socket.id);
    if (other) {
      room.turnSocketId = other.id;
      emitRoomState(room);
    }
  });

  socket.on('game:guess', ({ characterId }) => {
    const room = rooms.findRoomBySocket(socket.id);
    if (!room || room.status !== 'playing') return;
    if (room.turnSocketId !== socket.id) return;

    const me = room.players.find((p) => p.id === socket.id);
    const opponent = room.players.find((p) => p.id !== socket.id);
    if (!me || !opponent) return;

    const guessedChar = room.deck.characters.find((c) => c.id === characterId);
    if (!guessedChar) return;

    const isCorrect = opponent.secretId === characterId;
    room.status = 'finished';
    room.pendingQuestion = null;
    room.winnerSocketId = isCorrect ? me.id : opponent.id;
    room.lastResult = {
      guesserId: me.id,
      guesserName: me.name,
      guessedName: guessedChar.name,
      correct: isCorrect,
    };
    room.messages.push({
      id: `sys-${Date.now()}`,
      type: 'system',
      text: isCorrect
        ? `${me.name} đã đoán đúng "${guessedChar.name}" và giành chiến thắng!`
        : `${me.name} đã đoán sai ("${guessedChar.name}"). ${opponent.name} giành chiến thắng!`,
      time: Date.now(),
    });
    emitRoomState(room);
  });

  socket.on('game:rematch', () => {
    const room = rooms.findRoomBySocket(socket.id);
    if (!room || room.status !== 'finished') return;
    const me = room.players.find((p) => p.id === socket.id);
    if (!me) return;
    me.readyForRematch = true;

    if (room.players.length === 2 && room.players.every((p) => p.readyForRematch)) {
      rooms.startMatch(room);
    }
    emitRoomState(room);
  });

  socket.on('disconnect', () => {
    const res = rooms.removePlayer(socket.id);
    if (res && !res.deleted) {
      emitRoomState(res.room);
    }
  });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`Guess Who server running on http://localhost:${PORT}`);
});
