import { createGame, DeckError, moveCard, drawCards } from '../../src/engine';
import { CARDS } from '../fixtures/cards';
import { scenario, uid } from '../helpers/scenario';

const db = Object.fromEntries(CARDS.map(c => [c.id, c]));
// 14 lá không giới hạn × 3 bản, cắt còn n lá.
const ids = CARDS.filter(c => !c.limit).slice(0, 14).map(c => c.id);
const deck = (n = 40) => ({ main: ids.flatMap(id => [id, id, id]).slice(0, n), extra: [] });

test('createGame: 5 lá trên tay, 35 trong bộ, lượt 1 main1, LP 8000, tất định', () => {
  const s = createGame({ decks: [deck(), deck()], seed: 123, db });
  for (const p of s.players) {
    expect(p.hand).toHaveLength(5); expect(p.deck).toHaveLength(35); expect(p.lp).toBe(8000);
  }
  expect(s.turn).toBe(1); expect(s.phase).toBe('main1'); expect(s.turnPlayer).toBe(0);
  const t = createGame({ decks: [deck(), deck()], seed: 123, db });
  const names = (g: typeof s) => g.players[0].hand.map(u => g.cards[u].defId);
  expect(names(t)).toEqual(names(s));
});

test('createGame: bộ 39 lá hoặc 4 bản cùng lá ném DeckError', () => {
  expect(() => createGame({ decks: [deck(39), deck()], seed: 1, db })).toThrow(DeckError);
  const four = deck(); four.main[3] = four.main[0]; // 4 bản ids[0]
  expect(() => createGame({ decks: [deck(), four], seed: 1, db })).toThrow(DeckError);
});

test('moveCard từ sân xuống mộ: xoá mods, có event leftField', () => {
  const s = scenario({ p0: { mmz: [{ id: 'vo-tri' }] } });
  const u = uid(s, 0, 'mmz', 0);
  s.cards[u].mods.push({ stat: 'atk', value: 500, mode: 'add', untilTurn: null, source: u });
  s.cards[u].battleIndestructibleUsedTurn = 1;
  const ev = moveCard(s, u, 'gy');
  expect(s.cards[u].mods).toEqual([]);
  expect(s.cards[u].battleIndestructibleUsedTurn).toBeNull(); // rời sân = lá mới, dùng lại được
  expect(s.cards[u].zone).toBe('gy');
  expect(s.players[0].mmz[0]).toBeNull();
  expect(s.players[0].gy).toContain(u);
  expect(ev.map(e => e.type)).toContain('leftField');
});

test('drawCards lấy từ đầu bộ bài', () => {
  const s = scenario({ p0: { deck: ['vo-tri', 'thi'] } });
  const top = uid(s, 0, 'deck', 0);
  const ev = drawCards(s, 0, 1);
  expect(s.players[0].hand).toEqual([top]);
  expect(ev.map(e => e.type)).toEqual(['drew']);
});

test('createGame: lá Extra Deck trong main, hoặc lá Main Deck trong extra, ném DeckError', () => {
  const inMain = deck(); inMain.main[0] = 'thi-max';
  expect(() => createGame({ decks: [inMain, deck()], seed: 1, db })).toThrow(DeckError);
  expect(() => createGame({ decks: [deck(), { ...deck(), extra: ['vo-tri'] }], seed: 1, db })).toThrow(DeckError);
  // Ritual nằm trong Main Deck; Fusion trong Extra là hợp lệ.
  const ok = deck(); ok.main[0] = 'cot-song';
  expect(() => createGame({ decks: [ok, { ...deck(), extra: ['thi-max', 'bao-thu-vo-doi'] }], seed: 1, db })).not.toThrow();
});
