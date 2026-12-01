import { applyAction } from '../../src/engine/apply';
import { runAction, type EffectCtx } from '../../src/engine/effects/actions';
import { legalActions } from '../../src/engine/legal';
import { cellOf, coLinked, extraZones, isLinked, linkedMmz, lockedMmz, pointedCells } from '../../src/engine/link';
import type { GameState } from '../../src/engine/types';
import { freeSummonZones, moveCard } from '../../src/engine/zones';
import { scenario, uid } from '../helpers/scenario';

const ctx = (s: GameState, source: number, controller: 0 | 1, ...targets: number[]): EffectCtx =>
  ({ source, controller, targets, targetSeqs: targets.map(u => s.cards[u]?.moveSeq ?? -1) });
const sorted = (a: number[]) => [...a].sort();

test('link-top của P0: ở MMZ 1 trỏ EMZ 0; ở EMZ 0 trỏ MMZ 3 của P1', () => {
  let s = scenario({ p0: { mmz: [null, { id: 'link-top' }] } });
  const u = uid(s, 0, 'mmz', 1);
  expect(cellOf(s, u)).toEqual({ row: 2, col: 1 });
  expect(pointedCells(s, u)).toEqual([{ row: 1, col: 1 }]);
  expect(linkedMmz(s, 0)).toEqual([]);
  s = scenario({ p0: { emz: [{ id: 'link-top' }] } });
  expect(pointedCells(s, uid(s, 0, 'emz', 0))).toEqual([{ row: 0, col: 1 }]);
  expect(linkedMmz(s, 1)).toEqual([3]);
  expect(linkedMmz(s, 0)).toEqual([]);
});

test('rep-tin-nhan (↙↘): P0 ở EMZ 1 → MMZ 2, 4 của P0; P1 ở EMZ 0 → MMZ 4, 2 của P1', () => {
  let s = scenario({ p0: { emz: [null, { id: 'rep-tin-nhan' }] } });
  expect(sorted(linkedMmz(s, 0))).toEqual([2, 4]);
  s = scenario({ p1: { emz: [{ id: 'rep-tin-nhan' }] } });
  expect(sorted(linkedMmz(s, 1))).toEqual([2, 4]);
  expect(linkedMmz(s, 0)).toEqual([]);
});

test('quái không phải Link hoặc úp không có mũi tên', () => {
  const s = scenario({ p0: { mmz: [{ id: 'ai-hoi-q' }] } });
  expect(pointedCells(s, uid(s, 0, 'mmz'))).toEqual([]);
  expect(cellOf(s, s.players[0].mmz[0]!)).toEqual({ row: 2, col: 0 });
});

test('coLinked: link-top ở MMZ 1 và seen-9-gio ở EMZ 0 trỏ vào nhau; bounce link-top thì hết', () => {
  const s = scenario({ p0: { mmz: [null, { id: 'link-top' }], emz: [{ id: 'seen-9-gio' }] } });
  const [a, b] = [uid(s, 0, 'mmz', 1), uid(s, 0, 'emz', 0)];
  expect(coLinked(s, a, b)).toBe(true);
  expect(isLinked(s, a)).toBe(true);
  expect(isLinked(s, b)).toBe(true);
  moveCard(s, a, 'hand');
  expect(coLinked(s, a, b)).toBe(false);
  expect(isLinked(s, b)).toBe(false);
});

test('bounce quái Link trỏ tới MMZ 2: không còn ô liên kết; gone tính như đã rời sân', () => {
  const s = scenario({ p0: { emz: [null, { id: 'rep-tin-nhan' }] } });
  const l = uid(s, 0, 'emz', 1);
  expect(extraZones(s, 0, { arrowsOnly: true })).toEqual([2, 4]); // đã giữ EMZ nên không có ô EMZ
  expect(extraZones(s, 0, { arrowsOnly: true, gone: [l] })).not.toContain(2);
  expect(extraZones(s, 0, { arrowsOnly: true, gone: [l] })).toEqual([5, 6]);
  moveCard(s, l, 'hand');
  expect(linkedMmz(s, 0)).not.toContain(2);
  expect(extraZones(s, 0, { arrowsOnly: true })).toEqual([5, 6]);
});

