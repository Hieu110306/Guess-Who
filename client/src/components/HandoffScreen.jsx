import React from 'react';
import { Eye, EyeOff, ArrowRight } from 'lucide-react';

export default function HandoffScreen({
  nextPlayerName,
  subtitle,
  actionLabel,
  onReady,
}) {
  return (
    <div className="game-page">
      <div className="waiting-card" style={{ maxWidth: 480 }}>
        <div
          className="mode-icon"
          style={{ background: '#e0e7ff', color: '#4338ca', margin: '0 auto 14px', width: 58, height: 58, borderRadius: 18 }}
        >
          <EyeOff size={28} />
        </div>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 800 }}>
          Chuyển máy cho {nextPlayerName}
        </h2>
        <p style={{ color: 'var(--muted)', marginTop: 8, fontSize: '0.95rem', lineHeight: 1.5 }}>
          {subtitle || 'Đừng nhìn trộm nhé! Khi đã cầm máy, hãy nhấn nút bên dưới để tiếp tục.'}
        </p>

        <button
          className="btn btn-primary"
          style={{ marginTop: 22, width: '100%', padding: '14px 20px', fontSize: '1rem' }}
          onClick={onReady}
        >
          <Eye size={19} />
          {actionLabel || `Tôi là ${nextPlayerName}, sẵn sàng!`}
          <ArrowRight size={18} />
        </button>
      </div>
    </div>
  );
}
