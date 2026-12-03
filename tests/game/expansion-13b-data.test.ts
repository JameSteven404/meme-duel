/// <reference types="vite/client" />
import { validateCard } from '../../src/cards/validate';
import { CARD_DB } from '../../src/game/decks';

const sources = Object.entries(import.meta.glob<unknown[]>('../../docs/balance/effects-expansion/*.json', {
  eager: true, import: 'default',
})).filter(([path]) => /\/(?:1[7-9]|2\d|3[0-3]|ce1)\.json$/.test(path));

test.each(sources)('%s: mọi lá hợp lệ và dùng được trong CARD_DB', (_path, records) => {
  expect(records.length).toBeGreaterThan(0);
  for (const record of records) {
    const result = validateCard(record);
    if (!result.ok) throw new Error(result.errors.join(', '));
    expect(CARD_DB[result.card.id]).toEqual(result.card);
  }
});
