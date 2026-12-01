import { applyAction } from '../../src/engine/apply';
import { legalActions } from '../../src/engine/legal';
import { scenario } from '../helpers/scenario';

test('main1 có vo-tri trên tay thì có normalSummon; ở battle thì không', () => {
  const s = scenario({ p0: { hand: ['vo-tri'] } });
  const u = s.players[0].hand[0];
  expect(legalActions(s, 0)).toContainEqual({ type: 'normalSummon', uid: u, tributes: [] });
  expect(legalActions(s, 0)).toContainEqual({ type: 'nextPhase' });
  expect(legalActions(s, 1)).toEqual([]);
  const b = scenario({ turn: 2, phase: 'battle', p0: { hand: ['vo-tri'] } });
  b.battleStep = 'start';
  expect(legalActions(b, 0).some(a => a.type === 'normalSummon')).toBe(false);
});

test('có prompt thì người không được hỏi nhận mảng rỗng; người được hỏi chỉ có respond', () => {
  const s = scenario({ p0: { hand: ['khau-nghiep'] }, p1: { stz: [{ id: 'ai-hoi-trap', set: true, setTurn: 0 }] } });
  const r = applyAction(s, 0, { type: 'activate', uid: s.players[0].hand[0], effectIndex: 0 }).state;
  expect(r.prompt?.player).toBe(1);
  expect(legalActions(r, 0)).toEqual([]);
  const acts = legalActions(r, 1);
  expect(acts).toContainEqual({ type: 'pass' });
  expect(acts).toContainEqual({ type: 'activate', uid: r.players[1].stz[0], effectIndex: 0 });
});

test('prompt chọn nhiều lá: liệt kê tổ hợp theo thứ tự uid, cắt ở 50', () => {
  const s = scenario({ p0: { hand: Array(10).fill('vo-tri') } });
  const hand = s.players[0].hand;
  s.prompt = { id: 999, player: 0, kind: 'discard', options: [...hand].reverse(), min: 3, max: 3 };
  const acts = legalActions(s, 0);
  expect(acts).toHaveLength(50); // C(10,3) = 120
  expect(acts[0]).toEqual({ type: 'respond', promptId: 999, choice: hand.slice(0, 3) });
});

test('úp Phép/Bẫy là hành động của Pha Chính; apply chặn action không có trong legalActions', () => {
  const s = scenario({ p0: { hand: ['ai-muon'] } });
  const u = s.players[0].hand[0];
  expect(legalActions(s, 0)).toContainEqual({ type: 'setSpellTrap', uid: u });
  const r = applyAction(s, 0, { type: 'setSpellTrap', uid: u }).state;
  expect([r.cards[u].zone, r.cards[u].faceUp, r.cards[u].setTurn]).toEqual(['stz', false, 1]);
  expect(() => applyAction(s, 1, { type: 'setSpellTrap', uid: u })).toThrow();
});
