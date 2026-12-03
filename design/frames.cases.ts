/// <reference types="vite/client" />
import type { CardView, MonsterType, RenderOpts } from '../src/ui/card';
import { parseCatalog, type CatCard } from './data/catalog-md';
import { loadCardImages, withImage } from './data/card-images';

const sources = import.meta.glob<string>(
  ['../docs/card-list-v1.md', '../docs/cards/expansion-*.md'],
  { query: '?raw', import: 'default', eager: true },
);
export const catalog = parseCatalog(
  Object.entries(sources)
    .map(([file, md]) => ({ file: file.slice(3), md }))
    .sort((a, b) => a.file.localeCompare(b.file, 'en', { numeric: true })),
);

export const GROUPS = {
  monster: 'Quái và Token',
  pendulum: 'Pendulum',
  spelltrap: 'Phép và Bẫy',
  state: 'Trạng thái',
  text: 'Chữ và ảnh',
} as const;

export type Group = keyof typeof GROUPS;
export interface FrameCase {
  key: string;
  label: string;
  group: Group;
  card: CardView;
  options?: RenderOpts;
  sample?: boolean;
}

const MONSTERS: [MonsterType, string][] = [
  ['normal', 'Thường'], ['effect', 'Hiệu ứng'], ['ritual', 'Nghi lễ'], ['fusion', 'Dung hợp'],
  ['synchro', 'Synchro'], ['xyz', 'Xyz'], ['link', 'Link'],
];
const SPELLS = [
  ['normal', 'Thường'], ['continuous', 'Duy trì'], ['equip', 'Trang bị'],
  ['field', 'Sân'], ['quickplay', 'Nhanh'], ['ritual', 'Nghi lễ'], ['fusion', 'Dung hợp'],
] as const;
const TRAPS = [['normal', 'Thường'], ['continuous', 'Duy trì'], ['counter', 'Phản']] as const;

export function longest(cards: CatCard[], field: 'name' | 'text' | 'pendulumText'): CatCard {
  return cards.reduce((a, b) => (b[field]?.length ?? 0) > (a[field]?.length ?? 0) ? b : a);
}

export async function frameCases(includeImages = true): Promise<FrameCase[]> {
  const images = includeImages ? await loadCardImages() : null;
  const all = images ? catalog.cards.map((c) => withImage(c, images)) : catalog.cards;
  const pick = (test: (c: CatCard) => boolean) => all.find((c) => c.image && test(c)) ?? all.find(test);
  const get = (test: (c: CatCard) => boolean) => {
    const card = pick(test);
    if (!card) throw new Error('Thiếu lá mẫu cho bảng khung');
    return card;
  };
  const face = get((c) => c.monsterType === 'effect' && !c.pendulum && !c.tuner);
  const xyz = get((c) => c.monsterType === 'xyz' && !c.pendulum);
  const pend = get((c) => c.pendulum === true && !!c.pendulumText);
  const tuner = get((c) => c.tuner === true && !c.pendulum);
  const tests: FrameCase[] = MONSTERS.map(([key, label]) => ({
    key, label, group: 'monster',
    card: key === 'effect' ? face : key === 'xyz' ? xyz : get((c) =>
      c.monsterType === key && !c.pendulum && (key !== 'link' || (c.linkRating ?? 0) >= 3)),
  }));

  tests.push(
    { key: 'tuner', label: 'Tuner', group: 'monster', card: tuner },
    { key: 'token', label: 'Token', group: 'monster', card: {
      id: 'token', name: 'Thằng bạn', kind: 'monster', monsterType: 'normal', token: true,
      race: 'Hội Anh Em', attribute: 'wind', level: 3, atk: 0, def: 0, tags: ['hoi-ae'],
    } },
  );

  for (const [kind, label] of MONSTERS.filter(([type]) => type !== 'link')) {
    const real = pick((c) => !!c.pendulum && c.monsterType === kind && !c.tuner);
    const high = kind === 'xyz' || kind === 'synchro';
    tests.push({
      key: 'pend-' + kind, label: 'Pendulum · ' + label, group: 'pendulum',
      card: real ?? { ...pend, monsterType: kind, rank: high ? 12 : undefined, level: high ? 12 : 4 },
      sample: !real,
    });
  }
  for (const kind of ['normal', 'effect'] as const) {
    const real = pick((c) => !!c.pendulum && c.monsterType === kind && !!c.tuner);
    tests.push({
      key: 'pend-tuner-' + kind, label: 'Pendulum Tuner · ' + (kind === 'normal' ? 'Thường' : 'Hiệu ứng'),
      group: 'pendulum', card: real ?? { ...pend, monsterType: kind, tuner: true, pendulumScale: kind === 'normal' ? 0 : 13 },
      sample: !real,
    });
  }
  for (const [kind, subtypes, prefix] of [['spell', SPELLS, 'Phép'], ['trap', TRAPS, 'Bẫy']] as const) {
    for (const [subtype, label] of subtypes) {
      tests.push({ key: kind + '-' + subtype, label: prefix + ' ' + label, group: 'spelltrap',
        card: get((c) => c.kind === kind && c.subtype === subtype) });
    }
  }

  const states: [string, string, CardView, RenderOpts][] = [
    ['up', 'Ngửa · Thế công', face, { position: 'atk' }],
    ['def', 'Ngửa · Thế thủ', face, { position: 'def' }],
    ['down', 'Úp · Thẳng', face, { faceDown: true }],
    ['down-def', 'Úp · Thế thủ', face, { faceDown: true, position: 'def' }],
    ['negated', 'Vô hiệu · ATK giảm', face, { negated: true, atk: 1200 }],
    ['counter', 'Counter × 3', face, { counters: 3 }],
    ['overlay', 'Nguyên liệu Xyz × 2 · Counter × 3', xyz, { materials: 2, counters: 3, atk: 2800 }],
    ['selected', 'Đang chọn', face, { selected: true }],
    ['target', 'Mục tiêu hợp lệ', face, { targetable: true }],
  ];
  for (const [key, label, card, options] of states) tests.push({ key, label, card, options, group: 'state' });

  tests.push(
    { key: 'longest-name', label: 'Tên dài nhất', group: 'text', card: longest(all, 'name') },
    { key: 'longest-text', label: 'Hiệu ứng dài nhất', group: 'text', card: longest(all, 'text') },
    { key: 'longest-pend', label: 'Hiệu ứng Pendulum dài nhất', group: 'text', card: longest(all, 'pendulumText') },
    { key: 'no-art', label: 'Chưa có ảnh', group: 'text', card: pick((c) => !c.image) ?? { ...face, image: undefined } },
    { key: 'accents', label: 'Dấu trên và dưới dòng chữ', group: 'text', sample: true, card: {
      ...face, name: 'Ắ Ẫ Ể Ễ Ố Ỗ Ớ Ỡ Ữ Ặ Ệ Ộ Ự Đ',
      text: 'Ếch Ồ Ạ Ứ, Ễnh ương và Ốc ở đợ. Tưởng chữ chỉ có dấu ở trên? Ở giữa, ở dưới: Ặ Ệ Ộ Ự Ỵ.\n'
        + 'A\u0306\u0301 A\u0302\u0303 E\u0302\u0309 E\u0302\u0323 O\u031B\u0303 U\u031B\u0323 Y\u0323.',
    } },
  );
  return tests;
}
