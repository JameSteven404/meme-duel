import { runAction, seqsOf, type EffectCtx } from '../../src/engine/effects/actions';
import { evalAmount } from '../../src/engine/effects/amount';
import { evalCondition } from '../../src/engine/effects/condition';
import { candidates, matches } from '../../src/engine/effects/filter';
import { advancePhase } from '../../src/engine/phases';
import { newCard } from '../../src/engine/setup';
import type { ChainLink, GameState, PlayerId } from '../../src/engine/types';
import { moveCard } from '../../src/engine/zones';
import { scenario, uid } from '../helpers/scenario';

const PIECES = ['phong-an-dau', 'phong-an-tay-phai', 'phong-an-tay-trai', 'phong-an-chan-phai', 'phong-an-chan-trai'];
const ctx = (over: Partial<EffectCtx> = {}): EffectCtx => ({ source: 0, controller: 0, targets: [], targetSeqs: [], ...over });
/** Chọn mục tiêu như lúc kích hoạt: chụp moveSeq. */
const pick = (s: GameState, ...targets: number[]) => ({ targets, targetSeqs: seqsOf(s, targets) });
/** Đặt quái vào EMZ i cho người chơi p. */
const putEmz = (s: GameState, p: PlayerId, id: string, i: 0 | 1): number => (s.emz[i] = newCard(s, id, p, 'emz', true));

test('damage 800 → LP đối thủ còn 7200', () => {
  const s = scenario({});
  const ev = runAction(s, ctx(), { type: 'damage', amount: 800 });
  expect([s.players[0].lp, s.players[1].lp]).toEqual([8000, 7200]);
  expect(ev).toEqual([{ type: 'effectDamage', player: 1, amount: 800, stepStart: true }]);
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
  const ev = runAction(s, ctx(pick(s, t)), { type: 'destroy', target: { select: 'chosen' } });
  expect(s.cards[t].zone).toBe('gy');
  expect(s.players[1].gy).toContain(t);
  expect(ev.map(e => e.type)).toContain('destroyed');
});

