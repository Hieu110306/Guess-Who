export const DEFAULT_DECK_ID = 'classic-36';

export const HAIR_COLORS = {
  black: '#1F2028',
  brown: '#6B4226',
  blonde: '#D99B1E',
  red: '#C2410C',
  gray: '#94A3B8',
};

export const SKIN_TONES = {
  light: '#FCE0C5',
  warm: '#F1C19A',
  tan: '#D7986A',
  dark: '#9B6038',
};

// 36 balanced characters (18 unmistakably male + 18 unmistakably female)
export const CLASSIC_CHARACTERS = [
  // ---------- 18 NAM ----------
  { id: 'm1', name: 'Hùng', bg: '#DBEAFE', shirt: '#1D4ED8', gender: 'male', skin: 'light', hairColor: 'black', hairStyle: 'short', glasses: true, hat: false, beard: false, mustache: false, earrings: false, smile: true },
  { id: 'm2', name: 'Dũng', bg: '#FEF3C7', shirt: '#B45309', gender: 'male', skin: 'tan', hairColor: 'black', hairStyle: 'bald', glasses: true, hat: false, beard: true, mustache: true, earrings: false, smile: false },
  { id: 'm3', name: 'Tuấn', bg: '#E0F2FE', shirt: '#0284C7', gender: 'male', skin: 'warm', hairColor: 'brown', hairStyle: 'spiky', glasses: false, hat: true, hatColor: '#1E3A8A', beard: true, mustache: false, earrings: false, smile: true },
  { id: 'm4', name: 'Nam', bg: '#ECFCCB', shirt: '#4D7C0F', gender: 'male', skin: 'tan', hairColor: 'red', hairStyle: 'spiky', glasses: false, hat: false, beard: true, mustache: false, earrings: false, smile: false },
  { id: 'm5', name: 'Khải', bg: '#FFEDD5', shirt: '#C2410C', gender: 'male', skin: 'light', hairColor: 'blonde', hairStyle: 'short', glasses: false, hat: true, hatColor: '#0F766E', beard: false, mustache: false, earrings: false, smile: false },
  { id: 'm6', name: 'Long', bg: '#F1F5F9', shirt: '#334155', gender: 'male', skin: 'warm', hairColor: 'gray', hairStyle: 'short', glasses: true, hat: false, beard: true, mustache: true, earrings: false, smile: true },
  { id: 'm7', name: 'Phúc', bg: '#CCFBF1', shirt: '#0D9488', gender: 'male', skin: 'dark', hairColor: 'black', hairStyle: 'curly', glasses: false, hat: false, beard: false, mustache: true, earrings: false, smile: true },
  { id: 'm8', name: 'Đức', bg: '#FEE2E2', shirt: '#B91C1C', gender: 'male', skin: 'light', hairColor: 'brown', hairStyle: 'bald', glasses: false, hat: true, hatColor: '#92400E', beard: false, mustache: true, earrings: false, smile: true },
  { id: 'm9', name: 'Quân', bg: '#E0E7FF', shirt: '#4338CA', gender: 'male', skin: 'warm', hairColor: 'blonde', hairStyle: 'curly', glasses: false, hat: false, beard: true, mustache: true, earrings: false, smile: true },
  { id: 'm10', name: 'Hoàng', bg: '#FEF9C3', shirt: '#A16207', gender: 'male', skin: 'dark', hairColor: 'gray', hairStyle: 'curly', glasses: true, hat: false, beard: false, mustache: false, earrings: false, smile: true },
  { id: 'm11', name: 'Tùng', bg: '#DCFCE7', shirt: '#15803D', gender: 'male', skin: 'tan', hairColor: 'black', hairStyle: 'spiky', glasses: true, hat: true, hatColor: '#991B1B', beard: false, mustache: false, earrings: false, smile: false },
  { id: 'm12', name: 'Hải', bg: '#DBEAFE', shirt: '#2563EB', gender: 'male', skin: 'light', hairColor: 'brown', hairStyle: 'short', glasses: false, hat: false, beard: false, mustache: false, earrings: true, smile: true },
  { id: 'm13', name: 'Sơn', bg: '#F3E8FF', shirt: '#6D28D9', gender: 'male', skin: 'warm', hairColor: 'black', hairStyle: 'bald', glasses: true, hat: false, beard: false, mustache: false, earrings: false, smile: true },
  { id: 'm14', name: 'Đạt', bg: '#FFEDD5', shirt: '#EA580C', gender: 'male', skin: 'dark', hairColor: 'red', hairStyle: 'short', glasses: false, hat: true, hatColor: '#1E293B', beard: true, mustache: false, earrings: false, smile: false },
  { id: 'm15', name: 'Kiên', bg: '#E0F2FE', shirt: '#0369A1', gender: 'male', skin: 'tan', hairColor: 'gray', hairStyle: 'spiky', glasses: false, hat: false, beard: false, mustache: true, earrings: false, smile: false },
  { id: 'm16', name: 'Phong', bg: '#DCFCE7', shirt: '#047857', gender: 'male', skin: 'light', hairColor: 'red', hairStyle: 'curly', glasses: true, hat: false, beard: false, mustache: true, earrings: false, smile: true },
  { id: 'm17', name: 'Trọng', bg: '#F1F5F9', shirt: '#475569', gender: 'male', skin: 'warm', hairColor: 'brown', hairStyle: 'bald', glasses: false, hat: false, beard: true, mustache: true, earrings: false, smile: false },
  { id: 'm18', name: 'Thịnh', bg: '#CCFBF1', shirt: '#0F766E', gender: 'male', skin: 'light', hairColor: 'blonde', hairStyle: 'spiky', glasses: true, hat: false, beard: false, mustache: false, earrings: true, smile: true },

  // ---------- 18 NỮ ----------
  { id: 'f1', name: 'Lan', bg: '#FCE7F3', shirt: '#DB2777', gender: 'female', skin: 'light', hairColor: 'blonde', hairStyle: 'long', glasses: false, hat: false, beard: false, mustache: false, earrings: true, smile: true },
  { id: 'f2', name: 'Hương', bg: '#F3E8FF', shirt: '#9333EA', gender: 'female', skin: 'tan', hairColor: 'brown', hairStyle: 'long', glasses: true, hat: false, beard: false, mustache: false, earrings: true, smile: true },
  { id: 'f3', name: 'Thảo', bg: '#DCFCE7', shirt: '#16A34A', gender: 'female', skin: 'warm', hairColor: 'red', hairStyle: 'bob', glasses: true, hat: false, beard: false, mustache: false, earrings: false, smile: true },
  { id: 'f4', name: 'Linh', bg: '#E0E7FF', shirt: '#4F46E5', gender: 'female', skin: 'light', hairColor: 'black', hairStyle: 'ponytail', glasses: false, hat: true, hatColor: '#BE123C', beard: false, mustache: false, earrings: true, smile: false },
  { id: 'f5', name: 'Ngọc', bg: '#FFE4E6', shirt: '#E11D48', gender: 'female', skin: 'light', hairColor: 'brown', hairStyle: 'curly', glasses: false, hat: false, beard: false, mustache: false, earrings: false, smile: true },
  { id: 'f6', name: 'Trang', bg: '#FEF9C3', shirt: '#CA8A04', gender: 'female', skin: 'dark', hairColor: 'black', hairStyle: 'bob', glasses: false, hat: true, hatColor: '#7E22CE', beard: false, mustache: false, earrings: true, smile: true },
  { id: 'f7', name: 'Mai', bg: '#FAE8FF', shirt: '#C026D3', gender: 'female', skin: 'warm', hairColor: 'blonde', hairStyle: 'ponytail', glasses: true, hat: false, beard: false, mustache: false, earrings: false, smile: false },
  { id: 'f8', name: 'Hà', bg: '#DBEAFE', shirt: '#2563EB', gender: 'female', skin: 'light', hairColor: 'red', hairStyle: 'long', glasses: false, hat: false, beard: false, mustache: false, earrings: true, smile: false },
  { id: 'f9', name: 'Yến', bg: '#DCFCE7', shirt: '#059669', gender: 'female', skin: 'tan', hairColor: 'black', hairStyle: 'long', glasses: true, hat: true, hatColor: '#0369A1', beard: false, mustache: false, earrings: false, smile: true },
  { id: 'f10', name: 'Quỳnh', bg: '#FCE7F3', shirt: '#EC4899', gender: 'female', skin: 'light', hairColor: 'gray', hairStyle: 'bob', glasses: true, hat: false, beard: false, mustache: false, earrings: true, smile: false },
  { id: 'f11', name: 'Uyên', bg: '#E0E7FF', shirt: '#6366F1', gender: 'female', skin: 'warm', hairColor: 'brown', hairStyle: 'ponytail', glasses: false, hat: false, beard: false, mustache: false, earrings: true, smile: true },
  { id: 'f12', name: 'Vy', bg: '#FFEDD5', shirt: '#EA580C', gender: 'female', skin: 'dark', hairColor: 'red', hairStyle: 'curly', glasses: false, hat: true, hatColor: '#047857', beard: false, mustache: false, earrings: false, smile: true },
  { id: 'f13', name: 'Châu', bg: '#F3E8FF', shirt: '#7E22CE', gender: 'female', skin: 'light', hairColor: 'black', hairStyle: 'bun', glasses: false, hat: false, beard: false, mustache: false, earrings: false, smile: false },
  { id: 'f14', name: 'Nhi', bg: '#FEE2E2', shirt: '#DC2626', gender: 'female', skin: 'warm', hairColor: 'blonde', hairStyle: 'bun', glasses: true, hat: false, beard: false, mustache: false, earrings: true, smile: true },
  { id: 'f15', name: 'Trâm', bg: '#CCFBF1', shirt: '#0D9488', gender: 'female', skin: 'tan', hairColor: 'brown', hairStyle: 'bob', glasses: false, hat: false, beard: false, mustache: false, earrings: true, smile: true },
  { id: 'f16', name: 'Diễm', bg: '#FAE8FF', shirt: '#A21CAF', gender: 'female', skin: 'light', hairColor: 'gray', hairStyle: 'long', glasses: false, hat: true, hatColor: '#BE185D', beard: false, mustache: false, earrings: true, smile: true },
  { id: 'f17', name: 'Hạnh', bg: '#FEF3C7', shirt: '#D97706', gender: 'female', skin: 'dark', hairColor: 'black', hairStyle: 'curly', glasses: true, hat: false, beard: false, mustache: false, earrings: true, smile: false },
  { id: 'f18', name: 'Thúy', bg: '#FFE4E6', shirt: '#F43F5E', gender: 'female', skin: 'warm', hairColor: 'red', hairStyle: 'ponytail', glasses: false, hat: false, beard: false, mustache: false, earrings: false, smile: true },
];

