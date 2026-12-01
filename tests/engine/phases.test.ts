import { applyAction, IllegalActionError } from '../../src/engine/apply';
import type { GameState, PlayerId } from '../../src/engine/types';
import { scenario, uid } from '../helpers/scenario';

const next = (s: GameState, p: PlayerId = s.turnPlayer) => applyAction(s, p, { type: 'nextPhase' }).state;

test('lượt 1: main1 → main2 bỏ qua battle; lượt 2 có battle', () => {
  let s = scenario({ p1: { deck: ['vo-tri'] } });
  s = next(s);
  expect(s.phase).toBe('main2');
  s = next(s); // end
  expect(s.phase).toBe('end');
  s = next(s); // sang lượt 2, draw
  expect([s.turn, s.turnPlayer, s.phase]).toEqual([2, 1, 'draw']);
  s = next(s); // standby
  s = next(s); // main1
  expect(s.phase).toBe('main1');
  s = next(s);
  expect(s.phase).toBe('battle');
});

test('sang lượt 2: P1 bốc 1 lá, normalSummonUsed reset; phát standby và endPhase', () => {
  let s = scenario({ phase: 'main2', p1: { deck: ['vo-tri', 'vo-tri'] } });
  s.players[1].normalSummonUsed = true;
  s.players[0].normalSummonUsed = true;
  const r1 = applyAction(s, 0, { type: 'nextPhase' });
  expect(r1.events.map(e => e.type)).toContain('endPhase');
  const r2 = applyAction(r1.state, 0, { type: 'nextPhase' });
  s = r2.state;
  expect(s.players[1].hand).toHaveLength(1);
  expect(s.players[1].deck).toHaveLength(1);
  expect(r2.events.map(e => e.type)).toContain('drew');
  expect(s.players[0].normalSummonUsed).toBe(false);
  expect(s.players[1].normalSummonUsed).toBe(false);
  const r3 = applyAction(s, 1, { type: 'nextPhase' });
  expect(r3.events.map(e => e.type)).toEqual(['standby']);
});

test('End Phase với 8 lá trên tay → prompt discard 2 lá; respond xong tay còn 6', () => {
  let s = scenario({ phase: 'end', p0: { hand: Array(8).fill('vo-tri') }, p1: { deck: ['vo-tri'] } });
  s = next(s);
  expect(s.phase).toBe('end');
  expect(s.prompt).toMatchObject({ kind: 'discard', player: 0, min: 2, max: 2 });
  expect(() => applyAction(s, 0, { type: 'nextPhase' })).toThrow(IllegalActionError);
  const p = s.prompt!;
  expect(() => applyAction(s, 0, { type: 'respond', promptId: p.id, choice: [p.options[0]] })).toThrow(IllegalActionError);
  s = applyAction(s, 0, { type: 'respond', promptId: p.id, choice: p.options.slice(0, 2) }).state;
  expect(s.players[0].hand).toHaveLength(6);
  expect(s.players[0].gy).toHaveLength(2);
  expect(s.prompt).toBeNull();
  expect([s.turn, s.turnPlayer]).toEqual([2, 1]);
});

test('mod +1000 untilTurn = turn hết hiệu lực khi sang lượt sau; mod vĩnh viễn giữ lại', () => {
  let s = scenario({ phase: 'end', p0: { mmz: [{ id: 'vo-tri' }] }, p1: { deck: ['vo-tri'] } });
  const u = uid(s, 0, 'mmz');
  s.cards[u].mods = [
    { stat: 'atk', value: 1000, mode: 'add', untilTurn: 1, source: u },
    { stat: 'def', value: 500, mode: 'add', untilTurn: null, source: u },
  ];
  s.cards[u].attacksThisTurn = 1;
  s = next(s);
  expect(s.cards[u].mods).toEqual([{ stat: 'def', value: 500, mode: 'add', untilTurn: null, source: u }]);
  expect(s.cards[u].attacksThisTurn).toBe(0);
});

test('sai người, action chưa hỗ trợ, hoặc đã có winner thì ném IllegalActionError; state gốc không đổi', () => {
  const s = scenario({});
  expect(() => applyAction(s, 1, { type: 'nextPhase' })).toThrow(IllegalActionError);
  expect(() => applyAction(s, 0, { type: 'pass' })).toThrow(IllegalActionError);
  next(s);
  expect(s.phase).toBe('main1');
  s.winner = 1;
  expect(() => applyAction(s, 0, { type: 'nextPhase' })).toThrow(IllegalActionError);
});

test('bốc từ bộ rỗng ở Draw Phase → thua', () => {
  const s = scenario({ phase: 'end' });
  expect(next(s).winner).toBe(0);
});