test('extraZones arrowsOnly false: mọi MMZ trống (Fusion/Synchro/Xyz không bị ràng buộc)', () => {
  const s = scenario({ p0: { mmz: [{ id: 'ai-hoi-q' }] } });
  expect(extraZones(s, 0, { arrowsOnly: false })).toEqual([1, 2, 3, 4, 5, 6]);
});

test('khong-ai-hoi của P0 ở EMZ 0 khoá MMZ 4, 2 của P1; bounce hoặc vô hiệu thì hết khoá', () => {
  let s = scenario({ turnPlayer: 1, p0: { emz: [{ id: 'khong-ai-hoi' }] },
    p1: { hand: ['ai-hoi-q', 'ai-hoi-q', 'ai-hoi-q'], mmz: [null, { id: 'ai-hoi-q' }, { id: 'ai-hoi-q' }] } });
  const k = uid(s, 0, 'emz', 0);
  const kept = uid(s, 1, 'mmz', 2);
  expect(sorted(lockedMmz(s, 1))).toEqual([2, 4]);
  expect(lockedMmz(s, 0)).toEqual([]);
  expect(freeSummonZones(s, 1, true).map(z => z.index + (z.zone === 'emz' ? 5 : 0))).toEqual([0, 3, 6]);
  expect(() => moveCard(structuredClone(s), uid(s, 1, 'hand', 1), 'mmz', { index: 4 })).toThrow();
  // Triệu hồi thường chỉ vào ô không bị khoá: ô 0, rồi ô 3, rồi hết chỗ dù ô 4 trống.
  const [h0, h1] = [uid(s, 1, 'hand', 0), uid(s, 1, 'hand', 1)];
  s = applyAction(s, 1, { type: 'normalSummon', uid: h0, tributes: [] }).state;
  expect(s.players[1].mmz.indexOf(h0)).toBe(0);
  s.players[1].normalSummonUsed = false;
  s = applyAction(s, 1, { type: 'normalSummon', uid: h1, tributes: [] }).state;
  expect(s.players[1].mmz.indexOf(h1)).toBe(3);
  expect(s.players[1].mmz[2]).toBe(kept); // quái đã ở ô bị khoá vẫn ở đó
  s.players[1].normalSummonUsed = false;
  expect(s.players[1].mmz[4]).toBeNull();
  expect(legalActions(s, 1).some(a => a.type === 'normalSummon')).toBe(false);
  // Vô hiệu → hết khoá.
  s.cards[k].negatedUntilTurn = s.turn;
  expect(lockedMmz(s, 1)).toEqual([]);
  s.cards[k].negatedUntilTurn = null;
  expect(sorted(lockedMmz(s, 1))).toEqual([2, 4]);
  moveCard(s, k, 'hand');
  expect(lockedMmz(s, 1)).toEqual([]);
  expect(freeSummonZones(s, 1, true).map(z => z.index + (z.zone === 'emz' ? 5 : 0))).toEqual([4, 5, 6]);
});

test('khoá ô áp cho token và Triệu hồi đặc biệt bằng hiệu ứng', () => {
  const s = scenario({ p0: { emz: [{ id: 'khong-ai-hoi' }] }, p1: { mmz: [{ id: 'ai-hoi-q' }, { id: 'ai-hoi-q' }, null, { id: 'ai-hoi-q' }], gy: ['ai-hoi-q'] } });
  runAction(s, ctx(s, uid(s, 1, 'mmz', 0), 1), { type: 'summonToken', token: { name: 'T', level: 1, atk: 0, def: 0 }, count: 2, side: 'self' });
  expect(s.players[1].mmz[2]).toBeNull();
  expect(s.players[1].mmz[4]).toBeNull();
  const g = uid(s, 1, 'gy', 0);
  runAction(s, ctx(s, g, 1, g), { type: 'specialSummon', target: { select: 'chosen' } });
  expect(s.cards[g].zone).toBe('gy');
});

