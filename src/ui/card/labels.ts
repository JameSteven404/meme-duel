import type { CardView, MonsterType } from './types';

export const ATTRIBUTES: Record<string, { label: string; color: string }> = {
  light: { label: 'Sáng', color: 'var(--md-color-warning)' },
  dark: { label: 'Tối', color: 'var(--md-color-info)' },
  fire: { label: 'Lửa', color: 'var(--md-color-danger)' },
  water: { label: 'Nước', color: 'var(--md-color-info)' },
  earth: { label: 'Đất', color: 'var(--md-color-subtle)' },
  wind: { label: 'Gió', color: 'var(--md-color-success)' },
  divine: { label: 'Thần', color: 'var(--md-color-warning)' },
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
  'ai-hoi': { label: 'Ai Hỏi', color: 'var(--md-color-warning)' },
  'lat-keo': { label: 'Lật Kèo', color: 'var(--md-color-opponent)' },
  'ca-khia': { label: 'Cà Khịa', color: 'var(--md-color-danger)' },
  toang: { label: 'Toang', color: 'var(--md-color-info)' },
  'hoi-ae': { label: 'Hội AE', color: 'var(--md-color-subtle)' },
  'mat-cuoi': { label: ':)', color: 'var(--md-color-success)' },
  'phong-an': { label: 'Phong Ấn', color: 'var(--md-color-warning)' },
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
