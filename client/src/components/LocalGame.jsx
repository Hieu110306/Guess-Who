import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  HelpCircle,
  LayoutGrid,
  MessageSquare,
  RotateCcw,
  Send,
  ShieldCheck,
  Smartphone,
  Target,
  Trophy,
  XCircle,
} from 'lucide-react';
import Avatar from './Avatar';
import BoardCard from './BoardCard';
import SecretPicker from './SecretPicker';
import HandoffScreen from './HandoffScreen';
import { TRAIT_QUESTION_GROUPS } from '../data/characters';

export default function LocalGame({ deck, player1Name, player2Name, onLeave }) {
  const characters = deck?.characters || [];
  const isBuiltIn = Boolean(deck?.isBuiltIn);
  const p1Label = (player1Name || '').trim() || 'Người chơi 1';
  const p2Label = (player2Name || '').trim() || 'Người chơi 2';

  const makeInitialState = () => ({
    // pick1 -> handoffPick2 -> pick2 -> handoffPlay -> playing -> finished
    phase: 'pick1',
    activeIdx: 0, // 0 = P1, 1 = P2
    hasAskedThisTurn: false,
    pendingQuestion: null, // { fromIdx, text } for custom decks
    winnerIdx: null,
    lastResult: null,
    players: [
      { name: p1Label, secretId: null, flippedIds: new Set(), askedTraits: {} },
      { name: p2Label, secretId: null, flippedIds: new Set(), askedTraits: {} },
    ],
    messages: [
      {
        id: `sys-${Date.now()}`,
        type: 'system',
        text: isBuiltIn
          ? 'Chế độ cùng 1 máy bắt đầu! Hệ thống tự trả lời CÓ/KHÔNG chính xác khi bạn bấm câu hỏi.'
          : 'Chế độ cùng 1 máy (bộ ảnh tự tạo). Hãy hỏi câu hỏi rồi chuyển máy cho đối thủ trả lời!',
      },
    ],
  });

  const [game, setGame] = useState(makeInitialState);
  const [guessMode, setGuessMode] = useState(false);
  const [confirmGuessChar, setConfirmGuessChar] = useState(null);
  const [questionInput, setQuestionInput] = useState('');
  const [mobileTab, setMobileTab] = useState('board'); // 'board' | 'ask' | 'chat'
  const chatEndRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [game.messages.length, game.phase]);

  const activePlayer = game.players[game.activeIdx];
  const oppIdx = game.activeIdx === 0 ? 1 : 0;
  const opponent = game.players[oppIdx];

  const mySecretChar = useMemo(
    () => characters.find((c) => c.id === activePlayer.secretId),
    [characters, activePlayer.secretId]
  );

  const p1SecretChar = useMemo(
    () => characters.find((c) => c.id === game.players[0].secretId),
    [characters, game.players]
  );
  const p2SecretChar = useMemo(
    () => characters.find((c) => c.id === game.players[1].secretId),
    [characters, game.players]
  );

  const lastAnswer = useMemo(() => {
    const msgs = game.messages || [];
    for (let i = msgs.length - 1; i >= 0; i--) {
      if (msgs[i].type === 'answer') {
        const prevQ = msgs[i - 1]?.type === 'question' ? msgs[i - 1].text : '';
        return { isYes: msgs[i].isYes, text: msgs[i].text, question: prevQ };
      }
    }
    return null;
  }, [game.messages]);

  const handlePickSecret = (idx, charId) => {
    setGame((prev) => {
      const nextPlayers = prev.players.map((p, i) =>
        i === idx ? { ...p, secretId: charId } : p
      );
      if (idx === 0) {
        return { ...prev, players: nextPlayers, phase: 'handoffPick2' };
      }
      return { ...prev, players: nextPlayers, activeIdx: 0, phase: 'handoffPlay' };
    });
  };

  const toggleFlip = (charId) => {
    if (game.phase !== 'playing') return;
    if (guessMode) {
      const target = characters.find((c) => c.id === charId);
      if (target) setConfirmGuessChar(target);
      return;
    }

    setGame((prev) => {
      const nextPlayers = prev.players.map((p, i) => {
        if (i !== prev.activeIdx) return p;
        const nextFlipped = new Set(p.flippedIds);
        if (nextFlipped.has(charId)) nextFlipped.delete(charId);
        else nextFlipped.add(charId);
        return { ...p, flippedIds: nextFlipped };
      });
      return { ...prev, players: nextPlayers };
    });
  };

  const handleAskTrait = (traitObj) => {
    if (game.phase !== 'playing' || game.hasAskedThisTurn) return;
    if (activePlayer.askedTraits[traitObj.id] !== undefined) return;

    const oppSecret = characters.find((c) => c.id === opponent.secretId);
    if (!oppSecret) return;
    const isYes = Boolean(traitObj.test(oppSecret));
    const now = Date.now();

    setGame((prev) => {
      const nextPlayers = prev.players.map((p, i) =>
        i === prev.activeIdx
          ? { ...p, askedTraits: { ...p.askedTraits, [traitObj.id]: isYes } }
          : p
      );
      return {
        ...prev,
        players: nextPlayers,
        hasAskedThisTurn: true,
        messages: [
          ...prev.messages,
          {
            id: `q-${now}`,
            type: 'question',
            senderName: prev.players[prev.activeIdx].name,
            text: traitObj.label,
          },
          {
            id: `a-${now + 1}`,
            type: 'answer',
            senderName: `Hệ thống (trả lời thay ${prev.players[oppIdx].name})`,
            text: isYes ? 'CÓ' : 'KHÔNG',
            isYes,
          },
        ],
      };
    });
  };

  const handleSendCustomQuestion = (text) => {
    const clean = text.trim();
    if (!clean || game.phase !== 'playing' || game.hasAskedThisTurn) return;
    setQuestionInput('');
    setGuessMode(false);
    setGame((prev) => ({
      ...prev,
      pendingQuestion: { fromIdx: prev.activeIdx, text: clean },
      activeIdx: prev.activeIdx === 0 ? 1 : 0,
      phase: 'handoffAnswer',
      messages: [
        ...prev.messages,
        {
          id: `q-${Date.now()}`,
          type: 'question',
          senderName: prev.players[prev.activeIdx].name,
          text: clean,
        },
      ],
    }));
  };

  const handleManualAnswer = (answer) => {
    const isYes = answer === 'yes';
    setGame((prev) => ({
      ...prev,
      pendingQuestion: null,
      hasAskedThisTurn: false,
      phase: 'playing',
      messages: [
        ...prev.messages,
        {
          id: `a-${Date.now()}`,
          type: 'answer',
          senderName: prev.players[prev.activeIdx].name,
          text: isYes ? 'CÓ' : 'KHÔNG',
          isYes,
        },
      ],
    }));
  };

  const handleEndTurn = () => {
    setGuessMode(false);
    setGame((prev) => ({
      ...prev,
      activeIdx: prev.activeIdx === 0 ? 1 : 0,
      hasAskedThisTurn: false,
      phase: 'handoffPlay',
    }));
  };

  const handleConfirmGuess = () => {
    if (!confirmGuessChar) return;
    const target = confirmGuessChar;
    setConfirmGuessChar(null);
    setGuessMode(false);

    const isCorrect = target.id === opponent.secretId;
    setGame((prev) => {
      const winnerIdx = isCorrect ? prev.activeIdx : oppIdx;
      return {
        ...prev,
        phase: 'finished',
        winnerIdx,
        lastResult: {
          guesserName: prev.players[prev.activeIdx].name,
          guessedName: target.name,
          correct: isCorrect,
        },
        messages: [
          ...prev.messages,
          {
            id: `sys-${Date.now()}`,
            type: 'system',
            text: isCorrect
              ? `${prev.players[prev.activeIdx].name} đã đoán đúng "${target.name}" và CHIẾN THẮNG!`
              : `${prev.players[prev.activeIdx].name} đoán sai ("${target.name}"). ${prev.players[winnerIdx].name} CHIẾN THẮNG!`,
          },
        ],
      };
    });
  };

  // ---------------- Picking Phases ----------------
  if (game.phase === 'pick1') {
    return (
      <SecretPicker
        title={`${p1Label} — Chọn nhân vật bí mật`}
        subtitle="Đối thủ sẽ phải hỏi câu hỏi để tìm ra nhân vật bạn chọn."
        privacyWarning={`Chú ý: Không cho ${p2Label} nhìn màn hình!`}
        characters={characters}
        onConfirm={(id) => handlePickSecret(0, id)}
        onBack={onLeave}
      />
    );
  }

  if (game.phase === 'handoffPick2') {
    return (
      <HandoffScreen
        nextPlayerName={p2Label}
        subtitle={`${p1Label} đã chọn xong nhân vật bí mật! Hãy chuyển máy cho ${p2Label} chọn nhân vật của mình.`}
        actionLabel={`${p2Label} sẵn sàng chọn nhân vật`}
        onReady={() => setGame((prev) => ({ ...prev, phase: 'pick2' }))}
      />
    );
  }

  if (game.phase === 'pick2') {
    return (
      <SecretPicker
        title={`${p2Label} — Chọn nhân vật bí mật`}
        subtitle="Đối thủ sẽ phải hỏi câu hỏi để tìm ra nhân vật bạn chọn."
        privacyWarning={`Chú ý: Không cho ${p1Label} nhìn màn hình!`}
        characters={characters}
        onConfirm={(id) => handlePickSecret(1, id)}
        onBack={onLeave}
      />
    );
  }

  if (game.phase === 'handoffPlay') {
    return (
      <HandoffScreen
        nextPlayerName={activePlayer.name}
        subtitle={`Đến lượt của ${activePlayer.name}! Đừng cho ${opponent.name} nhìn thấy bàn thẻ và nhân vật bí mật của bạn.`}
        actionLabel={`Bắt đầu lượt của ${activePlayer.name}`}
        onReady={() => setGame((prev) => ({ ...prev, phase: 'playing' }))}
      />
    );
  }

  if (game.phase === 'handoffAnswer') {
    return (
      <HandoffScreen
        nextPlayerName={activePlayer.name}
        subtitle={`${opponent.name} vừa gửi một câu hỏi. Chuyển máy cho ${activePlayer.name} xem và trả lời CÓ / KHÔNG.`}
        actionLabel={`${activePlayer.name} sẵn sàng trả lời`}
        onReady={() => setGame((prev) => ({ ...prev, phase: 'answerCustom' }))}
      />
    );
  }

  if (game.phase === 'answerCustom') {
    return (
      <div className="game-page">
        <div className="waiting-card" style={{ maxWidth: 500 }}>
          <div style={{ width: 98, margin: '0 auto 12px' }}>
            <div style={{ width: 98, height: 98 }}>
              {mySecretChar && <Avatar character={mySecretChar} />}
            </div>
            <div style={{ fontWeight: 800, marginTop: 4 }}>
              Bí mật của bạn: {mySecretChar?.name}
            </div>
          </div>
          <p style={{ color: 'var(--muted)', fontSize: '0.88rem', fontWeight: 700 }}>
            {opponent.name} hỏi bạn:
          </p>
          <h3 style={{ fontSize: '1.35rem', fontWeight: 800, margin: '8px 0 20px' }}>
            “{game.pendingQuestion?.text}”
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <button className="btn btn-teal" onClick={() => handleManualAnswer('yes')}>
              <Check size={18} /> CÓ
            </button>
            <button className="btn btn-primary" onClick={() => handleManualAnswer('no')}>
              <XCircle size={18} /> KHÔNG
            </button>
          </div>
        </div>
      </div>
    );
  }

  const remainingCount = characters.length - activePlayer.flippedIds.size;
  const oppRemainingCount = characters.length - opponent.flippedIds.size;

  const gridClass =
    characters.length <= 12
      ? 'board-grid cols-4'
      : characters.length <= 15
      ? 'board-grid cols-5'
      : 'board-grid';

  return (
    <div className="game-page">
      {/* Top Bar */}
      <header className="game-topbar">
        <div className="topbar-left">
          <button className="btn btn-secondary btn-sm" onClick={onLeave}>
            <ArrowLeft size={16} /> Sảnh
          </button>
          <span className="room-code-chip">
            <Smartphone size={15} /> CÙNG 1 MÁY
          </span>
        </div>

        <div className="topbar-right">
          {guessMode ? (
            <span className="status-pill pill-guess">
              <Target size={15} /> Nhấn vào thẻ để ĐOÁN!
            </span>
          ) : (
            <span className="status-pill pill-my-turn">
              ● Lượt của {activePlayer.name}
            </span>
          )}

          <button
            className={`btn btn-sm ${guessMode ? 'btn-secondary' : 'btn-primary'}`}
            onClick={() => setGuessMode((g) => !g)}
            disabled={game.phase !== 'playing'}
          >
            <Target size={16} />
            {guessMode ? 'Hủy đoán' : 'Đoán nhân vật'}
          </button>

          {game.hasAskedThisTurn && (
            <button className="btn btn-teal btn-sm" onClick={handleEndTurn}>
              Chuyển lượt <ArrowRight size={16} />
            </button>
          )}
        </div>
      </header>

      {/* Main Board + Sidebar */}
      <div className={`game-main mobile-tab-${mobileTab}`}>
        {lastAnswer && (
          <div className={`mobile-last-answer ${lastAnswer.isYes ? 'yes' : 'no'}`}>
            <span className="mla-q">{lastAnswer.question || 'Đáp án gần nhất'}</span>
            <span className="mla-badge">{lastAnswer.text}</span>
          </div>
        )}

        <section className="board-panel">
          <div className="board-header">
            <span className="board-hint">
              {guessMode
                ? 'Chọn 1 nhân vật để đoán cuối cùng (đoán sai sẽ thua ngay!).'
                : game.hasAskedThisTurn
                ? 'Đã có đáp án! Hãy lật úp thẻ loại trừ rồi nhấn "Chuyển lượt" khi xong.'
                : 'Chọn câu hỏi bên phải để hỏi đối thủ, hoặc lật thẻ loại trừ.'}
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--teal)' }}>
                Còn {remainingCount}/{characters.length} thẻ
              </span>
              {activePlayer.flippedIds.size > 0 && (
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={() =>
                    setGame((prev) => ({
                      ...prev,
                      players: prev.players.map((p, i) =>
                        i === prev.activeIdx ? { ...p, flippedIds: new Set() } : p
                      ),
                    }))
                  }
                >
                  <RotateCcw size={14} /> Mở lại hết
                </button>
              )}
            </div>
          </div>

          <div className={gridClass}>
            {characters.map((ch) => (
              <BoardCard
                key={ch.id}
                character={ch}
                flipped={activePlayer.flippedIds.has(ch.id)}
                guessMode={guessMode && !activePlayer.flippedIds.has(ch.id)}
                onClick={() => toggleFlip(ch.id)}
              />
            ))}
          </div>
        </section>

        <aside className="side-panel">
          {/* Secret Card */}
          <div className="side-card side-secret-card">
            <div className="secret-box">
              <div className="secret-thumb">
                {mySecretChar && <Avatar character={mySecretChar} />}
              </div>
              <div>
                <div className="secret-meta-label">Bí mật của {activePlayer.name}</div>
                <div className="secret-meta-name">{mySecretChar?.name || '...'}</div>
                <div style={{ fontSize: '0.78rem', color: 'var(--muted)', marginTop: 2 }}>
                  Giữ bí mật, đừng để {opponent.name} thấy!
                </div>
              </div>
            </div>
            <div className="opponent-stat">
              <span>{opponent.name} còn lại:</span>
              <strong>
                {oppRemainingCount}/{characters.length} thẻ
              </strong>
            </div>
          </div>

          {/* Question Buttons (built-in) */}
          {isBuiltIn && (
            <div className="side-card question-panel side-ask-card">
              <div className="question-panel-header">
                <span>Chọn câu hỏi nhanh</span>
                <span className="auto-badge">
                  <ShieldCheck size={13} /> Tự trả lời
                </span>
              </div>

              {TRAIT_QUESTION_GROUPS.map(({ group, items }) => (
                <div className="q-group" key={group}>
                  <div className="q-group-title">{group}</div>
                  <div className="q-chip-grid">
                    {items.map((q) => {
                      const result = activePlayer.askedTraits[q.id];
                      const alreadyAsked = result !== undefined;
                      const chipClass = alreadyAsked
                        ? `q-chip ${result ? 'asked-yes' : 'asked-no'}`
                        : 'q-chip';

                      return (
                        <button
                          key={q.id}
                          type="button"
                          className={chipClass}
                          disabled={game.hasAskedThisTurn || alreadyAsked}
                          onClick={() => handleAskTrait(q)}
                          title={q.label}
                        >
                          <span>{q.icon}</span>
                          <span>{q.shortLabel}</span>
                          {alreadyAsked && (
                            <span className="q-chip-result">
                              {result ? 'CÓ' : 'KHÔNG'}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}

              {game.hasAskedThisTurn && (
                <button
                  className="btn btn-teal"
                  style={{ width: '100%', marginTop: 4 }}
                  onClick={handleEndTurn}
                >
                  Xong lượt — Chuyển máy cho {opponent.name} <ArrowRight size={17} />
                </button>
              )}
            </div>
          )}

          {/* Custom Deck Question Input */}
          {!isBuiltIn && (
            <div className="side-card side-ask-card">
              <div style={{ fontWeight: 800, fontSize: '0.9rem', marginBottom: 8 }}>
                Gửi câu hỏi cho {opponent.name}
              </div>
              <form
                className="ask-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendCustomQuestion(questionInput);
                }}
              >
                <input
                  className="input"
                  placeholder="Nhập câu hỏi Có/Không..."
                  value={questionInput}
                  onChange={(e) => setQuestionInput(e.target.value)}
                />
                <button
                  className="btn btn-primary btn-sm"
                  type="submit"
                  disabled={!questionInput.trim()}
                >
                  <Send size={16} />
                </button>
              </form>
            </div>
          )}

          {/* History */}
          <div className="side-card chat-box side-chat-card">
            <div style={{ fontWeight: 800, fontSize: '0.9rem', marginBottom: 8 }}>
              Lịch sử hỏi – đáp
            </div>
            <div className="chat-messages">
              {game.messages.map((m) => {
                let cls = 'msg-bubble ';
                if (m.type === 'system') cls += 'msg-system';
                else if (m.type === 'question') cls += 'msg-question';
                else if (m.type === 'answer') cls += m.isYes ? 'msg-answer-yes' : 'msg-answer-no';
                else cls += 'msg-chat';

                return (
                  <div className={cls} key={m.id}>
                    {m.type !== 'system' && <div className="msg-sender">{m.senderName}</div>}
                    <div>{m.text}</div>
                  </div>
                );
              })}
              <div ref={chatEndRef} />
            </div>
          </div>
        </aside>
      </div>

      {/* Mobile Sticky Bottom Tab Bar */}
      <nav className="mobile-tabbar" aria-label="Điều hướng màn hình chơi">
        <button
          type="button"
          className={`mobile-tab ${mobileTab === 'board' ? 'active' : ''}`}
          onClick={() => setMobileTab('board')}
        >
          <LayoutGrid size={20} />
          <span>Bàn thẻ ({remainingCount})</span>
        </button>
        <button
          type="button"
          className={`mobile-tab ${mobileTab === 'ask' ? 'active' : ''} ${!game.hasAskedThisTurn && mobileTab !== 'ask' ? 'attention' : ''}`}
          onClick={() => setMobileTab('ask')}
        >
          <HelpCircle size={20} />
          <span>Hỏi đáp</span>
        </button>
        <button
          type="button"
          className={`mobile-tab ${mobileTab === 'chat' ? 'active' : ''}`}
          onClick={() => setMobileTab('chat')}
        >
          <MessageSquare size={20} />
          <span>Lịch sử ({game.messages.length})</span>
        </button>
      </nav>

      {/* Confirm Guess Modal */}
      {confirmGuessChar && (
        <div className="modal-backdrop" onClick={() => setConfirmGuessChar(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>Xác nhận đoán nhân vật?</h3>
            <p style={{ color: 'var(--muted)', fontSize: '0.9rem', marginTop: 6 }}>
              Nếu đoán đúng {activePlayer.name} sẽ thắng ngay. Nếu đoán sai sẽ thua ván này!
            </p>
            <div style={{ width: 132, margin: '18px auto' }}>
              <div style={{ width: 132, height: 132 }}>
                <Avatar character={confirmGuessChar} />
              </div>
              <div style={{ fontWeight: 800, fontSize: '1.1rem', marginTop: 8 }}>
                {confirmGuessChar.name}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
              <button className="btn btn-secondary" onClick={() => setConfirmGuessChar(null)}>
                Để xem lại
              </button>
              <button className="btn btn-primary" onClick={handleConfirmGuess}>
                <Target size={16} /> Chốt đoán!
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Finished Modal */}
      {game.phase === 'finished' && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <div
              style={{
                width: 64,
                height: 64,
                borderRadius: 20,
                background: '#fef3c7',
                color: '#b45309',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 12px',
              }}
            >
              <Trophy size={32} />
            </div>
            <h2 style={{ fontSize: '1.6rem', fontWeight: 800 }}>
              {game.players[game.winnerIdx]?.name} CHIẾN THẮNG!
            </h2>
            {game.lastResult && (
              <p style={{ color: 'var(--muted)', marginTop: 6, fontSize: '0.94rem' }}>
                {game.lastResult.guesserName} đã đoán <strong>{game.lastResult.guessedName}</strong>{' '}
                ({game.lastResult.correct ? 'CHÍNH XÁC' : 'SAI'}).
              </p>
            )}

            <div className="result-reveal-row">
              <div className="reveal-box">
                <p>Bí mật của {p1Label}</p>
                <div style={{ aspectRatio: '1' }}>
                  {p1SecretChar && <Avatar character={p1SecretChar} />}
                </div>
                <strong>{p1SecretChar?.name}</strong>
              </div>
              <div className="reveal-box">
                <p>Bí mật của {p2Label}</p>
                <div style={{ aspectRatio: '1' }}>
                  {p2SecretChar && <Avatar character={p2SecretChar} />}
                </div>
                <strong>{p2SecretChar?.name}</strong>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
              <button className="btn btn-secondary" onClick={onLeave}>
                Về sảnh chính
              </button>
              <button
                className="btn btn-primary"
                onClick={() => {
                  setGuessMode(false);
                  setGame(makeInitialState());
                }}
              >
                <RotateCcw size={16} /> Chơi lại
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
