/// <reference types="vite/client" />
// Bộ bài mẫu cho bản chơi thử: chỉ gồm lá đã qua validator và chạy được trong engine.
import raw from '../../docs/balance/effects-v1.json';
import { HIDDEN_SYSTEMS } from '../cards/hidden';
import type { CardDef } from '../cards/schema';
import { validateCard } from '../cards/validate';
import type { DeckList } from '../engine/types';
import { isExtraDeckMonster } from '../engine/zones';
import { EXPANSION_DECKS_13A } from './expansion-decks-13a';
import { EXPANSION_DECKS_13B } from './expansion-decks-13b';

const expansions = import.meta.glob<unknown[]>('../../docs/balance/effects-expansion/*.json', {
  eager: true, import: 'default',
});

/** Quái Nghi lễ cần phép Nghi lễ hợp lệ trong kho. */
function supported(c: CardDef, ok: Map<string, CardDef>): boolean {
  if (c.monsterType === 'ritual') return !!c.ritualSpell && ok.has(c.ritualSpell);
  return true;
}

const valid = new Map<string, CardDef>();
for (const c of [...raw, ...Object.values(expansions).flat()] as unknown[]) {
  const r = validateCard(c);
  if (r.ok) valid.set(r.card.id, r.card);
}

/** Mọi lá dùng được trong bản chơi thử, theo id. Dùng làm `db` cho createMatch. */
export const CARD_DB: Record<string, CardDef> = Object.fromEntries([...valid.values()]
  .filter(c => supported(c, valid) && !c.tags.some(t => HIDDEN_SYSTEMS.has(t)))
  .map(c => [c.id, c]));

const copies = (c: CardDef) => Array<string>(c.limit ?? 3).fill(c.id);

/** 40 lá: lấy lá của hệ trước, bù bằng Trung Lập và các hệ hỗ trợ của bộ mẫu. Extra Deck lấy quái cùng hệ. */
function build(tag: string, variety = false, supportTags: string[] = []): DeckList {
  const all = Object.values(CARD_DB);
  const of = (t: string) => all.filter(c => c.tags.includes(t) && !isExtraDeckMonster(c));
  // Phép Dung hợp / Nghi lễ và quái Nghi lễ đứng đầu để không bị cắt khi hệ có hơn 40 lá
  const key = (c: CardDef) => (c.monsterType === 'ritual' || c.effects.some(e => e.actions?.some(a => a.type === 'fusionSummon' || a.type === 'ritualSummon')) ? 0 : 1);
  const themedMain = of(tag).sort((a, b) => key(a) - key(b));
  const themedExtra = all.filter(c => c.tags.includes(tag) && isExtraDeckMonster(c));
  const withCopies = (cards: CardDef[]) => variety
    ? [1, 2, 3].flatMap(n => cards.filter(c => (c.limit ?? 3) >= n).map(c => c.id))
    : cards.flatMap(copies);
  const filler = [...new Set(['trung-lap', ...supportTags].flatMap(of))].filter(c => !c.tags.includes(tag));
  const main = [...withCopies(themedMain), ...filler.flatMap(copies)].slice(0, 40);
  const extra = withCopies(themedExtra).slice(0, 15);
  return { main, extra };
}

export interface SampleDeck { id: string; name: string; tag: string; list: DeckList }
export type ExpansionDeckSpec = Omit<SampleDeck, 'list'> & { supportTags?: string[] };

const starters: Omit<SampleDeck, 'list'>[] = [
  { id: 'ai-hoi', name: 'Ai Hỏi', tag: 'ai-hoi' },
  { id: 'ca-khia', name: 'Cà Khịa', tag: 'ca-khia' },
  { id: 'toang', name: 'Toang', tag: 'toang' },
  { id: 'hoi-ae', name: 'Hội Anh Em', tag: 'hoi-ae' },
  { id: 'lat-keo', name: 'Lật Kèo', tag: 'lat-keo' },
];

const expansionDecks: ExpansionDeckSpec[] = [...EXPANSION_DECKS_13A, ...EXPANSION_DECKS_13B];
export const DECKS: SampleDeck[] = [
  ...starters.map(d => ({ ...d, list: build(d.tag) })),
  ...expansionDecks.filter(d => !HIDDEN_SYSTEMS.has(d.tag))
    .map(({ supportTags, ...d }) => ({ ...d, list: build(d.tag, true, supportTags) })),
];
