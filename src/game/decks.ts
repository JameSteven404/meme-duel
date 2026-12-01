// Bộ bài mẫu cho bản chơi thử: chỉ gồm lá engine chạy được, nạp từ docs/balance/effects-v1.json.
import raw from '../../docs/balance/effects-v1.json';
import type { CardDef } from '../cards/schema';
import { validateCard } from '../cards/validate';
import type { DeckList } from '../engine/types';
import { isExtraDeckMonster } from '../engine/zones';

/** Lá qua validateCard nhưng engine chưa chạy đúng (Pendulum, Link chưa có; Nghi lễ thiếu phép Nghi lễ hợp lệ). */
function supported(c: CardDef, ok: Map<string, CardDef>): boolean {
  if (c.pendulum || c.monsterType === 'link') return false;
  if (c.monsterType === 'ritual') return !!c.ritualSpell && ok.has(c.ritualSpell);
  return true;
}

const valid = new Map<string, CardDef>();
for (const c of raw as unknown[]) {
  const r = validateCard(c);
  if (r.ok) valid.set(r.card.id, r.card);
}

/** Mọi lá dùng được trong bản chơi thử, theo id. Dùng làm `db` cho createMatch. */
export const CARD_DB: Record<string, CardDef> = Object.fromEntries([...valid.values()].filter(c => supported(c, valid)).map(c => [c.id, c]));

const copies = (c: CardDef) => Array<string>(c.limit ?? 3).fill(c.id);

/** 40 lá: lá của hệ (mỗi lá tối đa 3 bản, theo thứ tự trong dữ liệu), thiếu thì bù lá Trung Lập. Extra Deck: quái Extra của hệ. */
function build(tag: string): DeckList {
  const all = Object.values(CARD_DB);
  const of = (t: string) => all.filter(c => c.tags.includes(t) && !isExtraDeckMonster(c));
  // Phép Dung hợp / Nghi lễ và quái Nghi lễ đứng đầu để không bị cắt khi hệ có hơn 40 lá
  const key = (c: CardDef) => (c.monsterType === 'ritual' || c.effects.some(e => e.actions?.some(a => a.type === 'fusionSummon' || a.type === 'ritualSummon')) ? 0 : 1);
  const main = [...of(tag).sort((a, b) => key(a) - key(b)).flatMap(copies), ...of('trung-lap').flatMap(copies)].slice(0, 40);
  const extra = all.filter(c => c.tags.includes(tag) && isExtraDeckMonster(c)).flatMap(copies).slice(0, 15);
  return { main, extra };
}

export interface SampleDeck { id: string; name: string; tag: string; list: DeckList }

export const DECKS: SampleDeck[] = [
  { id: 'ai-hoi', name: 'Ai Hỏi', tag: 'ai-hoi' },
  { id: 'ca-khia', name: 'Cà Khịa', tag: 'ca-khia' },
  { id: 'toang', name: 'Toang', tag: 'toang' },
  { id: 'hoi-ae', name: 'Hội Anh Em', tag: 'hoi-ae' },
].map(d => ({ ...d, list: build(d.tag) }));
