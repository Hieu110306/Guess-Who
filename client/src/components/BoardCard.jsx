import React from 'react';
import Avatar from './Avatar';

export default function BoardCard({
  character,
  flipped,
  guessMode,
  onClick,
}) {
  return (
    <div
      className={`card-slot ${flipped ? 'flipped' : ''} ${guessMode ? 'guess-mode' : ''}`}
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick?.();
        }
      }}
      title={guessMode ? `Đoán nhân vật: ${character.name}` : `Lật thẻ ${character.name}`}
    >
      <div className="card-inner">
        <div className="card-face card-front">
          <div className="card-avatar-box">
            <Avatar character={character} />
          </div>
          <div className="card-name">{character.name}</div>
        </div>
        <div className="card-face card-back">
          <span className="card-back-badge">{character.name}</span>
        </div>
      </div>
    </div>
  );
}
