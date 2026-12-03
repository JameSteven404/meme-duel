import { coverage, decks, samples } from '../../scripts/bot-train/decks';
import { matchDatabase } from '../../src/bot/seat';
import { createGame } from '../../src/engine/setup';
import { CARD_DB, DECKS } from '../../src/game/decks';

test('công cụ huấn luyện dùng nguyên các bộ mẫu và phủ mọi lá chơi được bằng bộ hợp lệ', () => {
  expect(samples).toBe(DECKS);
  expect(decks.slice(0, samples.length)).toEqual(samples);
  expect(coverage.missing).toEqual([]);
  expect(new Set(decks.map(deck => deck.id)).size).toBe(decks.length);
  for (const { list } of decks) {
    const pair = [list, list] as const;
    expect(() => createGame({ decks: [...pair], seed: 260_001, db: matchDatabase([...pair], CARD_DB) })).not.toThrow();
  }
});
