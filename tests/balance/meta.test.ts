import { describe, expect, it } from 'vitest';
import { CARD_DB, DECKS, metaInputs, playMetaGame } from '../../scripts/bot/meta-sim';
import { duration, fixtureAt, proportion, summarizeMeta } from '../../scripts/bot/meta-stats';

describe('giải đấu cân bằng', () => {
  it('bộ mẫu Phong Ấn mang đúng sáu mảnh và hai hệ ẩn chỉ xuất hiện khi đo riêng', () => {
    const phongAn = DECKS.find(deck => deck.id === 'phong-an')!;
    const pieces = phongAn.list.main.filter(id => CARD_DB[id].tags.includes('phong-an'));
    expect(phongAn.list.main).toHaveLength(40);
    expect(pieces).toHaveLength(6);
    expect(new Set(pieces).size).toBe(6);

    const hidden = ['acn', 'tong-tai'];
    const privateInputs = metaInputs(true);
    for (const tag of hidden) {
      expect(metaInputs().decks.has(tag)).toBe(false);
      const deck = privateInputs.decks.get(tag)!;
      const themed = deck.list.main.find(id => privateInputs.cards[id].tags.includes(tag))!;
      expect(themed).toBeDefined();
      expect(CARD_DB[themed]).toBeUndefined();
    }
    expect(playMetaGame(['acn', 'tong-tai'], fixtureAt(240001, 0), 4, 3, privateInputs))
      .toMatchObject({ end: 'limit', moves: 3 });
  });

  it('kiểm danh sách thử bằng cùng luật tạo ván và giữ bộ mẫu gốc khi thay bản sao', () => {
    const normal = DECKS.find(deck => deck.id === 'pokemon')!.list;
    const candidate = { ...normal, main: [...normal.main].reverse() };
    expect(metaInputs(false, { pokemon: candidate }).decks.get('pokemon')!.list).toEqual(candidate);
    expect(metaInputs().decks.get('pokemon')!.list).toEqual(normal);
    expect(() => metaInputs(false, { pokemon: { ...normal, main: normal.main.slice(1) } })).toThrow('40–60');
    expect(() => metaInputs(false, { pokemon: { main: [], extra: 1 } })).toThrow('pokemon');
    expect(() => metaInputs(false, { 'khong-co-bo-nay': candidate })).toThrow('khong-co-bo-nay');
  });

  it('chia đều bốn tổ hợp ghế và quyền đi trước cho bốn seed riêng', () => {
    const fixtures = Array.from({ length: 4 }, (_, i) => fixtureAt(100, i));
    expect(fixtures).toEqual([
      { seed: 100, firstPlayer: 0, swapped: false },
      { seed: 101, firstPlayer: 1, swapped: false },
      { seed: 102, firstPlayer: 0, swapped: true },
      { seed: 103, firstPlayer: 1, swapped: true },
    ]);
  });

  it('Wilson giữ khoảng tin cậy có ý nghĩa ở biên và đủ hẹp với cỡ mẫu giải', () => {
    expect(proportion(0, 0)).toEqual({ wins: 0, n: 0, rate: null, ci95: null });
    expect(proportion(0, 4).ci95).toEqual([0, expect.closeTo(0.49, 2)]);
    expect(proportion(4, 4).ci95).toEqual([expect.closeTo(0.51, 2), 1]);
    const [lo, hi] = proportion(576, 1152).ci95!;
    expect(lo).toBeGreaterThan(0.47);
    expect(hi).toBeLessThan(0.53);
    expect(duration([3, 5])).toEqual({ n: 2, mean: 4, ci95: [0, expect.closeTo(16.706, 3)] });
  });

  it('ghi được ván theo seed và dừng ở giới hạn nước', () => {
    const pair: [string, string] = ['ai-hoi', 'wrapped'];
    const normal = playMetaGame(pair, fixtureAt(250001, 0), 3, 3);
    const swapped = playMetaGame(pair, fixtureAt(250001, 2), 3, 3);
    expect(normal).toEqual(playMetaGame(pair, fixtureAt(250001, 0), 3, 3));
    expect(normal).toMatchObject({ end: 'limit', moves: 3, winner: null, first: 0 });
    expect(swapped).toMatchObject({ end: 'limit', moves: 3, winner: null, first: 1 });
    for (const [i, id] of pair.entries()) {
      const { drawn, seen } = swapped.cards[i];
      const deck = DECKS.find(deck => deck.id === id)!;
      expect(drawn.length).toBeGreaterThan(0);
      expect(drawn.every(card => seen.includes(card) && deck.list.main.includes(card))).toBe(true);
    }
  });

  it('giữ hòa trong mẫu số và đếm riêng ván lỗi, rút, thấy và chơi lá', () => {
    const pair: [string, string] = ['a', 'b'];
    const decks = pair.map(id => ({ id, name: id, tag: id, list: { main: [id], extra: [] } }));
    const none = { drawn: [], seen: [], played: [] };
    const a = { drawn: ['a'], seen: ['a'], played: ['a'] };
    const b = { drawn: [], seen: ['b'], played: ['b'] };
    const fixture = { ...fixtureAt(1, 0), first: 0, turns: 2, moves: 20, maxTurnMoves: 10, idleStreak: 0 };
    const games = [
      { ...fixture, winner: 0, end: 'lp', cards: [a, b] },
      { ...fixture, winner: 'draw' as const, end: 'lp', cards: [none, none] },
      { ...fixture, winner: null, end: 'error', cards: [a, b] },
      { ...fixture, winner: null, end: 'limit', cards: [a, b] },
    ];
    const report = summarizeMeta(decks, [{ pair, games }]);
    expect(report).toMatchObject({ attempted: 4, completed: 2, draws: 1, failures: 1, limits: 1 });
    expect(report.first).toMatchObject({ wins: 1, n: 2, rate: 0.5 });
    expect(report.decks[0].cards.a).toMatchObject({
      played: { wins: 1, n: 2, rate: 0.5 }, winDrawn: { wins: 1, n: 1, rate: 1 },
      winPlayed: { wins: 1, n: 1, rate: 1 }, winUndrawn: { wins: 0, n: 1, rate: 0 },
    });
    expect(report.decks[1].cards.b).toMatchObject({
      winDrawn: { n: 0, rate: null }, winSeen: { wins: 0, n: 1, rate: 0 },
    });
  });
});
