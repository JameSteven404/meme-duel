import { canActivate } from '../../src/engine/activate';
import { applyAction } from '../../src/engine/apply';
import { runAction, seqsOf, type EffectCtx } from '../../src/engine/effects/actions';
import { candidates } from '../../src/engine/effects/filter';
import { newCard } from '../../src/engine/setup';
import type { Action, GameState, PlayerId } from '../../src/engine/types';
import { viewFor } from '../../src/engine/view';
import { freeSummonZones, moveCard } from '../../src/engine/zones';
import { scenario, uid } from '../helpers/scenario';

const act = (s: GameState, p: PlayerId, a: Action) => applyAction(s, p, a).state;
const ctx = (s: GameState, targets: number[]): EffectCtx => ({ source: targets[0], controller: 0, targets, targetSeqs: seqsOf(s, targets) });
const gyMonsters = { side: 'self', zone: 'gy', kind: 'monster' } as const;

test('quái Fusion trên sân bị bounce: về Extra Deck, úp mặt, mất properlySummoned', () => {
  const s = scenario({ p0: { mmz: [{ id: 'thi-max' }] } });
  const u = uid(s, 0, 'mmz');
  s.cards[u].properlySummoned = true;
  runAction(s, ctx(s, [u]), { type: 'bounce', target: { select: 'chosen' } });
  expect(s.players[0].extra).toEqual([u]);
  expect(s.players[0].hand).toEqual([]);
  expect(s.cards[u]).toMatchObject({ zone: 'extra', faceUp: false, properlySummoned: false });
});

test('moveCard: quái Extra Deck có đích tay/bộ bài thì vào Extra Deck; giữ properlySummoned khi vào mộ', () => {
  const s = scenario({ p0: { mmz: [{ id: 'thi-max' }, { id: 'hoi-sinh-sau-deadline' }] } });
  const [f, r] = [uid(s, 0, 'mmz', 0), uid(s, 0, 'mmz', 1)];
  s.cards[f].properlySummoned = s.cards[r].properlySummoned = true;
  moveCard(s, f, 'gy');
  expect(s.cards[f].properlySummoned).toBe(true);
  moveCard(s, f, 'deck');
  expect(s.cards[f]).toMatchObject({ zone: 'extra', faceUp: false, properlySummoned: false });
  expect(s.players[0].deck).toEqual([]);
  moveCard(s, r, 'hand'); // quái Ritual nằm trong Main Deck nên về tay bình thường
  expect(s.cards[r]).toMatchObject({ zone: 'hand', properlySummoned: false });
});

test('Fusion gửi thẳng từ Extra Deck vào mộ: Hồi sinh không chọn được (luật Nomi)', () => {
  const s = scenario({ turn: 2, p0: { extra: ['thi-max'], gy: ['hoi-sinh-sau-deadline'], stz: [{ id: 'hoi-sinh', set: true, setTurn: 1 }] } });
  const f = uid(s, 0, 'extra');
  runAction(s, ctx(s, [f]), { type: 'sendToGrave', target: { select: 'chosen' } });
  expect(s.cards[f].zone).toBe('gy');
  const trap = uid(s, 0, 'stz');
  expect(candidates(s, 0, gyMonsters, trap, true)).toEqual([]);
  expect(candidates(s, 0, gyMonsters, trap)).toContain(f); // lá khác (vd. loại bỏ) vẫn chọn được
  expect(canActivate(s, 0, trap, 0)).toBe(false);
  // runAction cũng bỏ qua dù được đưa mục tiêu thẳng
  expect(runAction(s, ctx(s, [f]), { type: 'specialSummon', target: { select: 'chosen' } })).toEqual([]);
  expect(s.cards[f].zone).toBe('gy');
});

test.each(['toang-toan-tap', 'tong-tai'])('luật Nomi áp dụng cho Synchro/Xyz (%s): chưa triệu hồi đúng cách thì không hồi sinh được', id => {
  const s = scenario({ p0: { extra: [id] } });
  const m = uid(s, 0, 'extra');
  runAction(s, ctx(s, [m]), { type: 'sendToGrave', target: { select: 'chosen' } });
  expect(s.cards[m].zone).toBe('gy');
  expect(candidates(s, 0, gyMonsters, undefined, true)).toEqual([]);
  expect(runAction(s, ctx(s, [m]), { type: 'specialSummon', target: { select: 'chosen' } })).toEqual([]);
  expect(s.cards[m].zone).toBe('gy');
  s.cards[m].properlySummoned = true;
  expect(candidates(s, 0, gyMonsters, undefined, true)).toEqual([m]);
});

test('Fusion đã triệu hồi đúng cách rồi bị phá: Hồi sinh hồi sinh được', () => {
  let s = scenario({ turn: 2, p0: { mmz: [{ id: 'thi-max' }], stz: [{ id: 'hoi-sinh', set: true, setTurn: 1 }] } });
  const f = uid(s, 0, 'mmz');
  s.cards[f].properlySummoned = true;
  runAction(s, ctx(s, [f]), { type: 'destroy', target: { select: 'chosen' } });
  expect(s.cards[f].zone).toBe('gy');
  s = act(s, 0, { type: 'activate', uid: uid(s, 0, 'stz'), effectIndex: 0 });
  expect(s.prompt).toMatchObject({ kind: 'target', options: [f] });
  s = act(s, 0, { type: 'respond', promptId: s.prompt!.id, choice: [f] });
  while (s.chain.length) s = act(s, s.priority!, { type: 'pass' });
  expect(s.cards[f]).toMatchObject({ zone: 'mmz', properlySummoned: true });
});

test('freeSummonZones: mỗi người chỉ giữ tối đa 1 EMZ', () => {
  const s = scenario({ p0: { mmz: [{ id: 'vo-tri' }] } });
  const empty = [1, 2, 3, 4].map(index => ({ zone: 'mmz', index }));
  expect(freeSummonZones(s, 0, true)).toEqual([...empty, { zone: 'emz', index: 0 }, { zone: 'emz', index: 1 }]);
  const f = newCard(s, 'thi-max', 0, 'emz', true);
  s.emz[0] = f;
  expect(freeSummonZones(s, 0, true)).toEqual(empty);
  expect(freeSummonZones(s, 1, true)).toContainEqual({ zone: 'emz', index: 1 });
  expect(freeSummonZones(s, 1, true)).not.toContainEqual({ zone: 'emz', index: 0 });
});

test('freeSummonZones: quái không từ Extra Deck (Ritual) chỉ vào MMZ', () => {
  const s = scenario({ p0: { mmz: [{ id: 'vo-tri' }] } });
  expect(freeSummonZones(s, 0, false)).toEqual([1, 2, 3, 4].map(index => ({ zone: 'mmz', index })));
});

test('viewFor: Extra Deck của đối thủ chỉ lộ số lá', () => {
  const s = scenario({ p0: { extra: ['thi-max', 'thi-mat-cuoi'] } });
  const opp = viewFor(s, 1);
  expect(JSON.stringify(opp)).not.toContain('thi-m');
  expect(opp.players[0].extra).toHaveLength(2);
  expect(JSON.stringify(viewFor(s, 0))).toContain('thi-max');
});
