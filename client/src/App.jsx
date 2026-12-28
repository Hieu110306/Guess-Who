import React, { useEffect, useMemo, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { DEFAULT_DECK, DEFAULT_DECK_ID, loadCustomDecks, saveCustomDecks } from './data/characters';
import Lobby from './components/Lobby';
import GameRoom from './components/GameRoom';
import LocalGame from './components/LocalGame';
import DeckBuilder from './components/DeckBuilder';

export default function App() {
  const [playerName, setPlayerName] = useState(
    () => localStorage.getItem('guess_who_player_name') || ''
  );
  const [player2Name, setPlayer2Name] = useState('Người chơi 2');
  const [customDecks, setCustomDecks] = useState(() => loadCustomDecks());
  const [selectedDeckId, setSelectedDeckId] = useState(DEFAULT_DECK_ID);
  const [showDeckBuilder, setShowDeckBuilder] = useState(false);

  const [mode, setMode] = useState('lobby'); // 'lobby' | 'online' | 'solo' | 'local'
  const [roomState, setRoomState] = useState(null);
  const [publicRooms, setPublicRooms] = useState([]);
  const [error, setError] = useState('');
  const [connecting, setConnecting] = useState(false);

  const socketRef = useRef(null);

  const initialRoomCode = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    return (params.get('room') || '').toUpperCase().slice(0, 6);
  }, []);

  const allDecks = useMemo(() => [DEFAULT_DECK, ...customDecks], [customDecks]);
  const selectedDeck = useMemo(
    () => allDecks.find((d) => d.id === selectedDeckId) || DEFAULT_DECK,
    [allDecks, selectedDeckId]
  );

  useEffect(() => {
    localStorage.setItem('guess_who_player_name', playerName);
  }, [playerName]);

  const ensureSocket = () => {
    if (socketRef.current) return socketRef.current;

    const serverUrl = import.meta.env.VITE_SERVER_URL || window.location.origin;
    const socket = io(serverUrl, {
      transports: ['websocket', 'polling'],
      autoConnect: true,
    });

    socket.on('lobby:rooms', (list) => {
      if (Array.isArray(list)) setPublicRooms(list);
    });

    socket.on('room:state', (nextState) => {
      setRoomState(nextState);
    });

    socket.on('connect_error', () => {
      setConnecting(false);
    });

    socketRef.current = socket;
    return socket;
  };

  // Connect on mount so the live room list updates automatically
  useEffect(() => {
    const socket = ensureSocket();
    socket.emit('lobby:list', (res) => {
      if (Array.isArray(res?.rooms)) setPublicRooms(res.rooms);
    });
    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, []);

  const handleRefreshRooms = () => {
    const socket = ensureSocket();
    socket.emit('lobby:list', (res) => {
      if (Array.isArray(res?.rooms)) setPublicRooms(res.rooms);
    });
  };

  const handleSaveDecks = (next) => {
    saveCustomDecks(next);
    setCustomDecks(next);
    if (!next.some((d) => d.id === selectedDeckId) && selectedDeckId !== DEFAULT_DECK_ID) {
      setSelectedDeckId(DEFAULT_DECK_ID);
    }
  };

  const handleCreateRoom = ({ roomName = '', password = '' } = {}) => {
    setError('');
    setConnecting(true);
    const socket = ensureSocket();
    socket.emit(
      'room:create',
      {
        playerName: playerName.trim() || 'Chủ phòng',
        roomName,
        password,
        deck: selectedDeck,
      },
      (res) => {
        setConnecting(false);
        if (res?.error) {
          setError(res.error);
          return;
        }
        setRoomState(res.state);
        setMode('online');
      }
    );
  };

  const handleJoinRoom = (code, { password = '', asSpectator = false } = {}, onResult) => {
    const clean = (code || '').trim().toUpperCase();
    if (!clean) {
      setError('Hãy nhập mã phòng.');
      onResult?.({ error: 'Hãy nhập mã phòng.' });
      return;
    }
    setError('');
    setConnecting(true);
    const socket = ensureSocket();
    socket.emit(
      'room:join',
      {
        code: clean,
        playerName: playerName.trim() || (asSpectator ? 'Khán giả' : 'Người chơi 2'),
        password,
        asSpectator,
      },
      (res) => {
        setConnecting(false);
        if (res?.error) {
          setError(res.error);
          onResult?.(res);
          return;
        }
        setRoomState(res.state);
        setMode('online');
        onResult?.({ ok: true });
      }
    );
  };

  const handleStartLocal = (p2) => {
    setError('');
    setPlayer2Name(p2 || 'Người chơi 2');
    setMode('local');
  };

  const handleStartSolo = () => {
    setError('');
    setMode('solo');
  };

  const handleLeave = () => {
    if (mode === 'online' && socketRef.current) {
      socketRef.current.emit('room:leave');
    }
    setRoomState(null);
    setMode('lobby');
    if (window.location.search) {
      window.history.replaceState({}, '', window.location.pathname);
    }
  };

  return (
    <div className="app-shell">
      {mode === 'lobby' ? (
        <Lobby
          playerName={playerName}
          onChangeName={setPlayerName}
          allDecks={allDecks}
          selectedDeckId={selectedDeckId}
          onSelectDeck={setSelectedDeckId}
          initialRoomCode={initialRoomCode}
          publicRooms={publicRooms}
          onRefreshRooms={handleRefreshRooms}
          error={error}
          onCreateRoom={handleCreateRoom}
          onJoinRoom={handleJoinRoom}
          onStartLocal={handleStartLocal}
          onStartSolo={handleStartSolo}
          onOpenDeckBuilder={() => setShowDeckBuilder(true)}
          connecting={connecting}
        />
      ) : mode === 'local' ? (
        <LocalGame
          deck={selectedDeck}
          player1Name={playerName}
          player2Name={player2Name}
          onLeave={handleLeave}
        />
      ) : (
        <GameRoom
          mode={mode}
          socket={socketRef.current}
          roomState={roomState}
          soloDeck={selectedDeck}
          playerName={playerName}
          onLeave={handleLeave}
        />
      )}

      {showDeckBuilder && (
        <DeckBuilder
          customDecks={customDecks}
          onSaveDecks={handleSaveDecks}
          onSelectDeck={setSelectedDeckId}
          onClose={() => setShowDeckBuilder(false)}
        />
      )}
    </div>
  );
}
