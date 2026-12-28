import React, { useState } from 'react';
import { Bot, DoorOpen, Plus, Smartphone, Sparkles, Users, ImagePlus, AlertCircle } from 'lucide-react';
import Avatar from './Avatar';
import { CLASSIC_CHARACTERS } from '../data/characters';

export default function Lobby({
  playerName,
  onChangeName,
  allDecks,
  selectedDeckId,
  onSelectDeck,
  initialRoomCode,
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

  const previewChars = CLASSIC_CHARACTERS.slice(0, 8);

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
          và lật thẻ loại trừ. Hỗ trợ 1v1 online, chơi cùng 1 máy và Solo với Bot!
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
            <p>Nhận mã phòng & link mời gửi cho bạn bè qua Zalo, Messenger hoặc Discord.</p>
            <button
              className="btn btn-primary"
              onClick={onCreateRoom}
              disabled={connecting}
            >
              <Plus size={18} />
              {connecting ? 'Đang tạo...' : 'Tạo phòng mới'}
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
                if (e.key === 'Enter' && joinCode.trim()) onJoinRoom(joinCode);
              }}
            />
            <button
              className="btn btn-teal"
              onClick={() => onJoinRoom(joinCode)}
              disabled={connecting || joinCode.trim().length < 3}
            >
              Vào phòng
            </button>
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
    </div>
  );
}
