/// <reference types="vite/client" />
import { HIDDEN_SYSTEMS, REMOVED } from '../../src/cards/hidden';
import { validateCard } from '../../src/cards/validate';
import { CARD_DB } from '../../src/game/decks';

const sources = Object.entries(import.meta.glob<unknown[]>('../../docs/balance/effects-expansion/*.json', {
  eager: true, import: 'default',
})).filter(([path]) => /\/(?:1[7-9]|2\d|3[0-3]|ce1)\.json$/.test(path));
const removed = new Set(REMOVED.values());

test.each(sources)('%s: mọi lá hợp lệ và lọc đúng trạng thái ẩn', (_path, records) => {
  expect(records.length).toBeGreaterThan(0);
  for (const record of records) {
    const result = validateCard(record);
    if (!result.ok) throw new Error(result.errors.join(', '));
    expect(result.card.tags).not.toContain('trung-lap');
    if (removed.has(result.card.id) || result.card.tags.some(tag => HIDDEN_SYSTEMS.has(tag))) {
      expect(CARD_DB[result.card.id], result.card.id).toBeUndefined();
    } else {
      expect(CARD_DB[result.card.id], result.card.id).toEqual(result.card);
    }
  }
});