// Built-in quick questions that match character traits 100% accurately
export const TRAIT_QUESTIONS = [
  { id: 'gender_male', group: 'Giới tính', shortLabel: 'Nam', icon: '👨', label: 'Nhân vật có phải là NAM không?', test: (c) => c.gender === 'male' },
  { id: 'gender_female', group: 'Giới tính', shortLabel: 'Nữ', icon: '👩', label: 'Nhân vật có phải là NỮ không?', test: (c) => c.gender === 'female' },

  { id: 'glasses', group: 'Phụ kiện', shortLabel: 'Đeo kính', icon: '👓', label: 'Nhân vật có đeo KÍNH không?', test: (c) => Boolean(c.glasses) },
  { id: 'hat', group: 'Phụ kiện', shortLabel: 'Đội mũ', icon: '🎩', label: 'Nhân vật có đội MŨ không?', test: (c) => Boolean(c.hat) },
  { id: 'earrings', group: 'Phụ kiện', shortLabel: 'Khuyên tai', icon: '✨', label: 'Nhân vật có đeo KHUYÊN TAI không?', test: (c) => Boolean(c.earrings) },

  { id: 'beard', group: 'Khuôn mặt', shortLabel: 'Râu quai nón', icon: '🧔', label: 'Nhân vật có RÂU QUAI NÓN không?', test: (c) => Boolean(c.beard) },
  { id: 'mustache', group: 'Khuôn mặt', shortLabel: 'Ria mép', icon: '〰️', label: 'Nhân vật có RIA MÉP không?', test: (c) => Boolean(c.mustache) },
  { id: 'smile', group: 'Khuôn mặt', shortLabel: 'Cười tươi', icon: '😄', label: 'Nhân vật có đang CƯỜI TƯƠI không?', test: (c) => Boolean(c.smile) },

  { id: 'hair_black', group: 'Màu tóc', shortLabel: 'Đen', icon: '⚫', label: 'Nhân vật có tóc ĐEN không?', test: (c) => c.hairColor === 'black' },
  { id: 'hair_brown', group: 'Màu tóc', shortLabel: 'Nâu', icon: '🟤', label: 'Nhân vật có tóc NÂU không?', test: (c) => c.hairColor === 'brown' },
  { id: 'hair_blonde', group: 'Màu tóc', shortLabel: 'Vàng', icon: '🟡', label: 'Nhân vật có tóc VÀNG không?', test: (c) => c.hairColor === 'blonde' },
  { id: 'hair_red', group: 'Màu tóc', shortLabel: 'Đỏ cam', icon: '🟠', label: 'Nhân vật có tóc ĐỎ CAM không?', test: (c) => c.hairColor === 'red' },
  { id: 'hair_gray', group: 'Màu tóc', shortLabel: 'Xám / Bạc', icon: '⚪', label: 'Nhân vật có tóc XÁM/BẠC không?', test: (c) => c.hairColor === 'gray' },

  { id: 'hair_long', group: 'Kiểu tóc', shortLabel: 'Tóc dài', icon: '💇‍♀️', label: 'Nhân vật có tóc DÀI không?', test: (c) => c.hairStyle === 'long' },
  { id: 'hair_curly', group: 'Kiểu tóc', shortLabel: 'Tóc xoăn', icon: '🌀', label: 'Nhân vật có tóc XOĂN không?', test: (c) => c.hairStyle === 'curly' },
  { id: 'hair_bald', group: 'Kiểu tóc', shortLabel: 'Bị hói', icon: '🧑‍🦲', label: 'Nhân vật có bị HÓI không?', test: (c) => c.hairStyle === 'bald' },
  { id: 'hair_ponytail', group: 'Kiểu tóc', shortLabel: 'Buộc đuôi gà', icon: '🎀', label: 'Nhân vật có tóc BUỘC ĐUÔI GÀ không?', test: (c) => c.hairStyle === 'ponytail' },
  { id: 'hair_spiky', group: 'Kiểu tóc', shortLabel: 'Tóc dựng', icon: '⚡', label: 'Nhân vật có tóc DỰNG/CHỈA không?', test: (c) => c.hairStyle === 'spiky' },
];

export const TRAIT_QUESTION_GROUPS = ['Giới tính', 'Phụ kiện', 'Khuôn mặt', 'Màu tóc', 'Kiểu tóc'].map(
  (group) => ({
    group,
    items: TRAIT_QUESTIONS.filter((q) => q.group === group),
  })
);

export const DEFAULT_DECK = {
  id: DEFAULT_DECK_ID,
  name: 'Bộ cổ điển (36 nhân vật)',
  isBuiltIn: true,
  characters: CLASSIC_CHARACTERS,
};

const STORAGE_KEY = 'guess_who_custom_decks_v1';

export function loadCustomDecks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCustomDecks(decks) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(decks));
}