test('quái Link không đổi thế: không có action changePosition, hiệu ứng changePosition bỏ qua', () => {
  const s = scenario({ turn: 3, p0: { mmz: [{ id: 'link-top' }, { id: 'ai-hoi-q' }] } });
  const [l, m] = [uid(s, 0, 'mmz', 0), uid(s, 0, 'mmz', 1)];
  expect(legalActions(s, 0)).toContainEqual({ type: 'changePosition', uid: m });
  expect(legalActions(s, 0)).not.toContainEqual({ type: 'changePosition', uid: l });
  runAction(s, ctx(s, m, 0, l, m), { type: 'changePosition', target: { select: 'chosen', count: 2 } });
  expect(s.cards[l].position).toBe('atk');
  expect(s.cards[m].position).toBe('def');
});

// Hồi quy review cuối nhánh: Link không có DEF, luôn thế công; Triệu hồi đặc biệt từ Extra Deck đi qua extraZones.
test('swapStats bỏ qua quái Link (không có DEF)', () => {
  const s = scenario({ p1: { mmz: [{ id: 'khong-ai-hoi' }, { id: 'quay-xe' }] } });
  const [l, m] = [uid(s, 1, 'mmz', 0), uid(s, 1, 'mmz', 1)];
  runAction(s, ctx(s, 999, 0, l, m), { type: 'swapStats', duration: 'turn', target: { select: 'chosen' } });
  expect(s.cards[l].mods).toEqual([]);
  expect(s.cards[m].mods.length).toBe(2);
});

test('specialSummon thế thủ hồi sinh quái Link: vẫn vào thế công', () => {
  const s = scenario({ p0: { gy: ['rep-tin-nhan'] } });
  const u = uid(s, 0, 'gy');
  s.cards[u].properlySummoned = true;
  runAction(s, ctx(s, 999, 0, u), { type: 'specialSummon', position: 'def', target: { select: 'chosen' } });
  expect(s.cards[u]).toMatchObject({ zone: 'mmz', position: 'atk' });
});

test('specialSummon Pendulum ngửa từ Extra Deck: vào EMZ hoặc ô được trỏ tới, không vào MMZ tuỳ ý', () => {
  let s = scenario({ p0: { extraFaceUp: ['quay-xe'] } });
  let u = uid(s, 0, 'extra');
  runAction(s, ctx(s, 999, 0, u), { type: 'specialSummon', target: { select: 'chosen' } });
  expect(s.cards[u].zone).toBe('emz');
  // Đã giữ EMZ (seen-9-gio ở EMZ 0 trỏ MMZ 1): chỉ vào MMZ 1, không vào MMZ 0.
  s = scenario({ p0: { emz: [{ id: 'seen-9-gio' }], extraFaceUp: ['quay-xe'] } });
  u = uid(s, 0, 'extra');
  runAction(s, ctx(s, 999, 0, u), { type: 'specialSummon', target: { select: 'chosen' } });
  expect(s.players[0].mmz.indexOf(u)).toBe(1);
  // MMZ 1 đã có quái: không còn ô hợp lệ, lá ở lại Extra Deck.
  s = scenario({ p0: { emz: [{ id: 'seen-9-gio' }], mmz: [null, { id: 'quay-xe' }], extraFaceUp: ['quay-xe'] } });
  u = uid(s, 0, 'extra');
  runAction(s, ctx(s, 999, 0, u), { type: 'specialSummon', target: { select: 'chosen' } });
  expect(s.cards[u].zone).toBe('extra');
});
