import cards from '../../docs/balance/effects-expansion/phase-history.json';
import { validateCard } from '../../src/cards/validate';
import type { CardDef } from '../../src/cards/schema';
import { currentAtk } from '../../src/engine/continuous';
import { runAction } from '../../src/engine/effects/actions';
import { CARD_DB } from '../../src/game/decks';
import { scenario, uid } from '../helpers/scenario';
import { act, activate, next, passAll, pick } from '../rules/_util';

const library = Object.values(CARD_DB);
const funeral = 'dam-tang-gia-de-nghi-lam-choi-gta-6';
const targetGoal = 'dat-muc-tieu-nho-truoc-da-vi-du-kiem-mot-tram-trieu';
const rick = 'wubba-lubba-dub-dub';
const shizuku = 'shizuku-lac-duong';

test('Đám Tang Giả giữ đúng lá vừa gửi, kể cả lá Pendulum đi vào Extra ngửa', () => {
  const pendulum = library.find(card => card.pendulum && card.tags.includes('lat-keo'))!;
  let s = scenario({ db: library, turn: 2, p0: {
    hand: [funeral], mmz: [{ id: pendulum.id }], deck: ['vo-tri', 'vo-tri'],
  }, p1: { deck: ['vo-tri', 'vo-tri'] } });
  const u = uid(s, 0, 'mmz');
  s = passAll(pick(activate(s, 0, uid(s, 0, 'hand')), 0, u));
  expect(s.cards[u]).toMatchObject({ zone: 'extra', faceUp: true });
  s = passAll(act(s, 0, { type: 'nextPhase', to: 'end' }));
  s = passAll(next(s));
  s = passAll(next(s));
  expect(s.cards[u].zone).toBe('extra');
  s = passAll(next(s));
  s = passAll(act(s, 1, { type: 'nextPhase', to: 'end' }));
  s = passAll(next(s));
  s = passAll(next(s));
  expect(s.cards[u].zone).toBe('emz');
  expect(currentAtk(s, u)).toBe((pendulum.atk ?? 0) + 500);
});

test('Mục Tiêu Nhỏ tính tổng lượng LP đã mất trong lượt, kể cả đã hồi lại', () => {
  let s = scenario({ db: library, turn: 2, p0: {
    hand: [targetGoal], deck: ['vo-tri', 'vo-tri', 'vo-tri'], mmz: [{ id: 'vo-tri' }],
  }, p1: { mmz: [{ id: 'vo-tri' }] } });
  const source = uid(s, 0, 'mmz');
  const ctx = { source, controller: 0 as const, targets: [], targetSeqs: [] };
  s = passAll(activate(s, 0, uid(s, 0, 'hand')));
  runAction(s, ctx, { type: 'loseLP', amount: 700, side: 'opponent' });
  runAction(s, ctx, { type: 'heal', amount: 700, side: 'opponent' });
  runAction(s, ctx, { type: 'damage', amount: 300, side: 'opponent' });
  s = passAll(act(s, 0, { type: 'nextPhase', to: 'end' }));
  expect(s.players[0].hand).toHaveLength(2);
  expect(s.players[1].lp).toBe(7700);
});

test('Rick không tính mất LP thông thường vào sát thương của lượt trước', () => {
  const toang = library.find(card => card.kind === 'monster' && card.tags.includes('toang'))!;
  const initial = scenario({ db: library, turn: 2, turnPlayer: 1, phase: 'end',
    p0: { deck: ['vo-tri', toang.id], hand: [rick], mmz: [{ id: 'vo-tri' }] },
    p1: { mmz: [{ id: 'vo-tri' }] },
  });
  const ctx = { source: uid(initial, 0, 'mmz'), controller: 0 as const, targets: [], targetSeqs: [] };
  for (const type of ['loseLP', 'damage'] as const) {
    let s = { ...structuredClone(initial), db: initial.db };
    runAction(s, ctx, { type, side: 'self', amount: 1000 });
    for (let step = 0; step < 3; step++) s = passAll(next(s));
    expect(s.phase).toBe('main1');
    const spell = uid(s, 0, 'hand');
    if (type === 'loseLP') expect(() => activate(s, 0, spell)).toThrow();
    else {
      const chosen = uid(s, 0, 'deck');
      s = passAll(pick(passAll(activate(s, 0, spell)), 0, chosen));
      expect(s.players[0].lp).toBe(7500);
      expect(s.cards[chosen].zone).toBe('hand');
    }
  }
});