test('changeStat +1000 turn → mods có untilTurn = turn', () => {
  const s = scenario({ turn: 3, p0: { mmz: [{ id: 'vo-tri' }] } });
  const t = uid(s, 0, 'mmz');
  runAction(s, ctx({ source: t, ...pick(s, t) }), { type: 'changeStat', stat: 'atk', amount: 1000, duration: 'turn', target: { select: 'chosen' } });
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

test('mục tiêu đã rời zone lúc chọn thì bị bỏ qua: banish không đụng lá đã bị bounce', () => {
  const s = scenario({ p1: { mmz: [{ id: 'vo-tri' }] } });
  const t = uid(s, 1, 'mmz');
  const c = ctx(pick(s, t));
  moveCard(s, t, 'hand');
  expect(runAction(s, c, { type: 'banish', target: { select: 'chosen' } })).toEqual([]);
  expect(s.cards[t].zone).toBe('hand');
});

test('bounce không kéo lá đã bị phá (mmz → gy) từ mộ lên tay', () => {
  const s = scenario({ p1: { mmz: [{ id: 'vo-tri' }] } });
  const t = uid(s, 1, 'mmz');
  const c = ctx(pick(s, t));
  moveCard(s, t, 'gy');
  runAction(s, c, { type: 'bounce', target: { select: 'chosen' } });
  expect(s.cards[t].zone).toBe('gy');
});

test('lá rời sân rồi quay lại là lá mới: mục tiêu cũ mất hiệu lực', () => {
  const s = scenario({ p1: { mmz: [{ id: 'vo-tri' }] } });
  const t = uid(s, 1, 'mmz');
  const c = ctx(pick(s, t));
  moveCard(s, t, 'gy');
  moveCard(s, t, 'mmz', { controller: 1 });
  expect(runAction(s, c, { type: 'destroy', target: { select: 'chosen' } })).toEqual([]);
  expect(s.cards[t].zone).toBe('mmz');
});

test('negateEffect turn hết hạn sang lượt sau: khum-quan-tam lại không bị chọn', () => {
  const s = scenario({ turn: 3, p1: { mmz: [{ id: 'khum-quan-tam' }] } });
  const k = uid(s, 1, 'mmz');
  runAction(s, ctx(pick(s, k)), { type: 'negateEffect', duration: 'turn', target: { select: 'chosen' } });
  expect(candidates(s, 0, { zone: 'mmz' })).toEqual([k]);
  s.turn = 4;
  expect(candidates(s, 0, { zone: 'mmz' })).toEqual([]);
});

test('takeControl duration turn: trả lại quyền điều khiển khi sang lượt sau', () => {
  const s = scenario({ phase: 'end', p1: { mmz: [{ id: 'vo-tri' }], deck: ['vo-tri'] } });
  const t = uid(s, 1, 'mmz');
  runAction(s, ctx(pick(s, t)), { type: 'takeControl', duration: 'turn', target: { select: 'chosen' } });
  expect([s.cards[t].controller, s.players[0].mmz[0]]).toEqual([0, t]);
  advancePhase(s);
  expect([s.turn, s.cards[t].controller, s.players[1].mmz.includes(t), s.players[0].mmz[0]]).toEqual([2, 1, true, null]);
});

test('takeControl vĩnh viễn giữ quyền điều khiển qua lượt', () => {
  const s = scenario({ phase: 'end', p1: { mmz: [{ id: 'vo-tri' }], deck: ['vo-tri'] } });
  const t = uid(s, 1, 'mmz');
  runAction(s, ctx(pick(s, t)), { type: 'takeControl', target: { select: 'chosen' } });
  advancePhase(s);
  expect(s.cards[t].controller).toBe(0);
});

test('damage/heal 0 không phát event, không đổi LP', () => {
  const s = scenario({});
  expect(runAction(s, ctx(), { type: 'damage', amount: { per: 'cardsInHand', side: 'opponent', value: 300 } })).toEqual([]);
  expect(runAction(s, ctx(), { type: 'heal', amount: 0 })).toEqual([]);
  expect([s.players[0].lp, s.players[1].lp, s.log]).toEqual([8000, 8000, []]);
});

test('ChainLink/EffectCtx bắt buộc có targetSeqs', () => {
  const link: ChainLink = { uid: 0, effectIndex: 0, controller: 0, speed: 1, targets: [], targetSeqs: [], negated: false };
  const cost: EffectCtx = { source: 0, controller: 0, targets: [], targetSeqs: [], isCost: true };
  // @ts-expect-error thiếu targetSeqs
  const bad: EffectCtx = { source: 0, controller: 0, targets: [] };
  expect([link.targetSeqs, cost.targetSeqs, bad.targets]).toEqual([[], [], []]);
});

test('Lương về: mục tiêu trong mộ, action {select:"chosen"} thêm đúng lá từ mộ lên tay', () => {
  const s = scenario({ p0: { gy: ['vo-tri', 'toang-roi'] } });
  const t = s.players[0].gy[1];
  const eff = s.db['luong-ve'].effects[0];
  for (const a of eff.actions ?? []) runAction(s, ctx(pick(s, t)), a);
  expect(s.players[0].hand).toEqual([t]);
  expect(s.players[0].gy).toHaveLength(1);
});

test('mục tiêu đã bị bounce về tay bị bỏ qua (Review Focus 1)', () => {
  const s = scenario({ p1: { mmz: [{ id: 'vo-tri' }] } });
  const t = uid(s, 1, 'mmz');
  const c = ctx(pick(s, t));
  moveCard(s, t, 'hand');
  expect(runAction(s, c, { type: 'destroy', target: { select: 'chosen' } })).toEqual([]);
  expect(s.cards[t].zone).toBe('hand');
});

test('bounce mục tiêu đã bị phá vào mộ → không làm gì, lá ở lại mộ', () => {
  const s = scenario({ p1: { mmz: [{ id: 'vo-tri' }] } });
  const t = uid(s, 1, 'mmz');
  const c = ctx(pick(s, t));
  moveCard(s, t, 'gy');
  for (const type of ['bounce', 'banish', 'sendToGrave', 'returnToDeck'] as const)
    expect(runAction(s, c, { type, target: { select: 'chosen' } })).toEqual([]);
  expect(s.cards[t].zone).toBe('gy');
});

test('hồi sinh mục tiêu trong mộ đã bị loại bỏ rồi quay lại mộ → lá mới, không triệu hồi', () => {
  const s = scenario({ p0: { gy: ['vo-tri'] } });
  const t = s.players[0].gy[0];
  const c = ctx(pick(s, t));
  moveCard(s, t, 'banished');
  expect(runAction(s, c, { type: 'specialSummon', target: { select: 'chosen' } })).toEqual([]);
  moveCard(s, t, 'gy');
  expect(runAction(s, c, { type: 'specialSummon', target: { select: 'chosen' } })).toEqual([]);
  expect(s.cards[t].zone).toBe('gy');
});

test('cannotBeDestroyedByEffect: destroy bằng hiệu ứng không phá được', () => {
  const s = scenario({ p1: { mmz: [{ id: 'thi-mat-cuoi' }] } });
  const t = uid(s, 1, 'mmz');
  expect(runAction(s, ctx(pick(s, t)), { type: 'destroy', target: { select: 'chosen' } })).toEqual([]);
  expect(s.cards[t].zone).toBe('mmz');
});

test('evalAmount monstersOnMyField đếm cả quái trong EMZ (Fusion)', () => {
  const s = scenario({ p1: { mmz: [{ id: 'vo-tri' }] } });
  putEmz(s, 1, 'thi-max', 0);
  expect(evalAmount(s, 1, { per: 'monstersOnMyField', value: 500 }, ctx({ controller: 1 }))).toBe(1000);
  expect(evalAmount(s, 0, { per: 'monstersOnMyField', side: 'opponent', value: 500 }, ctx())).toBe(1000);
  expect(evalAmount(s, 0, { per: 'monstersOnMyField', value: 500 }, ctx())).toBe(0);
});

test('filter zone mmz khớp cả quái trong EMZ (quái trên sân)', () => {
  const s = scenario({});
  const f = putEmz(s, 1, 'thi-max', 0);
  expect(candidates(s, 0, { side: 'opponent', zone: 'mmz', faceUp: true })).toEqual([f]);
  expect(candidates(s, 0, { side: 'opponent', zone: ['hand', 'mmz'] })).toEqual([f]);
  expect(candidates(s, 0, { side: 'opponent', zone: 'gy' })).toEqual([]);
});

test('takeControl quái trong EMZ: đổi chủ tại chỗ, sang lượt sau trả lại', () => {
  const s = scenario({ phase: 'end', p0: { mmz: [{ id: 'vo-tri' }, { id: 'vo-tri' }, { id: 'vo-tri' }, { id: 'vo-tri' }, { id: 'vo-tri' }] },
    p1: { deck: ['vo-tri'] } });
  const f = putEmz(s, 1, 'thi-max', 1);
  runAction(s, ctx(pick(s, f)), { type: 'takeControl', duration: 'turn', target: { select: 'chosen' } });
  expect([s.cards[f].controller, s.cards[f].zone, s.emz[1]]).toEqual([0, 'emz', f]);
  advancePhase(s);
  expect([s.turn, s.cards[f].controller, s.cards[f].zone, s.emz[1]]).toEqual([2, 1, 'emz', f]);
});
