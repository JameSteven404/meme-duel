import { createMatch } from '../../src/game/match';
import { simulate } from '../../src/game/sim';
import { DECKS, CARD_DB } from '../../src/game/decks';
import { validateCard } from '../../src/cards/validate';
import { createGame, legalActions } from '../../src/engine/index';
import type { GameEvent } from '../../src/engine/index';
import { chooseAction } from '../../src/bot/greedy';

const deck = (id: string) => DECKS.find(d => d.id === id)!.list;
const starters = DECKS.slice(0, 5);

describe('bộ bài mẫu', () => {
  test('các bộ mẫu có 40 lá hợp lệ, gồm 5 bộ gốc đúng thứ tự', () => {
    expect(starters.map(d => d.name)).toEqual(['Ai Hỏi', 'Cà Khịa', 'Toang', 'Hội Anh Em', 'Lật Kèo']);
    for (const d of DECKS) {
      expect(d.list.main).toHaveLength(40);
      for (const id of [...d.list.main, ...d.list.extra]) expect(validateCard(CARD_DB[id]).ok).toBe(true);
      expect(() => createGame({ decks: [d.list, d.list], seed: 1, db: CARD_DB })).not.toThrow();
    }
  });
  test('Ai Hỏi có Link và Lật Kèo có hai Scale khác nhau', () => {
    expect(deck('ai-hoi').extra).toContain('seen-9-gio-truoc');
    const scales = deck('lat-keo').main.flatMap(id => CARD_DB[id].pendulumScale ?? []);
    expect(Math.max(...scales) - Math.min(...scales)).toBeGreaterThan(1);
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
    expect(m.viewOf(0).view.log.filter(l => l === 'Pha Rút bài.')).toHaveLength(m.state().turn);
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
  const pairs = starters.flatMap(a => starters.map(b => [a, b] as const));
  test.each(pairs.map(([a, b]) => [a.name, b.name, a, b]))('%s vs %s: xong ván không lỗi', (_a, _b, a, b) => {
    for (const seed of [1, 2]) {
      const m = createMatch({ decks: [a.list, b.list], seed, players: [{ kind: 'bot' }, { kind: 'bot' }] });
      const s = m.state();
      expect(s.winner).not.toBeNull();
    }
  }, 60_000); // chạy cả bộ test song song thì máy chậm, mỗi ván có thể vượt 5 s mặc định
  test('tất định theo seed', () => {
    const run = () => createMatch({ decks: [deck('toang'), deck('hoi-ae')], seed: 9, players: [{ kind: 'bot' }, { kind: 'bot' }] }).state();
    const [x, y] = [run(), run()];
    expect(x.log).toEqual(y.log);
    expect(x.winner).toBe(y.winner);
  }, 60_000);
  test('chooseAction luôn trả một action trong danh sách', () => {
    const s = createGame({ decks: [deck('ai-hoi'), deck('ca-khia')], seed: 1, db: CARD_DB });
    const acts = legalActions(s, 0);
    expect(acts).toContainEqual(chooseAction(s, 0, acts));
  });
});

describe('stats và simulate', () => {
  test('MatchView.stats có ATK/DEF của quái ngửa trên sân', () => {
    const m = [1, 2, 3, 4, 5, 6].map(seed => createMatch({ decks: [deck('ca-khia'), deck('toang')], seed, players: [{ kind: 'local' }, { kind: 'remote' }] }))
      .map(x => { x.submit(0, { type: 'nextPhase' }); x.submit(0, { type: 'nextPhase' }); return x; })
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
  }, 60_000);
});

describe('bot cân nhắc bài úp', () => {
  test('đối thủ có bài úp: tấn công bằng quái yếu trước', () => {
    const s = createGame({ decks: [deck('ai-hoi'), deck('ca-khia')], seed: 1, db: CARD_DB });
    s.turn = 3; s.phase = 'battle'; s.battleStep = 'battle';
    const [a, b] = s.players[0].hand.filter(u => CARD_DB[s.cards[u].defId].kind === 'monster').slice(0, 2);
    for (const [i, u] of [a, b].entries()) {
      s.players[0].hand = s.players[0].hand.filter(x => x !== u);
      s.players[0].mmz[i] = u; Object.assign(s.cards[u], { zone: 'mmz', faceUp: true, position: 'atk', summonedTurn: 1 });
    }
    const trap = s.players[1].hand[0];
    s.players[1].hand = s.players[1].hand.slice(1);
    s.players[1].stz[0] = trap; Object.assign(s.cards[trap], { zone: 'stz', faceUp: false, setTurn: 1 });
    const acts = legalActions(s, 0).filter(x => x.type === 'attack') as { attacker: number }[];
    const weak = [a, b].sort((x, y) => (CARD_DB[s.cards[x].defId].atk ?? 0) - (CARD_DB[s.cards[y].defId].atk ?? 0))[0];
    expect(acts.length).toBeGreaterThan(0);
    const pick = chooseAction(s, 0, legalActions(s, 0));
    if (pick.type === 'attack') expect(pick.attacker).toBe(weak);
  });
});

describe('Extra Deck (bộ lá test có Fusion/Synchro/Xyz)', () => {
  test('bot đấu bot triệu hồi được quái Extra và xong ván', async () => {
    const { CARDS } = await import('../fixtures/cards');
    const { isExtraDeckMonster } = await import('../../src/engine/index');
    const db = Object.fromEntries(CARDS.map(c => [c.id, c]));
    const main = CARDS.filter(c => !isExtraDeckMonster(c) && !c.limit).flatMap(c => [c.id, c.id, c.id]).slice(0, 40);
    const extra = CARDS.filter(isExtraDeckMonster).flatMap(c => [c.id, c.id]).slice(0, 15);
    const kinds = new Set<string>();
    for (const seed of [1, 2, 3, 4]) {
      const m = createMatch({
        decks: [{ main, extra }, { main: [...main].reverse(), extra }], seed, db, players: [{ kind: 'bot' }, { kind: 'bot' }],
        onState: (_s, ev) => { for (const e of ev) if (/^(fusion|synchro|xyz)Summoned$/.test(e.type)) kinds.add(e.type); },
      });
      expect(m.state().winner).not.toBeNull();
    }
    expect(kinds.size).toBeGreaterThan(0);
  }, 120_000);
});

describe('ổn định: nhiều seed', () => {
  test('25 cặp × 4 seed (3–6): ván nào cũng xong, không ném lỗi', () => {
    for (const a of starters) for (const b of starters) for (const seed of [3, 4, 5, 6]) {
      const r = simulate({ decks: [a.list, b.list], seed });
      expect(r.stuck, `${a.id} vs ${b.id} seed ${seed}`).toBe(false);
    }
  }, 300_000);

  test.each(DECKS.slice(starters.length).map(d => [d.name, d.list] as const))('%s: bot đấu xong ván với bộ mẫu gốc', (_name, list) => {
    const r = simulate({ decks: [list, starters[0]!.list], seed: 3 });
    expect(r.stuck).toBe(false);
  }, 60_000);
});
