/// <reference types="vite/client" />
import { HIDDEN_SYSTEMS, REMOVED } from '../../src/cards/hidden';
import { validateCard } from '../../src/cards/validate';
import { CARD_DB, DECKS } from '../../src/game/decks';

const files = import.meta.glob<unknown[]>([
  '../../docs/balance/effects-expansion/0[1-9].json',
  '../../docs/balance/effects-expansion/1[0-6].json',
], { eager: true, import: 'default' });

test('cả 16 bản mở rộng qua validator, lá đang hiện vào đúng kho chơi', () => {
  expect(Object.keys(files)).toHaveLength(16);
  const used = new Set<string>();
  const removed = new Set(REMOVED.values());
  const hidden: string[] = [];
  for (const cards of Object.values(files)) {
    expect(cards.length).toBeGreaterThan(0);
    for (const raw of cards) {
      const result = validateCard(raw);
      if (!result.ok) throw new Error(result.errors.join(', '));
      const card = result.card;
      expect(used.has(card.id), card.id).toBe(false);
      used.add(card.id);
      if (removed.has(card.id) || card.tags.some(tag => HIDDEN_SYSTEMS.has(tag))) {
        hidden.push(card.id);
        expect(CARD_DB[card.id], card.id).toBeUndefined();
      } else {
        expect(CARD_DB[card.id], card.id).toEqual(card);
      }
    }
  }
  const sampleCards = new Set(DECKS.flatMap(deck => [...deck.list.main, ...deck.list.extra]));
  expect(hidden).toContain('quan-gia-lau-roi-thieu-gia-khong-cuoi');
  expect(hidden).toContain('cau-ay-se-vuot-qua-do-mixi');
  expect(hidden.filter(id => sampleCards.has(id))).toEqual([]);
});