test('Shizuku trở lại ở Standby của chủ và chỉ bốc sau khi trở về', () => {
  let s = scenario({ db: library, turn: 2, turnPlayer: 1,
    p0: { mmz: [{ id: shizuku }], deck: ['vo-tri', 'vo-tri', 'vo-tri'] } });
  const u = uid(s, 0, 'mmz');
  s = passAll(act(s, 1, { type: 'nextPhase', to: 'end' }));
  expect(s.cards[u].zone).toBe('banished');
  expect(s.players[0].hand).toHaveLength(0);
  s = passAll(next(s));
  expect(s.players[0].hand).toHaveLength(1);
  s = passAll(next(s));
  expect(s.cards[u].zone).toBe('mmz');
  expect(s.players[0].hand).toHaveLength(2);
});

test('Dung Ma Ma Châm Kim theo đúng quái đã chọn khi giảm ATK và khi nó rời sân', () => {
  const trap = 'dung-ma-ma-cham-kim';
  const bounce: CardDef = {
    id: 'test-pha-roi-san', name: 'Thử quái rời sân', kind: 'spell', subtype: 'normal', tags: [],
    effects: [{ type: 'activate', target: { select: 'chosen', filter: { side: 'self', zone: 'mmz' } },
      actions: [{ type: 'bounce', target: { select: 'chosen' } }] }],
  };
  let s = scenario({ db: [...library, bounce], turn: 2, turnPlayer: 1, phase: 'draw',
    p0: { stz: [{ id: trap, set: true, setTurn: 1 }] },
    p1: { hand: [bounce.id], mmz: [{ id: 'vo-tri' }, { id: 'vo-tri' }] },
  });
  const spell = uid(s, 0, 'stz');
  const victim = uid(s, 1, 'mmz');
  const other = uid(s, 1, 'mmz', 1);
  const atk = currentAtk(s, victim);
  s = next(s);
  expect(s.prompt).toMatchObject({ kind: 'priority', player: 0 });
  s = passAll(pick(activate(s, 0, spell), 0, victim));
  s = passAll(next(s));
  expect(currentAtk(s, victim)).toBe(Math.max(0, atk - 500));
  expect(currentAtk(s, other)).toBe(atk);
  s = passAll(next(s));
  s = passAll(pick(activate(s, 1, uid(s, 1, 'hand')), 1, victim));
  expect(s.cards[victim].zone).toBe('hand');
  expect(s.cards[spell].zone).toBe('gy');
});

test('2b2t hỏi người đang có lượt chọn cả cách trả và lá của họ', () => {
  const server = '2b2t-server-khong-luat-le';
  let s = scenario({ db: library, turn: 2, turnPlayer: 1, phase: 'draw',
    p0: { stz: [{ id: server }], mmz: [{ id: 'vo-tri' }] },
    p1: { mmz: [{ id: 'vo-tri' }] },
  });
  const own = uid(s, 1, 'mmz');
  const other = uid(s, 0, 'mmz');
  s = passAll(next(s));
  expect(s.prompt).toMatchObject({ kind: 'mode', player: 1, options: [0, 1] });
  const paying = passAll(pick(s, 1, 1));
  expect(paying.players[1].lp).toBe(7500);
  expect(paying.players[0].lp).toBe(8000);
  const destroy = passAll(pick(s, 1, 0));
  expect(destroy.prompt).toMatchObject({ kind: 'target', player: 1, options: [own] });
  const finish = passAll(pick(destroy, 1, own));
  expect(finish.cards[own].zone).toBe('gy');
  expect(finish.cards[other].zone).toBe('mmz');
});

test('mọi lá từ đợt lịch theo pha đều nạp đúng định nghĩa', () => {
  expect(cards.length).toBeGreaterThan(0);
  for (const card of cards) {
    const result = validateCard(card);
    expect(result.ok, result.ok ? card.id : card.id + ': ' + result.errors.join(', ')).toBe(true);
    if (result.ok) expect(CARD_DB[card.id]).toEqual(result.card);
  }
});
