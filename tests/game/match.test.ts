import { createMatch } from '../../src/game/match';
import { simulate } from '../../src/game/sim';
import { DECKS, CARD_DB } from '../../src/game/decks';
import { validateCard } from '../../src/cards/validate';
import { createGame, legalActions } from '../../src/engine/index';
import type { GameEvent } from '../../src/engine/index';
import { chooseAction } from '../../src/bot/greedy';

const deck = (id: string) => DECKS.find(d => d.id === id)!.list;

describe('bộ bài mẫu', () => {
  test('4 bộ 40 lá, toàn lá hợp lệ, createGame nhận', () => {
    expect(DECKS.map(d => d.name)).toEqual(['Ai Hỏi', 'Cà Khịa', 'Toang', 'Hội Anh Em']);
    for (const d of DECKS) {
      expect(d.list.main).toHaveLength(40);
      for (const id of [...d.list.main, ...d.list.extra]) expect(validateCard(CARD_DB[id]).ok).toBe(true);
      expect(() => createGame({ decks: [d.list, d.list], seed: 1, db: CARD_DB })).not.toThrow();
    }
  });
  test('không có Pendulum / Link / Xyz', () => {
    for (const c of Object.values(CARD_DB)) {
      expect(c.pendulum).toBeFalsy();
      expect(['link', 'xyz']).not.toContain(c.monsterType);
    }
  });
});

describe('createMatch', () => {
  test('subscribe gọi ngay với góc nhìn hiện tại và action hợp lệ', () => {
    const m = createMatch({ decks: [deck('ai-hoi'), deck('toang')], seed: 3, players: [{ kind: 'local' }, { kind: 'remote' }] });
    const seen: number[] = [];
    m.subscribe(0, v => seen.push(v.actions.length));
    expect(seen).toHaveLength(1);
    expect(seen[0]).toBeGreaterThan(0);
    expect(m.actor()).toBe(0);
    // tay đối thủ bị ẩn trong góc nhìn người 0
    const v = m.viewOf(0).view;
    expect(v.players[1].hand.every(u => 'hidden' in v.cards[u])).toBe(true);
    expect(m.viewOf(1).actions).toEqual([]);
  });

  test('submit đẩy góc nhìn mới cho cả hai bên; không nhận action hộ bot', () => {
    const m = createMatch({ decks: [deck('ai-hoi'), deck('toang')], seed: 3, players: [{ kind: 'local' }, { kind: 'remote' }] });
    const calls: [number, GameEvent[]][] = [];
    m.subscribe(0, (_, ev) => calls.push([0, ev]));
    m.subscribe(1, (_, ev) => calls.push([1, ev]));
    m.submit(0, { type: 'nextPhase' });
    expect(calls.filter(c => c[0] === 1)).toHaveLength(2);
    expect(calls.at(-1)![1].length).toBeGreaterThanOrEqual(0);
    const b = createMatch({ decks: [deck('ai-hoi'), deck('toang')], seed: 3, players: [{ kind: 'local' }, { kind: 'bot' }] });
    expect(() => b.submit(1, { type: 'pass' })).toThrow();
  });

  test('bot tự đi khi tới lượt nó; người chơi local đi xong là bot đi tiếp', () => {
    const m = createMatch({ decks: [deck('ca-khia'), deck('hoi-ae')], seed: 5, players: [{ kind: 'local' }, { kind: 'bot' }] });
    // local chuyển pha / bỏ qua phản hồi cho tới khi bot đánh xong lượt 2
    let guard = 0;
    while (m.state().turn < 3 && guard++ < 200) {
      const acts = m.viewOf(0).actions;
      m.submit(0, acts.find(a => a.type === 'nextPhase' || a.type === 'pass') ?? acts[0]);
    }
    // bot đã đánh hết lượt 2 và trả lại cho người 0
    expect(m.state().turn).toBeGreaterThanOrEqual(3);
    expect(m.actor()).toBe(0);
  });

  test('bot có độ trễ: đi bằng setTimeout', () => {
    vi.useFakeTimers();
    const m = createMatch({ decks: [deck('toang'), deck('ai-hoi')], seed: 2, players: [{ kind: 'bot' }, { kind: 'local' }], botDelayMs: 600 });
    const before = m.state().log.length;
    expect(m.actor()).toBe(0);
    vi.advanceTimersByTime(599);
    expect(m.state().log.length).toBe(before);
    vi.advanceTimersByTime(600 * 200);
    expect(m.actor()).toBe(1);
    m.dispose();
    vi.useRealTimers();
  });
});

describe('bot đấu bot', () => {
  const pairs = DECKS.flatMap(a => DECKS.map(b => [a, b] as const));
  test.each(pairs.map(([a, b]) => [a.name, b.name, a, b]))('%s vs %s: xong ván không lỗi', (_a, _b, a, b) => {
    for (const seed of [1, 2]) {
      const m = createMatch({ decks: [a.list, b.list], seed, players: [{ kind: 'bot' }, { kind: 'bot' }] });
      const s = m.state();
      expect(s.winner).not.toBeNull();
    }
  });
  test('tất định theo seed', () => {
    const run = () => createMatch({ decks: [deck('toang'), deck('hoi-ae')], seed: 9, players: [{ kind: 'bot' }, { kind: 'bot' }] }).state();
    const [x, y] = [run(), run()];
    expect(x.log).toEqual(y.log);
    expect(x.winner).toBe(y.winner);
  });
  test('chooseAction luôn trả một action trong danh sách', () => {
    const s = createGame({ decks: [deck('ai-hoi'), deck('ca-khia')], seed: 1, db: CARD_DB });
    const acts = legalActions(s, 0);
    expect(acts).toContainEqual(chooseAction(s, 0, acts));
  });
});

describe('stats và simulate', () => {
  test('MatchView.stats có ATK/DEF của quái ngửa trên sân', () => {
    const m = [1, 2, 3, 4, 5, 6].map(seed => createMatch({ decks: [deck('ca-khia'), deck('toang')], seed, players: [{ kind: 'local' }, { kind: 'remote' }] }))
      .find(x => x.viewOf(0).actions.some(a => a.type === 'normalSummon'))!;
    const sum = m.viewOf(0).actions.find(a => a.type === 'normalSummon')!;
    m.submit(0, sum);
    expect(m.viewOf(1).stats![(sum as { uid: number }).uid]).toEqual({ atk: expect.any(Number), def: expect.any(Number) });
  });
  test('simulate trả người thắng, số lượt, lá đã lên tay; tất định', () => {
    const r = simulate({ decks: [deck('toang'), deck('ca-khia')], seed: 4 });
    expect(r.winner).not.toBeNull();
    expect(r.turns).toBeGreaterThan(1);
    expect(r.seen[0].length).toBeGreaterThanOrEqual(5);
    expect(simulate({ decks: [deck('toang'), deck('ca-khia')], seed: 4 })).toEqual(r);
  });
});
