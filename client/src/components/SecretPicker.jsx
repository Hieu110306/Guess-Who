import React, { useState } from 'react';
import { ArrowLeft, Check, EyeOff, Shuffle, Sparkles } from 'lucide-react';
import Avatar from './Avatar';

export default function SecretPicker({
  title,
  subtitle,
  privacyWarning,
  characters,
  onConfirm,
  onBack,
  waitingForOpponent = false,
  chosenCharId = null,
}) {
  const [selectedId, setSelectedId] = useState(chosenCharId);

  const activeId = waitingForOpponent ? chosenCharId : selectedId;
  const activeChar = characters.find((c) => c.id === activeId);

  const handleRandom = () => {
    if (waitingForOpponent || characters.length === 0) return;
    const pick = characters[Math.floor(Math.random() * characters.length)];
    setSelectedId(pick.id);
  };

  const gridClass =
    characters.length <= 12
      ? 'board-grid cols-4'
      : characters.length <= 15
      ? 'board-grid cols-5'
      : 'board-grid';

  return (
    <div className="game-page">
      <div className="picker-panel">
        <div className="picker-header">
          <div>
            <div className="brand-badge" style={{ marginBottom: 8 }}>
              <Sparkles size={14} /> Bước chuẩn bị
            </div>
            <h2 style={{ fontSize: '1.55rem', fontWeight: 800 }}>{title}</h2>
            <p style={{ color: 'var(--muted)', fontSize: '0.92rem', marginTop: 4 }}>
              {subtitle}
            </p>
          </div>
          {onBack && (
            <button className="btn btn-secondary btn-sm" onClick={onBack}>
              <ArrowLeft size={16} /> Sảnh
            </button>
          )}
        </div>

        {privacyWarning && (
          <div className="privacy-banner">
            <EyeOff size={18} />
            <span>{privacyWarning}</span>
          </div>
        )}

        {waitingForOpponent ? (
          <div className="waiting-pick-box">
            {activeChar && (
              <div style={{ width: 118, margin: '0 auto 14px' }}>
                <div style={{ width: 118, height: 118 }}>
                  <Avatar character={activeChar} />
                </div>
                <div style={{ fontWeight: 800, fontSize: '1.05rem', marginTop: 6 }}>
                  {activeChar.name}
                </div>
              </div>
            )}
            <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>
              Bạn đã chọn xong nhân vật bí mật!
            </h3>
            <p style={{ color: 'var(--muted)', marginTop: 6 }}>
              Đang chờ đối thủ chọn nhân vật của họ... Trận đấu sẽ tự bắt đầu ngay khi cả hai sẵn sàng.
            </p>
          </div>
        ) : (
          <>
            <div className={gridClass} style={{ marginTop: 14 }}>
              {characters.map((ch) => {
                const isSelected = ch.id === selectedId;
                return (
                  <button
                    type="button"
                    key={ch.id}
                    className={`picker-card ${isSelected ? 'selected' : ''}`}
                    onClick={() => setSelectedId(ch.id)}
                  >
                    {isSelected && (
                      <span className="picker-check">
                        <Check size={14} strokeWidth={3} />
                      </span>
                    )}
                    <div className="card-avatar-box">
                      <Avatar character={ch} />
                    </div>
                    <div className="card-name">{ch.name}</div>
                  </button>
                );
              })}
            </div>

            <div className="picker-footer">
              <div className="picker-selected-preview">
                {activeChar ? (
                  <>
                    <div className="picker-mini-avatar">
                      <Avatar character={activeChar} />
                    </div>
                    <div>
                      <div style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--muted)' }}>
                        Đang chọn
                      </div>
                      <div style={{ fontWeight: 800, fontSize: '1rem' }}>{activeChar.name}</div>
                    </div>
                  </>
                ) : (
                  <span style={{ color: 'var(--muted)', fontSize: '0.9rem', fontWeight: 600 }}>
                    Nhấn vào 1 nhân vật ở trên để chọn làm bí mật
                  </span>
                )}
              </div>

              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button type="button" className="btn btn-secondary" onClick={handleRandom}>
                  <Shuffle size={17} /> Ngẫu nhiên
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={!selectedId}
                  onClick={() => onConfirm(selectedId)}
                >
                  <Check size={18} /> Chốt nhân vật
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
