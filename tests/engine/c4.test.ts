import type { ActionDef } from '../../src/cards/schema';
import { eventMatches } from '../../src/engine/activate';
import { applyAction } from '../../src/engine/apply';
import { canPayCounters, countersOn, setCounters } from '../../src/engine/effects/counters';
import { runAction, seqsOf } from '../../src/engine/effects/actions';
import { fusionOptions } from '../../src/engine/fusion';
import { legalActions } from '../../src/engine/legal';
import { scenario, uid } from '../helpers/scenario';

const plant: ActionDef = { type: 'addCounter', counter: 'c4', target: { select: 'chosen' } };

test('C4 nổ ngay ở mốc 3 trên lá úp và sự kiện phá giữ số C4 trước khi rời sân', () => {
  const s = scenario({ p0: { mmz: [{ id: 'vo-tri' }] }, p1: { mmz: [{ id: 'vo-tri', faceDown: true }] } });
  const source = uid(s, 0, 'mmz'), defender = uid(s, 1, 'mmz');
  const ctx = { source, controller: 0 as const, targets: [defender, source], targetSeqs: seqsOf(s, [defender, source]) };
  expect(runAction(s, ctx, { ...plant, amount: 2 })).toMatchObject([{ type: 'counterPlaced', card: defender, amount: 2 }]);
  expect(countersOn(s.cards[source], 'c4')).toBe(0);
  const events = runAction(s, ctx, plant);
  expect(events).toContainEqual(expect.objectContaining({ type: 'destroyed', card: defender, countersBefore: { c4: 3 } }));
  expect(s.players[1].gy).toContain(defender);
  expect(s.chain).toHaveLength(0);
});

test('người điều khiển gỡ C4 ở Pha Chính bằng 500 LP, mỗi lượt một lần', () => {
  const s = scenario({ p0: { mmz: [{ id: 'vo-tri', faceDown: true }, { id: 'vo-tri' }] } });
  const first = uid(s, 0, 'mmz'), second = uid(s, 0, 'mmz', 1);
  setCounters(s.cards[first], 2, 'c4');
  setCounters(s.cards[second], 1, 'c4');
  s.players[0].lp = 500;
  expect(legalActions(s, 0).some(a => a.type === 'activate')).toBe(false);
  s.players[0].lp = 501;
  expect(legalActions(s, 1)).toHaveLength(0);
  const defuse = legalActions(s, 0).find(a => a.type === 'activate' && a.uid === first);
  expect(defuse).toBeDefined();
  const { state, events } = applyAction(s, 0, defuse!);
  expect(state.players[0].lp).toBe(1);
  expect(countersOn(state.cards[first], 'c4')).toBe(0);
  expect(countersOn(state.cards[second], 'c4')).toBe(1);
  expect(state.chain).toHaveLength(0);
  expect(events.some(e => e.type === 'activated')).toBe(false);
  state.players[0].lp = 8000;
  expect(legalActions(state, 0).some(a => a.type === 'activate')).toBe(false);
  state.turn++;
  expect(legalActions(state, 0)).toContainEqual(expect.objectContaining({ type: 'activate', uid: second }));
});

test('C4 chống gỡ chỉ chặn hành động luật và hết hạn khi sang lượt', () => {
  const s = scenario({ turnPlayer: 1, p0: { mmz: [{ id: 'vo-tri' }] }, p1: { mmz: [{ id: 'vo-tri', faceDown: true }] } });
  const source = uid(s, 0, 'mmz'), defender = uid(s, 1, 'mmz');
  runAction(s, { source, controller: 0, targets: [defender], targetSeqs: seqsOf(s, [defender]) },
    { ...plant, count: 2, lockDefuse: true });
  expect(legalActions(s, 1).some(a => a.type === 'activate' && a.uid === defender)).toBe(false);
  s.turn++;
  expect(legalActions(s, 1)).toContainEqual(expect.objectContaining({ type: 'activate', uid: defender }));
  const cost: ActionDef = { type: 'removeCounter', counter: 'c4', side: 'opponent', count: 2, target: { select: 'all' } };
  expect(canPayCounters(s, 0, source, cost)).toBe(true);
  expect(runAction(s, { source, controller: 0, targets: [], targetSeqs: [], isCost: true }, cost))
    .toMatchObject([{ type: 'counterSpent', counter: 'c4', amount: 2, reason: 'cost' }]);
  expect(countersOn(s.cards[defender], 'c4')).toBe(0);
});

test('Dung hợp có thể giới hạn toàn bộ nguyên liệu ở quái úp trên sân', () => {
  const built = scenario({ p0: { mmz: [{ id: 'vo-tri', faceDown: true }, { id: 'vo-tri' }, { id: 'vo-tri', faceDown: true }] } });
  built.db.fusion = { id: 'fusion', name: 'Fusion', kind: 'monster', monsterType: 'fusion', atk: 2000, def: 1500,
    level: 5, effects: [], tags: [], fusionMaterials: [{ filter: { kind: 'monster' }, count: 2 }] };
  const s = scenario({ db: Object.values(built.db), p0: {
    mmz: [{ id: 'vo-tri', faceDown: true }, { id: 'vo-tri' }, { id: 'vo-tri', faceDown: true }], extra: ['fusion'],
  } });
  const [option] = fusionOptions(s, 0, { materialZones: ['mmz'], materialFilter: { faceUp: false } });
  const [first, faceUp, last] = s.players[0].mmz;
  expect(option.materialSets).toEqual([[first, last]]);
  expect(option.materialSets.flat()).not.toContain(faceUp);
});

test('phản hồi chi phí tháo nguyên liệu chỉ khớp mắt xích kích hoạt có chi phí tháo', () => {
  const built = scenario({ p0: { mmz: [{ id: 'vo-tri' }] }, p1: { mmz: [{ id: 'vo-tri' }] } });
  built.db.xyz = { id: 'xyz', name: 'Xyz', kind: 'monster', monsterType: 'xyz', rank: 4, atk: 2000, def: 1500,
    tags: [], xyzMaterials: { count: 2 }, effects: [
      { type: 'ignition', cost: [{ type: 'detachMaterial' }], actions: [{ type: 'draw' }] },
      { type: 'ignition', actions: [{ type: 'detachMaterial' }] },
    ] };
  let s = scenario({ db: Object.values(built.db), turnPlayer: 1, p0: { mmz: [{ id: 'vo-tri' }] },
    p1: { mmz: [{ id: 'xyz', overlay: ['vo-tri'] }] } });
  const source = uid(s, 0, 'mmz'), xyz = uid(s, 1, 'mmz');
  const pattern = { event: 'activated', by: 'opponent', linkAction: { types: ['detachMaterial'], from: 'cost' } } as const;
  const ev = { type: 'activated', player: 1, card: xyz } as const;
  const { state } = applyAction(s, 1, { type: 'activate', uid: xyz, effectIndex: 0 });
  expect(eventMatches(state, 0, source, pattern, ev)).toBe(true);
  s = applyAction(s, 1, { type: 'activate', uid: xyz, effectIndex: 1 }).state;
  expect(eventMatches(s, 0, source, pattern, ev)).toBe(false);
});
