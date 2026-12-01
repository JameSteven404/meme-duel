import { applyAction, IllegalActionError } from '../../src/engine/apply';
import { tributesNeeded } from '../../src/engine/summon';
import type { GameState, PlayerId } from '../../src/engine/types';
import { scenario, uid } from '../helpers/scenario';

const next = (s: GameState, p: PlayerId = s.turnPlayer) => applyAction(s, p, { type: 'nextPhase' }).state;

test('tributesNeeded: 1–4 sao 0, 5–6 sao 1, từ 7 sao 2', () => {
  expect([1, 4, 5, 6, 7, 12].map(tributesNeeded)).toEqual([0, 0, 1, 1, 2, 2]);
});

test('vo-tri Normal Summon ra thế công; lần thứ 2 trong lượt ném lỗi', () => {
  const s = scenario({ p0: { hand: ['vo-tri', 'vo-tri'] } });
  const [a, b] = s.players[0].hand;
  const r = applyAction(s, 0, { type: 'normalSummon', uid: a, tributes: [] });
  const c = r.state.cards[a];
  expect([c.zone, c.faceUp, c.position, c.summonedTurn]).toEqual(['mmz', true, 'atk', 1]);
  expect(r.state.players[0].mmz[0]).toBe(a);
  expect(r.events.map(e => e.type)).toEqual(expect.arrayContaining(['summoned', 'normalSummoned']));
  expect(() => applyAction(r.state, 0, { type: 'normalSummon', uid: b, tributes: [] })).toThrow(IllegalActionError);
  expect(() => applyAction(r.state, 0, { type: 'set', uid: b, tributes: [] })).toThrow(IllegalActionError);
});

test('chỉ người chơi lượt này, chỉ trong main1/main2, chỉ lá trên tay', () => {
  const s = scenario({ p0: { hand: ['vo-tri'] }, p1: { hand: ['vo-tri'] } });
  expect(() => applyAction(s, 1, { type: 'normalSummon', uid: s.players[1].hand[0], tributes: [] })).toThrow(IllegalActionError);
  const b = scenario({ turn: 2, phase: 'battle', p0: { hand: ['vo-tri'] } });
  expect(() => applyAction(b, 0, { type: 'normalSummon', uid: b.players[0].hand[0], tributes: [] })).toThrow(IllegalActionError);
  const m2 = scenario({ phase: 'main2', p0: { hand: ['vo-tri'] } });
  expect(applyAction(m2, 0, { type: 'normalSummon', uid: m2.players[0].hand[0], tributes: [] }).state.players[0].mmz[0]).not.toBeNull();
});

test('chan-luon (5 sao) không tế ném lỗi; tế 1 quái thì lá tế vào mộ và chan-luon lên sân', () => {
  const s = scenario({ p0: { hand: ['chan-luon'], mmz: [{ id: 'vo-tri' }] } });
  const h = s.players[0].hand[0];
  const t = uid(s, 0, 'mmz');
  expect(() => applyAction(s, 0, { type: 'normalSummon', uid: h, tributes: [] })).toThrow(IllegalActionError);
  const r = applyAction(s, 0, { type: 'normalSummon', uid: h, tributes: [t] });
  expect(r.state.cards[t].zone).toBe('gy');
  expect(r.state.players[0].gy).toContain(t);
  expect(r.state.cards[h].zone).toBe('mmz');
  expect(r.state.players[0].mmz).toContain(h);
});

test('không còn ô MMZ trống thì không triệu hồi được', () => {
  const s = scenario({ p0: { hand: ['vo-tri'], mmz: Array(5).fill({ id: 'vo-tri' }) } });
  expect(() => applyAction(s, 0, { type: 'normalSummon', uid: s.players[0].hand[0], tributes: [] })).toThrow(IllegalActionError);
});

test('Set nằm úp thế thủ; Flip Summon cùng lượt ném lỗi; lượt sau lật được và phát flipped', () => {
  let s = scenario({ p0: { hand: ['test-flip'], deck: ['vo-tri'] }, p1: { deck: ['vo-tri'], mmz: [{ id: 'vo-tri' }] } });
  const u = s.players[0].hand[0];
  s = applyAction(s, 0, { type: 'set', uid: u, tributes: [] }).state;
  expect([s.cards[u].zone, s.cards[u].faceUp, s.cards[u].position]).toEqual(['mmz', false, 'def']);
  expect(() => applyAction(s, 0, { type: 'flipSummon', uid: u })).toThrow(IllegalActionError);
  // sang lượt 2 (P1) rồi lượt 3 (P0)
  s = next(next(s));
  while (s.turn < 3) s = next(s);
  while (s.phase !== 'main1') s = next(s);
  const r = applyAction(s, 0, { type: 'flipSummon', uid: u });
  expect([r.state.cards[u].faceUp, r.state.cards[u].position]).toEqual([true, 'atk']);
  expect(r.events.map(e => e.type)).toContain('flipped');
  // flip là trigger bắt buộc: lên chain ngay và hỏi mục tiêu (Task 8).
  expect(r.state.chain).toMatchObject([{ uid: u, effectIndex: 0, controller: 0 }]);
  expect(r.state.prompt).toMatchObject({ kind: 'target', player: 0 });
  // đã lật thì không đổi thế được nữa trong lượt
  expect(() => applyAction(r.state, 0, { type: 'changePosition', uid: u })).toThrow(IllegalActionError);
});

test('đổi thế ngay lượt triệu hồi ném lỗi; lượt sau đổi được 1 lần; đã tấn công thì không đổi', () => {
  const s = scenario({ p0: { hand: ['vo-tri'] } });
  const u = s.players[0].hand[0];
  const r = applyAction(s, 0, { type: 'normalSummon', uid: u, tributes: [] }).state;
  expect(() => applyAction(r, 0, { type: 'changePosition', uid: u })).toThrow(IllegalActionError);

  const t = scenario({ turn: 3, p0: { mmz: [{ id: 'vo-tri', summonedTurn: 1 }] } });
  const m = uid(t, 0, 'mmz');
  const r2 = applyAction(t, 0, { type: 'changePosition', uid: m }).state;
  expect(r2.cards[m].position).toBe('def');
  expect(() => applyAction(r2, 0, { type: 'changePosition', uid: m })).toThrow(IllegalActionError);
  t.cards[m].attacksThisTurn = 1;
  expect(() => applyAction(t, 0, { type: 'changePosition', uid: m })).toThrow(IllegalActionError);
});
