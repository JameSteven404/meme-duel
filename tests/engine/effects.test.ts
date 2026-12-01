import { runAction, type EffectCtx } from '../../src/engine/effects/actions';
import { evalAmount } from '../../src/engine/effects/amount';
import { evalCondition } from '../../src/engine/effects/condition';
import { candidates, matches } from '../../src/engine/effects/filter';
import { moveCard } from '../../src/engine/zones';
import { scenario, uid } from '../helpers/scenario';

const PIECES = ['phong-an-dau', 'phong-an-tay-phai', 'phong-an-tay-trai', 'phong-an-chan-phai', 'phong-an-chan-trai'];
const ctx = (over: Partial<EffectCtx> = {}): EffectCtx => ({ source: 0, controller: 0, targets: [], ...over });

test('damage 800 → LP đối thủ còn 7200', () => {
  const s = scenario({});
  const ev = runAction(s, ctx(), { type: 'damage', amount: 800 });
  expect([s.players[0].lp, s.players[1].lp]).toEqual([8000, 7200]);
  expect(ev).toEqual([{ type: 'effectDamage', player: 1, amount: 800 }]);
});

test('draw 2 → tay +2', () => {
  const s = scenario({ p0: { deck: ['vo-tri', 'vo-tri', 'vo-tri'], hand: ['vo-tri'] } });
  runAction(s, ctx(), { type: 'draw', amount: 2, side: 'self' });
  expect(s.players[0].hand).toHaveLength(3);
  expect(s.players[0].deck).toHaveLength(1);
});

test('destroy quái đối thủ → vào mộ, có event destroyed', () => {
  const s = scenario({ p1: { mmz: [{ id: 'vo-tri' }] } });
  const t = uid(s, 1, 'mmz');
  const ev = runAction(s, ctx({ targets: [t] }), { type: 'destroy', target: { select: 'chosen' } });
  expect(s.cards[t].zone).toBe('gy');
  expect(s.players[1].gy).toContain(t);
  expect(ev.map(e => e.type)).toContain('destroyed');
});

test('changeStat +1000 turn → mods có untilTurn = turn', () => {
  const s = scenario({ turn: 3, p0: { mmz: [{ id: 'vo-tri' }] } });
  const t = uid(s, 0, 'mmz');
  runAction(s, ctx({ source: t, targets: [t] }), { type: 'changeStat', stat: 'atk', amount: 1000, duration: 'turn', target: { select: 'chosen' } });
  expect(s.cards[t].mods).toEqual([{ stat: 'atk', value: 1000, mode: 'add', untilTurn: 3, source: t }]);
});

test('swapLP → hai LP đổi chỗ', () => {
  const s = scenario({ p0: { lp: 1000 }, p1: { lp: 6000 } });
  runAction(s, ctx(), { type: 'swapLP' });
  expect([s.players[0].lp, s.players[1].lp]).toEqual([6000, 1000]);
});

test('winGame → winner là controller', () => {
  const s = scenario({});
  runAction(s, ctx({ controller: 1 }), { type: 'winGame', side: 'self' });
  expect(s.winner).toBe(1);
});

test('filter side opponent, mmz, faceUp không chọn lá úp', () => {
  const s = scenario({ p1: { mmz: [{ id: 'vo-tri' }, { id: 'vo-tri', faceDown: true }] } });
  const [up, down] = [uid(s, 1, 'mmz', 0), uid(s, 1, 'mmz', 1)];
  const f = { side: 'opponent', zone: 'mmz', faceUp: true } as const;
  expect(matches(s, 0, up, f)).toBe(true);
  expect(matches(s, 0, down, f)).toBe(false);
  expect(candidates(s, 0, f)).toEqual([up]);
});

test('candidates không trả về khum-quan-tam khi viewer là đối thủ', () => {
  const s = scenario({ p1: { mmz: [{ id: 'khum-quan-tam' }, { id: 'vo-tri' }] } });
  const [k, v] = [uid(s, 1, 'mmz', 0), uid(s, 1, 'mmz', 1)];
  expect(candidates(s, 0, { zone: 'mmz' })).toEqual([v]);
  expect(candidates(s, 1, { zone: 'mmz' })).toEqual([k, v]);
});

test('evalCondition handHasAll: đủ 5 mảnh thì đúng, thiếu 1 thì sai', () => {
  const full = scenario({ p0: { hand: PIECES } });
  expect(evalCondition(full, 0, { handHasAll: PIECES }, full.players[0].hand[0])).toBe(true);
  const short = scenario({ p0: { hand: PIECES.slice(0, 4), deck: [PIECES[4]] } });
  expect(evalCondition(short, 0, { handHasAll: PIECES }, short.players[0].hand[0])).toBe(false);
});

test('evalAmount cardsInHand của đối thủ × 300 với 4 lá → 1200', () => {
  const s = scenario({ p1: { hand: ['vo-tri', 'vo-tri', 'vo-tri', 'vo-tri'] } });
  expect(evalAmount(s, 0, { per: 'cardsInHand', side: 'opponent', value: 300 }, ctx())).toBe(1200);
});

test('coinFlip ghi ctx.roll; action sau chỉ chạy khi condition.roll khớp', () => {
  const s = scenario({});
  const c = ctx();
  runAction(s, c, { type: 'coinFlip' });
  expect([0, 1]).toContain(c.roll);
  expect(s.rng).not.toBe(s.seed);
  runAction(s, c, { type: 'damage', amount: 1000, condition: { roll: [c.roll!] } });
  runAction(s, c, { type: 'damage', amount: 500, condition: { roll: [1 - c.roll!] } });
  expect(s.players[1].lp).toBe(7000);
});

test('mục tiêu đã rời zone lúc chọn thì bị bỏ qua', () => {
  const s = scenario({ p1: { mmz: [{ id: 'vo-tri' }] } });
  const t = uid(s, 1, 'mmz');
  const c = ctx({ targets: [t], targetZones: ['mmz'] });
  moveCard(s, t, 'hand');
  expect(runAction(s, c, { type: 'destroy', target: { select: 'chosen' } })).toEqual([]);
  expect(s.cards[t].zone).toBe('hand');
});
