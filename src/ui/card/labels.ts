import type { CardView, MonsterType } from './types';

export const ATTRIBUTES: Record<string, { label: string; color: string }> = {
  light: { label: 'Sáng', color: '#e8b923' },
  dark: { label: 'Tối', color: '#5b2d91' },
  fire: { label: 'Lửa', color: '#e2452b' },
  water: { label: 'Nước', color: '#2f86d6' },
  earth: { label: 'Đất', color: '#8a6a3a' },
  wind: { label: 'Gió', color: '#2fa36b' },
  divine: { label: 'Thần', color: '#b8892a' },
};
// slug tiếng Việt trong dữ liệu engine (docs/balance/effects-v1.json)
Object.assign(ATTRIBUTES, {
  'anh-sang': ATTRIBUTES.light,
  'bong-toi': ATTRIBUTES.dark,
  lua: ATTRIBUTES.fire,
  nuoc: ATTRIBUTES.water,
  dat: ATTRIBUTES.earth,
  gio: ATTRIBUTES.wind,
  than: ATTRIBUTES.divine,
});

export const MONSTER_TYPES: Record<MonsterType, string> = {
  normal: 'Thường',
  effect: 'Hiệu ứng',
  fusion: 'Dung hợp',
  ritual: 'Nghi lễ',
  synchro: 'Đồng bộ',
  xyz: 'Xyz',
  link: 'Link',
};

export const SPELL_SUB: Record<string, string> = {
  normal: 'Thường',
  continuous: 'Duy trì ∞',
  equip: 'Trang bị ✚',
  field: 'Sân ⛰',
  quickplay: 'Nhanh ⚡',
  ritual: 'Nghi lễ ✦',
  fusion: 'Dung hợp ⊕',
};

export const TRAP_SUB: Record<string, string> = {
  normal: 'Thường',
  continuous: 'Duy trì ∞',
  counter: 'Phản ↯',
};

/** Hệ (tag) → nhãn + màu chip. */
export const TAGS: Record<string, { label: string; color: string }> = {
  'ai-hoi': { label: 'Ai Hỏi', color: '#e8b923' },
  'lat-keo': { label: 'Lật Kèo', color: '#7a3fc0' },
  'ca-khia': { label: 'Cà Khịa', color: '#e2452b' },
  toang: { label: 'Toang', color: '#2f86d6' },
  'hoi-ae': { label: 'Hội AE', color: '#8a6a3a' },
  'mat-cuoi': { label: ':)', color: '#2fa36b' },
  'phong-an': { label: 'Phong Ấn', color: '#b8892a' },
};

/** Nhận id "token", nhóm id "token-…" của engine và id riêng có cờ token. */
export function frameOf(c: CardView): MonsterType | 'token' | 'spell' | 'trap' {
  if (c.kind !== 'monster') return c.kind;
  return c.token || c.id === 'token' || c.id.startsWith('token-') ? 'token' : c.monsterType ?? 'effect';
}

/** "Phép Nhanh ⚡", "Quái Xyz"… dùng cho bộ lọc, nhật ký. */
export function kindLabel(c: CardView): string {
  if (c.kind === 'spell') return `Phép ${SPELL_SUB[c.subtype ?? 'normal'] ?? ''}`.trim();
  if (c.kind === 'trap') return `Bẫy ${TRAP_SUB[c.subtype ?? 'normal'] ?? ''}`.trim();
  if (frameOf(c) === 'token') return 'Token';
  return `Quái ${MONSTER_TYPES[c.monsterType ?? 'effect']}${c.pendulum ? ' Pendulum' : ''}`;
}

export function isExtraDeck(c: CardView): boolean {
  return c.kind === 'monster' && ['fusion', 'synchro', 'xyz', 'link'].includes(c.monsterType ?? '');
}
