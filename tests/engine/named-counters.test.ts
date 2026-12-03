import type { CardDef } from '../../src/cards/schema';
import { validateCard } from '../../src/cards/validate';
import { applyAction } from '../../src/engine/apply';
import { currentAtk } from '../../src/engine/continuous';
import { legalActions } from '../../src/engine/legal';
import { moveCard } from '../../src/engine/zones';
import { scenario, uid } from '../helpers/scenario';

const field: CardDef = {
  id: 'stream-field', name: 'Phép Sân thử', kind: 'spell', subtype: 'field', tags: [],
  effects: [
    { type: 'activate' },
    { type: 'trigger', when: { event: 'standby', by: 'self' }, actions: [{ type: 'addCounter', counter: 'stream', count: 2, max: 3 }] },
    { type: 'continuous', modifiers: [{ stat: 'atk', filter: { zone: 'mmz', side: 'self' },
      amount: { per: 'counters', counter: 'stream', value: 100, groupSize: 3, max: 100 } }] },
  ],
};
const spender: CardDef = {
  id: 'spender', name: 'Quái thử', kind: 'monster', monsterType: 'effect', level: 4, atk: 1500, def: 1000, tags: [],
  effects: [{ type: 'ignition', cost: [{ type: 'removeCounter', counter: 'stream', count: 3, target: { select: 'all', filter: { id: field.id } } }],
    actions: [{ type: 'heal', amount: 600 }] }],
};

test('counter có tên, trần và nhóm; chỉ tiêu counter đúng loại trên sân mình khi trả đủ chi phí', () => {
  for (const card of [field, spender]) expect(validateCard(card).ok).toBe(true);
  let s = scenario({ db: [field, spender], phase: 'draw', p0: { field: field.id, mmz: [{ id: spender.id }] }, p1: { field: field.id } });
  const own = uid(s, 0, 'field'), enemy = uid(s, 1, 'field'), monster = uid(s, 0, 'mmz');
  const activate = { type: 'activate', uid: monster, effectIndex: 0 } as const;
  s.cards[own].namedCounters = { stream: 2, money: 7 };
  s.cards[enemy].namedCounters = { stream: 8 };
  s.phase = 'main1';
  expect(legalActions(s, 0)).not.toContainEqual(activate);
  expect(currentAtk(s, monster)).toBe(1500);
  s.phase = 'draw';
  s = applyAction(s, 0, { type: 'nextPhase' }).state;
  s = applyAction(s, 1, { type: 'pass' }).state;
  expect(s.cards[own].namedCounters).toEqual({ stream: 3, money: 7 });
  expect(currentAtk(s, monster)).toBe(1600);
  s = applyAction(s, 0, { type: 'nextPhase' }).state;
  expect(legalActions(s, 0)).toContainEqual(activate);
  s = applyAction(s, 0, activate).state;
  expect(s.cards[own].namedCounters).toEqual({ stream: 0, money: 7 });
  expect(s.cards[enemy].namedCounters).toEqual({ stream: 8 });
  s = applyAction(s, 1, { type: 'pass' }).state;
  expect(s.players[0].lp).toBe(8600);
  expect(legalActions(s, 0)).not.toContainEqual(activate);
  moveCard(s, own, 'gy');
  expect(s.cards[own].namedCounters).toBeUndefined();
});
