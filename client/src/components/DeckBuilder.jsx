import React, { useRef, useState } from 'react';
import { ImagePlus, Trash2, X, Check } from 'lucide-react';

function resizeImageToDataUrl(file, size = 220) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        const side = Math.min(img.width, img.height);
        const sx = (img.width - side) / 2;
        const sy = (img.height - side) / 2;
        ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function DeckBuilder({ customDecks, onSaveDecks, onSelectDeck, onClose }) {
  const [deckName, setDeckName] = useState('');
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const inputRef = useRef(null);

  const handleFiles = async (e) => {
    const files = Array.from(e.target.files || []).filter((f) => f.type.startsWith('image/'));
    if (files.length === 0) return;

    const remaining = 24 - items.length;
    if (remaining <= 0) {
      setError('Tối đa 24 nhân vật cho mỗi bộ thẻ.');
      return;
    }

    setBusy(true);
    setError('');
    try {
      const selected = files.slice(0, remaining);
      const converted = await Promise.all(
        selected.map(async (file, idx) => {
          const dataUrl = await resizeImageToDataUrl(file);
          const cleanName = file.name.replace(/\.[^.]+$/, '').slice(0, 18) || `Nhân vật ${items.length + idx + 1}`;
          return {
            id: `u-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            name: cleanName,
            image: dataUrl,
            bg: '#F1F5F9',
          };
        })
      );
      setItems((prev) => [...prev, ...converted]);
    } catch {
      setError('Không đọc được một số ảnh. Vui lòng thử lại.');
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  };

  const handleSave = () => {
    const name = deckName.trim();
    if (!name) {
      setError('Hãy nhập tên cho bộ nhân vật.');
      return;
    }
    if (items.length < 4) {
      setError('Bộ nhân vật cần ít nhất 4 ảnh để chơi.');
      return;
    }

    const newDeck = {
      id: `deck-${Date.now()}`,
      name,
      isBuiltIn: false,
      characters: items.map((it, idx) => ({
        ...it,
        name: it.name.trim() || `NV ${idx + 1}`,
      })),
    };

    try {
      const updated = [newDeck, ...customDecks];
      onSaveDecks(updated);
      onSelectDeck(newDeck.id);
      onClose();
    } catch {
      setError('Dung lượng lưu trữ trình duyệt đã đầy. Hãy xóa bớt bộ cũ hoặc giảm số lượng ảnh.');
    }
  };

  const handleDeleteDeck = (id) => {
    const updated = customDecks.filter((d) => d.id !== id);
    onSaveDecks(updated);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card wide" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <div>
            <h2 style={{ fontSize: '1.35rem', fontWeight: 800 }}>Bộ nhân vật tự tạo</h2>
            <p style={{ fontSize: '0.88rem', color: 'var(--muted)' }}>
              Tải ảnh bạn bè, meme hoặc anime để tạo bộ thẻ riêng (4–24 ảnh).
            </p>
          </div>
          <button className="btn-ghost" onClick={onClose} aria-label="Đóng">
            <X size={20} />
          </button>
        </div>

        {customDecks.length > 0 && (
          <div style={{ marginBottom: 18 }}>
            <div className="field-label">Các bộ đã lưu</div>
            <div className="saved-decks-list">
              {customDecks.map((d) => (
                <div className="saved-deck-row" key={d.id}>
                  <span>
                    {d.name} <span style={{ color: 'var(--muted)', fontWeight: 600 }}>({d.characters.length} thẻ)</span>
                  </span>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      className="btn btn-teal btn-sm"
                      onClick={() => {
                        onSelectDeck(d.id);
                        onClose();
                      }}
                    >
                      <Check size={15} /> Chọn
                    </button>
                    <button className="btn btn-secondary btn-sm" onClick={() => handleDeleteDeck(d.id)}>
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div>
          <label className="field-label">Tên bộ nhân vật mới</label>
          <input
            className="input"
            placeholder="VD: Hội bạn thân 12A, Meme công ty..."
            value={deckName}
            onChange={(e) => setDeckName(e.target.value)}
            maxLength={40}
          />
        </div>

        <div
          className="upload-zone"
          onClick={() => inputRef.current?.click()}
        >
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            multiple
            hidden
            onChange={handleFiles}
          />
          <ImagePlus size={30} color="var(--teal)" style={{ marginBottom: 6 }} />
          <div style={{ fontWeight: 800 }}>
            {busy ? 'Đang nén ảnh...' : 'Nhấn để tải ảnh lên (chọn nhiều ảnh cùng lúc)'}
          </div>
          <div style={{ fontSize: '0.82rem', color: 'var(--muted)', marginTop: 4 }}>
            Ảnh sẽ được tự cắt vuông và nén nhẹ để đồng bộ nhanh khi chơi online ({items.length}/24)
          </div>
        </div>

        {items.length > 0 && (
          <div className="builder-grid">
            {items.map((item) => (
              <div className="builder-item" key={item.id}>
                <button
                  className="builder-item-remove"
                  onClick={() => setItems((prev) => prev.filter((x) => x.id !== item.id))}
                  title="Xóa ảnh"
                >
                  <X size={13} />
                </button>
                <div className="builder-item-img">
                  <img src={item.image} alt={item.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </div>
                <input
                  value={item.name}
                  maxLength={18}
                  onChange={(e) =>
                    setItems((prev) =>
                      prev.map((x) => (x.id === item.id ? { ...x, name: e.target.value } : x))
                    )
                  }
                />
              </div>
            ))}
          </div>
        )}

        {error && <div className="error-banner">{error}</div>}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 18 }}>
          <button className="btn btn-secondary" onClick={onClose}>
            Đóng
          </button>
          <button className="btn btn-primary" onClick={handleSave} disabled={busy}>
            Lưu & Dùng bộ này
          </button>
        </div>
      </div>
    </div>
  );
}
