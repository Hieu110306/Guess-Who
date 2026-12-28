import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bot,
  Check,
  Copy,
  Eye,
  HelpCircle,
  LayoutGrid,
  Link2,
  MessageSquare,
  RotateCcw,
  Send,
  ShieldCheck,
  Target,
  Trophy,
  Users,
  XCircle,
} from 'lucide-react';
import Avatar from './Avatar';
import BoardCard from './BoardCard';
import SecretPicker from './SecretPicker';
import { TRAIT_QUESTIONS, TRAIT_QUESTION_GROUPS } from '../data/characters';

function pickBestBotQuestion(candidates, usedIds) {
  const available = TRAIT_QUESTIONS.filter((q) => !usedIds.has(q.id));
  if (available.length === 0 || candidates.length <= 1) return null;

  let best = null;
  let bestDiff = Infinity;

  for (const q of available) {
    const yesCount = candidates.filter((c) => q.test(c)).length;
    const noCount = candidates.length - yesCount;
    if (yesCount === 0 || noCount === 0) continue;
    const diff = Math.abs(yesCount - noCount);
    if (diff < bestDiff) {
      bestDiff = diff;
      best = q;
    }
  }
  return best;
}

export default function GameRoom({
  mode, // 'online' | 'solo'
  socket,
  roomState,
  soloDeck,
  playerName,
  onLeave,
}) {
  const isSolo = mode === 'solo';

  // ---------------- Solo State ----------------
  const [soloState, setSoloState] = useState(null);
  const botCandidatesRef = useRef([]);
  const botUsedQRef = useRef(new Set());
  const botTimerRef = useRef(null);

  const initSoloMatch = () => {
    const chars = soloDeck.characters;
    const botSecret = chars[Math.floor(Math.random() * chars.length)].id;
    botCandidatesRef.current = [...chars];
    botUsedQRef.current = new Set();
    setFlippedIds(new Set());
    setGuessMode(false);
    setSoloState({
      code: 'BOT',
      deck: soloDeck,
      status: 'picking', // Let player choose their own secret character!
      isMyTurn: true,
      winner: null, // 'me' | 'bot'
      lastResult: null,
      pendingQuestion: null,
      me: {
        id: 'me',
        name: playerName || 'Bạn',
        secretId: null,
        remainingCount: chars.length,
        askedTraits: {},
      },
      opponent: {
        id: 'bot',
        name: 'Bot Thông Minh',
        secretId: botSecret,
        remainingCount: chars.length,
      },
      messages: [
        {
          id: `sys-${Date.now()}`,
          type: 'system',
          text: soloDeck.isBuiltIn
            ? 'Trận solo bắt đầu! Hệ thống tự động trả lời CÓ/KHÔNG chính xác để không ai trả lời gian.'
            : 'Bạn đang chơi bộ ảnh tự tạo với Bot. Hãy hỏi câu hỏi rồi lật thẻ đoán nhé!',
        },
      ],
    });
  };

  const handlePickSecret = (characterId) => {
    if (isSolo) {
      setSoloState((prev) =>
        prev
          ? {
              ...prev,
              status: 'playing',
              me: { ...prev.me, secretId: characterId },
            }
          : prev
      );
      return;
    }
    socket?.emit('game:pickSecret', { characterId });
  };

  useEffect(() => {
    if (isSolo) {
      initSoloMatch();
    }
    return () => {
      if (botTimerRef.current) clearTimeout(botTimerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSolo]);

  // Unified state view
  const state = isSolo ? soloState : roomState;
  const deck = state?.deck;
  const characters = deck?.characters || [];
  const isBuiltIn = Boolean(deck?.isBuiltIn);
  const askedTraits = state?.me?.askedTraits || {};

  const [flippedIds, setFlippedIds] = useState(new Set());
  const [guessMode, setGuessMode] = useState(false);
  const [questionInput, setQuestionInput] = useState('');
  const [copiedType, setCopiedType] = useState(null);
  const [confirmGuessChar, setConfirmGuessChar] = useState(null);
  const [mobileTab, setMobileTab] = useState('board'); // 'board' | 'ask' | 'chat'
  const [spectatePlayerId, setSpectatePlayerId] = useState(null);

  const chatEndRef = useRef(null);

  // Reset flipped cards when a new online match starts
  const matchKey = `${state?.status}-${state?.me?.secretId}`;
  useEffect(() => {
    if (!isSolo && state?.status === 'playing') {
      setFlippedIds(new Set());
      setGuessMode(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [matchKey]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [state?.messages?.length]);

  const mySecretChar = useMemo(
    () => characters.find((c) => c.id === state?.me?.secretId),
    [characters, state?.me?.secretId]
  );

  const opponentSecretChar = useMemo(
    () => characters.find((c) => c.id === state?.opponent?.secretId),
    [characters, state?.opponent?.secretId]
  );

  // Latest Q&A answer to show as a crisp quick-reminder strip on mobile
  const lastAnswer = useMemo(() => {
    const msgs = state?.messages || [];
    for (let i = msgs.length - 1; i >= 0; i--) {
      if (msgs[i].type === 'answer') {
        const prevQ = msgs[i - 1]?.type === 'question' ? msgs[i - 1].text : '';
        return { isYes: msgs[i].isYes, text: msgs[i].text, question: prevQ };
      }
    }
    return null;
  }, [state?.messages]);

  const remainingCount = characters.length - flippedIds.size;

  const toggleFlip = (charId) => {
    if (state?.status !== 'playing') return;
    if (guessMode) {
      const target = characters.find((c) => c.id === charId);
      if (target) setConfirmGuessChar(target);
      return;
    }

    setFlippedIds((prev) => {
      const next = new Set(prev);
      if (next.has(charId)) next.delete(charId);
      else next.add(charId);

      const nextCount = characters.length - next.size;
      if (!isSolo) {
        socket?.emit('game:updateRemaining', {
          count: nextCount,
          flippedIds: Array.from(next),
        });
      } else {
        setSoloState((s) =>
          s ? { ...s, me: { ...s.me, remainingCount: nextCount } } : s
        );
      }
      return next;
    });
  };

  // ---------------- Solo Bot Turn Logic (Auto-verified honest answers!) ----------------
  const triggerBotTurn = () => {
    if (botTimerRef.current) clearTimeout(botTimerRef.current);
    botTimerRef.current = setTimeout(() => {
      setSoloState((prev) => {
        if (!prev || prev.status !== 'playing') return prev;
        const candidates = botCandidatesRef.current;

        // If Bot narrowed down to 1 candidate, make a guess!
        if (candidates.length === 1 || (!prev.deck.isBuiltIn && prev.messages.length > 10 && Math.random() < 0.35)) {
          const guess = candidates[Math.floor(Math.random() * candidates.length)] || prev.deck.characters[0];
          const correct = guess.id === prev.me.secretId;
          return {
            ...prev,
            status: 'finished',
            isMyTurn: false,
            winner: correct ? 'bot' : 'me',
            lastResult: {
              guesserName: 'Bot Thông Minh',
              guessedName: guess.name,
              correct,
            },
            messages: [
              ...prev.messages,
              {
                id: `sys-${Date.now()}`,
                type: 'system',
                text: correct
                  ? `Bot đã đoán trúng nhân vật của bạn là "${guess.name}" và chiến thắng!`
                  : `Bot đoán "${guess.name}" nhưng SAI rồi! Bạn giành chiến thắng!`,
              },
            ],
          };
        }

        // Built-in deck: pick best question AND auto-answer honestly against player's secret character
        if (prev.deck.isBuiltIn) {
          const bestQ = pickBestBotQuestion(candidates, botUsedQRef.current);
          if (bestQ) {
            botUsedQRef.current.add(bestQ.id);
            const playerSecret = prev.deck.characters.find((c) => c.id === prev.me.secretId);
            const isYes = playerSecret ? Boolean(bestQ.test(playerSecret)) : false;
            botCandidatesRef.current = botCandidatesRef.current.filter(
              (c) => Boolean(bestQ.test(c)) === isYes
            );
            if (botCandidatesRef.current.length === 0) {
              botCandidatesRef.current = [...prev.deck.characters];
            }

            const now = Date.now();
            return {
              ...prev,
              isMyTurn: true,
              pendingQuestion: null,
              opponent: {
                ...prev.opponent,
                remainingCount: botCandidatesRef.current.length,
              },
              messages: [
                ...prev.messages,
                {
                  id: `bq-${now}`,
                  type: 'question',
                  senderId: 'bot',
                  senderName: 'Bot Thông Minh',
                  text: bestQ.label,
                },
                {
                  id: `ba-${now + 1}`,
                  type: 'answer',
                  senderId: 'system',
                  senderName: `Hệ thống (trả lời thay ${prev.me.name})`,
                  text: isYes ? 'CÓ' : 'KHÔNG',
                  isYes,
                },
              ],
            };
          }
        }

        // Fallback generic turn pass for custom deck
        return {
          ...prev,
          isMyTurn: true,
          messages: [
            ...prev.messages,
            {
              id: `sys-${Date.now()}`,
              type: 'system',
              text: 'Bot đã suy nghĩ xong và nhường lượt cho bạn!',
            },
          ],
        };
      });
    }, 850);
  };

  // ---------------- Ask Question Button (Auto-answer!) ----------------
  const handleAskTrait = (traitObj) => {
    if (!state || state.status !== 'playing' || !state.isMyTurn || state.pendingQuestion) return;
    if (askedTraits[traitObj.id] !== undefined) return;

    if (!isSolo) {
      socket?.emit('game:ask', { text: traitObj.label, traitId: traitObj.id });
      return;
    }

    const botSecret = characters.find((c) => c.id === state.opponent.secretId);
    if (!botSecret) return;
    const isYes = Boolean(traitObj.test(botSecret));
    const now = Date.now();

    setSoloState((prev) => ({
      ...prev,
      isMyTurn: false,
      me: {
        ...prev.me,
        askedTraits: {
          ...(prev.me.askedTraits || {}),
          [traitObj.id]: isYes,
        },
      },
      messages: [
        ...prev.messages,
        {
          id: `q-${now}`,
          type: 'question',
          senderId: 'me',
          senderName: prev.me.name,
          text: traitObj.label,
        },
        {
          id: `a-${now + 1}`,
          type: 'answer',
          senderId: 'system',
          senderName: 'Hệ thống (trả lời thay Bot)',
          text: isYes ? 'CÓ' : 'KHÔNG',
          isYes,
        },
      ],
    }));

    triggerBotTurn();
  };

  // ---------------- Chat / Custom Question Input ----------------
  const handleSendText = (text) => {
    const clean = text.trim();
    if (!clean || !state || state.status !== 'playing') return;
    setQuestionInput('');

    if (!isSolo) {
      // Built-in deck: text box is pure chat so opponents can't sneak unverified questions
      if (isBuiltIn) {
        socket?.emit('game:chat', { text: clean });
      } else if (state.isMyTurn && !state.pendingQuestion) {
        socket?.emit('game:ask', { text: clean });
      } else {
        socket?.emit('game:chat', { text: clean });
      }
      return;
    }

    // Solo mode custom deck fallback
    if (!isBuiltIn && state.isMyTurn && !state.pendingQuestion) {
      setSoloState((prev) => ({
        ...prev,
        isMyTurn: false,
        messages: [
          ...prev.messages,
          {
            id: `q-${Date.now()}`,
            type: 'question',
            senderId: 'me',
            senderName: prev.me.name,
            text: clean,
          },
          {
            id: `a-${Date.now() + 1}`,
            type: 'chat',
            senderId: 'bot',
            senderName: 'Bot Thông Minh',
            text: 'Bộ ảnh tự tạo không có dữ liệu đặc điểm — bạn tự quan sát ảnh rồi lật thẻ nhé!',
          },
        ],
      }));
      triggerBotTurn();
    }
  };

  // ---------------- Manual Answer (custom decks only) ----------------
  const handleAnswer = (answer) => {
    if (!state?.pendingQuestion || isSolo) return;
    socket?.emit('game:answer', { answer });
  };

  // ---------------- Final Guess ----------------
  const handleConfirmGuess = () => {
    if (!confirmGuessChar || !state) return;
    const target = confirmGuessChar;
    setConfirmGuessChar(null);
    setGuessMode(false);

    if (!isSolo) {
      socket?.emit('game:guess', { characterId: target.id });
      return;
    }

    const correct = target.id === state.opponent.secretId;
    setSoloState((prev) => ({
      ...prev,
      status: 'finished',
      isMyTurn: false,
      winner: correct ? 'me' : 'bot',
      lastResult: {
        guesserName: prev.me.name,
        guessedName: target.name,
        correct,
      },
      messages: [
        ...prev.messages,
        {
          id: `sys-${Date.now()}`,
          type: 'system',
          text: correct
            ? `Chúc mừng! Bạn đã đoán đúng "${target.name}"!`
            : `Tiếc quá! Bạn đoán "${target.name}" nhưng chưa đúng.`,
        },
      ],
    }));
  };

  const handleCopy = async (type) => {
    if (!state?.code) return;
    const text =
      type === 'link'
        ? `${window.location.origin}/?room=${state.code}`
        : state.code;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedType(type);
      setTimeout(() => setCopiedType(null), 1800);
    } catch {
      // Ignore clipboard failure silently
    }
  };

  const handleRematch = () => {
    if (isSolo) {
      initSoloMatch();
    } else {
      socket?.emit('game:rematch');
    }
  };

  if (!state) return null;

  const isSpectator = !isSolo && state?.role === 'spectator';
  const gridClass =
    characters.length <= 12
      ? 'board-grid cols-4'
      : characters.length <= 15
      ? 'board-grid cols-5'
      : 'board-grid';

  // ---------------- Waiting Room (Online Player only) ----------------
  if (!isSolo && !isSpectator && state.status === 'waiting') {
    return (
      <div className="game-page">
        <div className="waiting-card">
          <div
            className="mode-icon"
            style={{ background: '#fee2e2', color: '#e14147', margin: '0 auto 14px' }}
          >
            <Users size={26} />
          </div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 800 }}>Đang chờ đối thủ vào phòng...</h2>
          <p style={{ color: 'var(--muted)', marginTop: 6, fontSize: '0.94rem' }}>
            Gửi mã phòng hoặc link mời bên dưới cho bạn bè. Bộ thẻ đang dùng: <strong>{deck?.name}</strong> ({characters.length} thẻ).
          </p>

          <div className="big-code">{state.code}</div>

          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap', marginTop: 10 }}>
            <button className="btn btn-primary" onClick={() => handleCopy('code')}>
              {copiedType === 'code' ? <Check size={17} /> : <Copy size={17} />}
              {copiedType === 'code' ? 'Đã copy mã!' : 'Copy mã phòng'}
            </button>
            <button className="btn btn-teal" onClick={() => handleCopy('link')}>
              {copiedType === 'link' ? <Check size={17} /> : <Link2 size={17} />}
              {copiedType === 'link' ? 'Đã copy link!' : 'Copy link mời'}
            </button>
          </div>

          <div style={{ marginTop: 22 }}>
            <button className="btn btn-ghost" onClick={onLeave}>
              <ArrowLeft size={16} /> Quay lại sảnh
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ---------------- Spectator Live View (Online Khán giả) ----------------
  if (isSpectator) {
    const playersInfo = state.playersInfo || [];
    const winnerPlayer = playersInfo.find((p) => p.id === state.winnerSocketId);
    const activePlayer =
      playersInfo.find((p) => p.id === spectatePlayerId) || playersInfo[0] || null;
    const activeFlippedSet = new Set(activePlayer?.flippedIds || []);
    const activeFlippedCount = activeFlippedSet.size;
    const activeRemainingCount = Math.max(0, characters.length - activeFlippedCount);

    return (
      <div className="game-page">
        <header className="game-topbar">
          <div className="topbar-left">
            <button className="btn btn-secondary btn-sm" onClick={onLeave}>
              <ArrowLeft size={16} /> Sảnh
            </button>
            <span className="room-code-chip">
              <Eye size={15} /> KHÁN GIẢ · #{state.code}
            </span>
            {state.spectatorCount > 0 && (
              <span className="spectator-chip">
                <Eye size={14} /> {state.spectatorCount} đang xem
              </span>
            )}
          </div>
          <div className="topbar-right">
            <span className="status-pill pill-spectator">
              {state.status === 'waiting' && '● Đang chờ đủ 2 người chơi'}
              {state.status === 'picking' && '● Hai người chơi đang chọn nhân vật bí mật'}
              {state.status === 'playing' && `● Đang diễn ra: lượt của ${playersInfo.find((p) => p.isTurn)?.name || '...'}`}
              {state.status === 'finished' && `● Kết thúc: ${winnerPlayer?.name || 'Người chơi'} chiến thắng!`}
            </span>
          </div>
        </header>

        <div className="game-main">
          <section className="board-panel">
            {playersInfo.length > 0 && (
              <div className="spectator-switcher" role="tablist" aria-label="Chọn người chơi để xem">
                {playersInfo.map((p) => {
                  const isActive = activePlayer?.id === p.id;
                  const pFlipped = (p.flippedIds || []).length;
                  const pRemain = Math.max(0, characters.length - pFlipped);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      className={`spectator-tab ${isActive ? 'active' : ''} ${p.isTurn && state.status === 'playing' ? 'is-turn' : ''}`}
                      onClick={() => setSpectatePlayerId(p.id)}
                    >
                      <span className="spectator-tab-name">
                        {p.isTurn && state.status === 'playing' && <span className="turn-dot" />}
                        {p.name}
                      </span>
                      <span className="spectator-tab-meta">
                        Còn {pRemain} · Đã úp {pFlipped}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="board-header">
              <span className="board-hint">
                {activePlayer ? (
                  <>
                    Đang xem bàn thẻ của <strong>{activePlayer.name}</strong> ({state.name || `Phòng ${state.code}`}).
                    {state.status !== 'finished' && ' Nhân vật bí mật sẽ được tiết lộ khi ván đấu kết thúc!'}
                  </>
                ) : (
                  <>Đang chờ người chơi vào phòng...</>
                )}
              </span>
              {activePlayer && (
                <span style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--teal)', whiteSpace: 'nowrap' }}>
                  Còn {activeRemainingCount}/{characters.length} · Úp {activeFlippedCount}
                </span>
              )}
            </div>
            <div className={gridClass}>
              {characters.map((ch) => (
                <BoardCard
                  key={ch.id}
                  character={ch}
                  flipped={activeFlippedSet.has(ch.id)}
                  guessMode={false}
                  onClick={() => {}}
                />
              ))}
            </div>
          </section>

          <aside className="side-panel">
            <div className="side-card">
              <div style={{ fontWeight: 800, fontSize: '0.92rem', marginBottom: 10 }}>
                Người chơi ({playersInfo.length}/2) · Nhấn để đổi góc nhìn
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {playersInfo.map((p) => {
                  const isActive = activePlayer?.id === p.id;
                  const pFlipped = (p.flippedIds || []).length;
                  return (
                    <button
                      type="button"
                      key={p.id}
                      onClick={() => setSpectatePlayerId(p.id)}
                      className={`spectator-player-row clickable ${p.isTurn && state.status === 'playing' ? 'is-turn' : ''} ${isActive ? 'selected' : ''}`}
                    >
                      <div style={{ textAlign: 'left' }}>
                        <strong>
                          {isActive ? '👁 ' : ''}
                          {p.name}
                        </strong>
                        <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                          {state.status === 'picking'
                            ? p.hasPicked
                              ? '✓ Đã chọn nhân vật bí mật'
                              : 'Đang chọn...'
                            : `Còn ${p.remainingCount}/${characters.length} · Đã úp ${pFlipped} thẻ`}
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        {state.status === 'playing' && p.isTurn && (
                          <span className="status-pill pill-my-turn" style={{ fontSize: '0.72rem', padding: '3px 8px' }}>
                            Đang đi
                          </span>
                        )}
                        {state.status === 'finished' && p.secretId && (
                          <div style={{ width: 42, height: 42 }}>
                            <Avatar character={characters.find((c) => c.id === p.secretId) || characters[0]} />
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="side-card chat-box">
              <div style={{ fontWeight: 800, fontSize: '0.9rem', marginBottom: 8 }}>
                Diễn biến & Chat khán giả
              </div>
              <div className="chat-messages">
                {state.messages.map((m) => {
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

              <form
                className="ask-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  const clean = questionInput.trim();
                  if (!clean) return;
                  socket?.emit('game:chat', { text: clean });
                  setQuestionInput('');
                }}
              >
                <input
                  className="input"
                  placeholder="Nhắn tin cổ vũ..."
                  value={questionInput}
                  onChange={(e) => setQuestionInput(e.target.value)}
                />
                <button className="btn btn-primary btn-sm" type="submit" disabled={!questionInput.trim()}>
                  <Send size={16} />
                </button>
              </form>
            </div>
          </aside>
        </div>
      </div>
    );
  }

  // ---------------- Picking Secret Character Phase (Online & Solo) ----------------
  if (state.status === 'picking') {
    const iPicked = Boolean(state.me?.secretId);
    return (
      <SecretPicker
        title="Chọn nhân vật bí mật của bạn"
        subtitle={
          isSolo
            ? 'Bot sẽ cố gắng đặt câu hỏi để tìm ra nhân vật này.'
            : 'Đối thủ sẽ phải hỏi câu hỏi để tìm ra nhân vật bạn chọn.'
        }
        characters={characters}
        onConfirm={handlePickSecret}
        onBack={onLeave}
        waitingForOpponent={!isSolo && iPicked}
        chosenCharId={state.me?.secretId}
      />
    );
  }

  const iAmWinner = isSolo
    ? state.winner === 'me'
    : state.winnerSocketId === state.me?.id;

  const canAnswer =
    state.status === 'playing' &&
    state.pendingQuestion &&
    state.pendingQuestion.fromId !== state.me?.id;

  const canAsk =
    state.status === 'playing' &&
    state.isMyTurn &&
    !state.pendingQuestion;

  return (
    <div className="game-page">
      {/* Top Bar */}
      <header className="game-topbar">
        <div className="topbar-left">
          <button className="btn btn-secondary btn-sm" onClick={onLeave}>
            <ArrowLeft size={16} /> Sảnh
          </button>
          <span className="room-code-chip">
            {isSolo ? <Bot size={15} /> : <Users size={15} />}
            {isSolo ? 'SOLO BOT' : `PHÒNG ${state.code}`}
          </span>
          {!isSolo && (
            <button className="btn btn-ghost btn-sm" onClick={() => handleCopy('link')}>
              {copiedType === 'link' ? <Check size={15} /> : <Link2 size={15} />}
              {copiedType === 'link' ? 'Đã copy' : 'Link mời'}
            </button>
          )}
          {!isSolo && state.spectatorCount > 0 && (
            <span className="spectator-chip" title="Số khán giả đang xem">
              <Eye size={14} /> {state.spectatorCount}
            </span>
          )}
        </div>

        <div className="topbar-right">
          {guessMode ? (
            <span className="status-pill pill-guess">
              <Target size={15} /> Hãy nhấn vào thẻ bạn muốn ĐOÁN!
            </span>
          ) : canAnswer ? (
            <span className="status-pill pill-guess">
              <HelpCircle size={15} /> Trả lời câu hỏi đối thủ
            </span>
          ) : state.isMyTurn ? (
            <span className="status-pill pill-my-turn">● Lượt của bạn</span>
          ) : (
            <span className="status-pill pill-wait-turn">● Lượt của {state.opponent?.name}</span>
          )}

          <button
            className={`btn btn-sm ${guessMode ? 'btn-secondary' : 'btn-primary'}`}
            onClick={() => setGuessMode((g) => !g)}
            disabled={state.status !== 'playing' || !state.isMyTurn || Boolean(state.pendingQuestion)}
          >
            <Target size={16} />
            {guessMode ? 'Hủy đoán' : 'Đoán nhân vật'}
          </button>
        </div>
      </header>

      {/* Main Grid + Sidebar */}
      <div className={`game-main mobile-tab-${mobileTab}`}>
        {/* Mobile compact answer reminder banner */}
        {lastAnswer && (
          <div className={`mobile-last-answer ${lastAnswer.isYes ? 'yes' : 'no'}`}>
            <span className="mla-q">{lastAnswer.question || 'Đáp án gần nhất'}</span>
            <span className="mla-badge">{lastAnswer.text}</span>
          </div>
        )}

        {/* Board */}
        <section className="board-panel">
          <div className="board-header">
            <span className="board-hint">
              {guessMode
                ? 'Chọn 1 nhân vật đang mở để đưa ra dự đoán cuối cùng (đoán sai sẽ thua ngay!).'
                : 'Nhấn vào từng thẻ để lật úp loại trừ nhân vật không phù hợp.'}
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--teal)' }}>
                Còn {remainingCount}/{characters.length} thẻ
              </span>
              {flippedIds.size > 0 && (
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    setFlippedIds(new Set());
                    if (!isSolo) {
                      socket?.emit('game:updateRemaining', {
                        count: characters.length,
                        flippedIds: [],
                      });
                    }
                  }}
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
                flipped={flippedIds.has(ch.id)}
                guessMode={guessMode && !flippedIds.has(ch.id)}
                onClick={() => toggleFlip(ch.id)}
              />
            ))}
          </div>
        </section>

        {/* Sidebar */}
        <aside className="side-panel">
          {/* Secret Character Card */}
          <div className="side-card side-secret-card">
            <div className="secret-box">
              <div className="secret-thumb">
                {mySecretChar && <Avatar character={mySecretChar} />}
              </div>
              <div>
                <div className="secret-meta-label">Nhân vật bí mật của bạn</div>
                <div className="secret-meta-name">{mySecretChar?.name || '...'}</div>
                <div style={{ fontSize: '0.78rem', color: 'var(--muted)', marginTop: 2 }}>
                  Đối thủ phải tìm ra nhân vật này!
                </div>
              </div>
            </div>
            <div className="opponent-stat">
              <span>{state.opponent?.name} còn lại:</span>
              <strong>
                {state.opponent?.remainingCount ?? characters.length}/{characters.length} thẻ
              </strong>
            </div>
          </div>

          {/* Manual Pending Question (for custom decks only) */}
          {canAnswer && (
            <div className="pending-q-box">
              <h4>{state.pendingQuestion.fromName} hỏi bạn:</h4>
              <div className="pending-q-text">“{state.pendingQuestion.text}”</div>
              <div className="pending-actions">
                <button className="btn btn-teal btn-sm" onClick={() => handleAnswer('yes')}>
                  <Check size={16} /> CÓ
                </button>
                <button className="btn btn-primary btn-sm" onClick={() => handleAnswer('no')}>
                  <XCircle size={16} /> KHÔNG
                </button>
              </div>
            </div>
          )}

          {/* Visual Button Question Picker (for built-in deck — Auto-answered!) */}
          {isBuiltIn && (
            <div className="side-card question-panel side-ask-card">
              <div className="question-panel-header">
                <span>Chọn câu hỏi nhanh</span>
                <span className="auto-badge" title="Hệ thống tự kiểm tra và trả lời chính xác, chống gian lận">
                  <ShieldCheck size={13} /> Tự trả lời
                </span>
              </div>

              {TRAIT_QUESTION_GROUPS.map(({ group, items }) => (
                <div className="q-group" key={group}>
                  <div className="q-group-title">{group}</div>
                  <div className="q-chip-grid">
                    {items.map((q) => {
                      const result = askedTraits[q.id];
                      const alreadyAsked = result !== undefined;
                      const chipClass = alreadyAsked
                        ? `q-chip ${result ? 'asked-yes' : 'asked-no'}`
                        : 'q-chip';

                      return (
                        <button
                          key={q.id}
                          type="button"
                          className={chipClass}
                          disabled={!canAsk || alreadyAsked}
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
            </div>
          )}

          {/* History & Chat Box */}
          <div className="side-card chat-box side-chat-card">
            <div style={{ fontWeight: 800, fontSize: '0.9rem', marginBottom: 8 }}>
              {isBuiltIn ? 'Lịch sử hỏi & Trò chuyện' : 'Hỏi – Đáp & Trò chuyện'}
            </div>

            <div className="chat-messages">
              {state.messages.map((m) => {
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

            {(!isSolo || !isBuiltIn) && (
              <form
                className="ask-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendText(questionInput);
                }}
              >
                <input
                  className="input"
                  placeholder={
                    isBuiltIn
                      ? 'Nhắn tin trò chuyện...'
                      : canAsk
                      ? 'Nhập câu hỏi Có/Không...'
                      : 'Nhắn tin cho đối thủ...'
                  }
                  value={questionInput}
                  onChange={(e) => setQuestionInput(e.target.value)}
                  disabled={isSolo && !canAsk}
                />
                <button
                  className="btn btn-primary btn-sm"
                  type="submit"
                  disabled={!questionInput.trim() || (isSolo && !canAsk)}
                  title="Gửi"
                >
                  <Send size={16} />
                </button>
              </form>
            )}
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
          className={`mobile-tab ${mobileTab === 'ask' ? 'active' : ''} ${(canAsk || canAnswer) && mobileTab !== 'ask' ? 'attention' : ''}`}
          onClick={() => setMobileTab('ask')}
        >
          <HelpCircle size={20} />
          <span>{canAnswer ? 'Trả lời!' : 'Hỏi đáp'}</span>
        </button>
        <button
          type="button"
          className={`mobile-tab ${mobileTab === 'chat' ? 'active' : ''}`}
          onClick={() => setMobileTab('chat')}
        >
          <MessageSquare size={20} />
          <span>Lịch sử ({state.messages.length})</span>
        </button>
      </nav>

      {/* Confirm Guess Modal */}
      {confirmGuessChar && (
        <div className="modal-backdrop" onClick={() => setConfirmGuessChar(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>Xác nhận đoán nhân vật?</h3>
            <p style={{ color: 'var(--muted)', fontSize: '0.9rem', marginTop: 6 }}>
              Nếu đoán đúng bạn sẽ thắng ngay. Nếu đoán sai bạn sẽ thua ván này!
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
      {state.status === 'finished' && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <div
              style={{
                width: 64,
                height: 64,
                borderRadius: 20,
                background: iAmWinner ? '#fef3c7' : '#fee2e2',
                color: iAmWinner ? '#b45309' : '#dc2626',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 12px',
              }}
            >
              <Trophy size={32} />
            </div>
            <h2 style={{ fontSize: '1.6rem', fontWeight: 800 }}>
              {iAmWinner ? 'Bạn đã CHIẾN THẮNG!' : 'Bạn đã THUA ván này!'}
            </h2>
            {state.lastResult && (
              <p style={{ color: 'var(--muted)', marginTop: 6, fontSize: '0.94rem' }}>
                {state.lastResult.guesserName} đã đoán <strong>{state.lastResult.guessedName}</strong>{' '}
                ({state.lastResult.correct ? 'CHÍNH XÁC' : 'SAI'}).
              </p>
            )}

            <div className="result-reveal-row">
              <div className="reveal-box">
                <p>Bí mật của bạn</p>
                <div style={{ aspectRatio: '1' }}>
                  {mySecretChar && <Avatar character={mySecretChar} />}
                </div>
                <strong>{mySecretChar?.name}</strong>
              </div>
              <div className="reveal-box">
                <p>Bí mật của {state.opponent?.name}</p>
                <div style={{ aspectRatio: '1' }}>
                  {opponentSecretChar && <Avatar character={opponentSecretChar} />}
                </div>
                <strong>{opponentSecretChar?.name}</strong>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
              <button className="btn btn-secondary" onClick={onLeave}>
                Về sảnh chính
              </button>
              <button
                className="btn btn-primary"
                onClick={handleRematch}
                disabled={!isSolo && state.me?.readyForRematch}
              >
                <RotateCcw size={16} />
                {!isSolo && state.me?.readyForRematch ? 'Đang chờ đối thủ...' : 'Chơi lại'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
