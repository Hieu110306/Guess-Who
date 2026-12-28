import React, { useState } from 'react';
import {
  AlertCircle,
  Bot,
  DoorOpen,
  Eye,
  Globe,
  ImagePlus,
  Lock,
  Plus,
  RefreshCw,
  Smartphone,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import Avatar from './Avatar';
import { CLASSIC_CHARACTERS } from '../data/characters';

const STATUS_META = {
  waiting: { label: 'Đang chờ', cls: 'status-open' },
  picking: { label: 'Đang chọn thẻ', cls: 'status-picking' },
  playing: { label: 'Đang đấu', cls: 'status-playing' },
  finished: { label: 'Kết thúc', cls: 'status-finished' },
};

export default function Lobby({
  playerName,
  onChangeName,
  allDecks,
  selectedDeckId,
  onSelectDeck,
  initialRoomCode,
  publicRooms = [],
  onRefreshRooms,
  error,
  onCreateRoom,
  onJoinRoom,
  onStartLocal,
  onStartSolo,
  onOpenDeckBuilder,
  connecting,
}) {
  const [joinCode, setJoinCode] = useState(initialRoomCode || '');
  const [p2Name, setP2Name] = useState('Người chơi 2');
  const [roomName, setRoomName] = useState('');
  const [roomPassword, setRoomPassword] = useState('');

  // Modal state when joining a password-protected room or entering a password
  const [pwModal, setPwModal] = useState(null); // { code, name, asSpectator, error }
  const [pwInput, setPwInput] = useState('');

  const previewChars = CLASSIC_CHARACTERS.slice(0, 8);

  const attemptJoin = (room, asSpectator) => {
    if (room.hasPassword) {
      setPwInput('');
      setPwModal({
        code: room.code,
        name: room.name || `Phòng ${room.code}`,
        asSpectator,
        error: '',
      });
      return;
    }
    onJoinRoom(room.code, { asSpectator }, (res) => {
      if (res?.needPassword) {
        setPwInput('');
        setPwModal({
          code: room.code,
          name: room.name || `Phòng ${room.code}`,
          asSpectator,
          error: res.error || 'Vui lòng nhập mật khẩu phòng.',
        });
      }
    });
  };

  const handleJoinByCode = (asSpectator) => {
    const clean = joinCode.trim().toUpperCase();
    if (!clean) return;
    const found = publicRooms.find((r) => r.code === clean);
    if (found) {
      attemptJoin(found, asSpectator);
      return;
    }
    onJoinRoom(clean, { asSpectator }, (res) => {
      if (res?.needPassword) {
        setPwInput('');
        setPwModal({
          code: clean,
          name: `Phòng ${clean}`,
          asSpectator,
          error: 'Phòng này có mật khẩu. Vui lòng nhập mật khẩu để vào!',
        });
      }
    });
  };

  const submitPasswordJoin = (e) => {
    e.preventDefault();
    if (!pwModal) return;
    onJoinRoom(
      pwModal.code,
      { password: pwInput, asSpectator: pwModal.asSpectator },
      (res) => {
        if (res?.ok) {
          setPwModal(null);
          setPwInput('');
        } else {
          setPwModal((prev) =>
            prev ? { ...prev, error: res?.error || 'Mật khẩu không đúng!' } : null
          );
        }
      }
    );
  };

  return (
    <div className="lobby-wrap">
      <div className="brand-hero">
        <div className="brand-badge">
          <Sparkles size={15} /> Chơi ngay trên trình duyệt — không cần tải app
        </div>
        <h1 className="brand-title">
          Đoán Xem <span>Ai?</span>
        </h1>
        <p className="brand-sub">
          Tự chọn nhân vật bí mật, hỏi câu hỏi Có / Không (hệ thống tự trả lời chống gian lận),
          lật thẻ loại trừ. Hỗ trợ 1v1 online, vào xem làm khán giả, chơi cùng 1 máy và Solo với Bot!
        </p>
      </div>

      <div className="lobby-panel">
        <div className="lobby-top-row">
          <div>
            <label className="field-label" htmlFor="player-name">
              Tên hiển thị của bạn
            </label>
            <input
              id="player-name"
              className="input"
              placeholder="Nhập tên của bạn..."
              maxLength={24}
              value={playerName}
              onChange={(e) => onChangeName(e.target.value)}
            />
          </div>

          <div>
            <label className="field-label" htmlFor="deck-select">
              Bộ thẻ nhân vật
            </label>
            <div className="deck-selector-row">
              <select
                id="deck-select"
                className="input"
                value={selectedDeckId}
                onChange={(e) => onSelectDeck(e.target.value)}
              >
                {allDecks.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.characters.length})
                  </option>
                ))}
              </select>
              <button
                className="btn btn-secondary btn-sm"
                onClick={onOpenDeckBuilder}
                title="Tạo bộ nhân vật bằng ảnh riêng"
              >
                <ImagePlus size={18} />
                Tạo bộ
              </button>
            </div>
          </div>
        </div>

        <div className="mode-grid">
          <div className="mode-card featured">
            <div className="mode-icon" style={{ background: '#fee2e2', color: '#e14147' }}>
              <Users size={24} />
            </div>
            <h3>Tạo phòng 1v1 Online</h3>
            <input
              className="input"
              placeholder="Tên phòng (tùy chọn)..."
              maxLength={36}
              value={roomName}
              onChange={(e) => setRoomName(e.target.value)}
            />
            <input
              className="input"
              type="text"
              placeholder="Mật khẩu phòng (bỏ trống = không MK)"
              maxLength={32}
              value={roomPassword}
              onChange={(e) => setRoomPassword(e.target.value)}
            />
            <button
              className="btn btn-primary"
              onClick={() => onCreateRoom({ roomName, password: roomPassword })}
              disabled={connecting}
            >
              <Plus size={18} />
              {connecting ? 'Đang tạo...' : roomPassword.trim() ? 'Tạo phòng có MK' : 'Tạo phòng công khai'}
            </button>
          </div>

          <div className="mode-card">
            <div className="mode-icon" style={{ background: '#ccfbf1', color: '#0f766e' }}>
              <DoorOpen size={24} />
            </div>
            <h3>Vào phòng bằng mã</h3>
            <input
              className="input code-input"
              placeholder="VD: K7P2M"
              maxLength={6}
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && joinCode.trim()) handleJoinByCode(false);
              }}
            />
            <div className="join-btn-pair">
              <button
                className="btn btn-teal"
                onClick={() => handleJoinByCode(false)}
                disabled={connecting || joinCode.trim().length < 3}
              >
                Chơi
              </button>
              <button
                className="btn btn-secondary"
                onClick={() => handleJoinByCode(true)}
                disabled={connecting || joinCode.trim().length < 3}
              >
                <Eye size={16} /> Xem
              </button>
            </div>
          </div>

          <div className="mode-card">
            <div className="mode-icon" style={{ background: '#e0e7ff', color: '#4338ca' }}>
              <Smartphone size={24} />
            </div>
            <h3>Chơi cùng 1 máy (2 người)</h3>
            <input
              className="input"
              placeholder="Tên người chơi 2..."
              maxLength={24}
              value={p2Name}
              onChange={(e) => setP2Name(e.target.value)}
            />
            <button
              className="btn btn-secondary"
              style={{ borderColor: '#c7d2fe', color: '#3730a3', background: '#eef2ff' }}
              onClick={() => onStartLocal(p2Name.trim() || 'Người chơi 2')}
            >
              <Smartphone size={18} /> Chơi chung máy
            </button>
          </div>

          <div className="mode-card">
            <div className="mode-icon" style={{ background: '#fef3c7', color: '#b45309' }}>
              <Bot size={24} />
            </div>
            <h3>Solo với Bot</h3>
            <p>Chơi thử 1 mình ngay lập tức. Bot biết hỏi câu hỏi thông minh và đoán nhân vật!</p>
            <button className="btn btn-amber" onClick={onStartSolo}>
              Chơi với Bot
            </button>
          </div>
        </div>

        {error && (
          <div className="error-banner">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}
      </div>

      {/* Live Public Room List */}
      <section className="room-list-panel">
        <div className="room-list-header">
          <div>
            <h2>Danh sách phòng đang mở ({publicRooms.length})</h2>
            <p>Chọn vào làm người chơi hoặc khán giả ngay từ danh sách trực tuyến</p>
          </div>
          <button
            className="btn btn-secondary btn-sm"
            onClick={onRefreshRooms}
            title="Làm mới danh sách"
          >
            <RefreshCw size={15} /> Làm mới
          </button>
        </div>

        {publicRooms.length === 0 ? (
          <div className="room-list-empty">
            Chưa có phòng online nào đang mở. Hãy tạo phòng đầu tiên ở trên nhé!
          </div>
        ) : (
          <div className="room-list-grid">
            {publicRooms.map((room) => {
              const st = STATUS_META[room.status] || STATUS_META.waiting;
              const isFull = room.playerCount >= 2;
              return (
                <div className="room-item" key={room.code}>
                  <div className="room-item-top">
                    <div className="room-item-title-wrap">
                      <span className="room-item-name">{room.name}</span>
                      <span className="room-item-code">#{room.code}</span>
                    </div>
                    <span className={`room-lock-badge ${room.hasPassword ? 'locked' : 'public'}`}>
                      {room.hasPassword ? (
                        <>
                          <Lock size={12} /> Có MK
                        </>
                      ) : (
                        <>
                          <Globe size={12} /> Công khai
                        </>
                      )}
                    </span>
                  </div>

                  <div className="room-item-meta">
                    <span className={`room-status-badge ${st.cls}`}>{st.label}</span>
                    <span>• {room.deckName} ({room.cardCount} thẻ)</span>
                  </div>

                  <div className="room-item-stats">
                    <span>
                      <Users size={14} /> {room.playerCount}/2 người chơi
                      {room.playerNames?.length > 0 && ` (${room.playerNames.join(', ')})`}
                    </span>
                    <span>
                      <Eye size={14} /> {room.spectatorCount} khán giả
                    </span>
                  </div>

                  <div className="room-item-actions">
                    <button
                      className="btn btn-teal btn-sm"
                      disabled={isFull || connecting}
                      onClick={() => attemptJoin(room, false)}
                    >
                      {isFull ? 'Đã đủ người' : 'Vào chơi'}
                    </button>
                    <button
                      className="btn btn-secondary btn-sm"
                      disabled={connecting}
                      onClick={() => attemptJoin(room, true)}
                    >
                      <Eye size={15} /> Xem (Khán giả)
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <div className="preview-strip">
        <span className="preview-strip-label">Một số nhân vật trong bộ cổ điển (18 nam + 18 nữ)</span>
        <div className="preview-avatars">
          {previewChars.map((ch) => (
            <div className="preview-avatar-chip" key={ch.id}>
              <div style={{ width: '100%', aspectRatio: '1' }}>
                <Avatar character={ch} />
              </div>
              <span>{ch.name}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Password Modal */}
      {pwModal && (
        <div className="modal-backdrop" onClick={() => setPwModal(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <span className="room-lock-badge locked">
                <Lock size={13} /> Phòng có mật khẩu
              </span>
              <button className="btn-ghost" onClick={() => setPwModal(null)}>
                <X size={18} />
              </button>
            </div>
            <h3 style={{ fontSize: '1.2rem', fontWeight: 800 }}>{pwModal.name}</h3>
            <p style={{ color: 'var(--muted)', fontSize: '0.88rem', marginTop: 4 }}>
              Nhập mật khẩu để vào làm{' '}
              <strong>{pwModal.asSpectator ? 'Khán giả' : 'Người chơi'}</strong>
            </p>

            <form onSubmit={submitPasswordJoin} style={{ marginTop: 14 }}>
              <input
                className="input"
                type="password"
                placeholder="Nhập mật khẩu phòng..."
                autoFocus
                value={pwInput}
                onChange={(e) => setPwInput(e.target.value)}
              />
              {pwModal.error && (
                <div className="error-banner" style={{ marginTop: 10, textAlign: 'left' }}>
                  <AlertCircle size={16} />
                  <span>{pwModal.error}</span>
                </div>
              )}
              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 16 }}>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setPwModal(null)}>
                  Hủy
                </button>
                <button type="submit" className="btn btn-primary btn-sm" disabled={connecting || !pwInput.trim()}>
                  {pwModal.asSpectator ? 'Vào xem' : 'Vào chơi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
