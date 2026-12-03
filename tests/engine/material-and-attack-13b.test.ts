import type { CardDef } from '../../src/cards/schema';
import { currentAtk } from '../../src/engine/continuous';
import { runAction } from '../../src/engine/effects/actions';
import { xyzOptions } from '../../src/engine/xyz';
import { scenario, uid } from '../helpers/scenario';
import { RULE_CARDS } from '../rules/_util';

test('an Xyz-only token is offered only for an Xyz whose tags match its rule', () => {
  const xyz = (id: string, tag: string): CardDef => ({
    id, name: id, tags: [tag], kind: 'monster', monsterType: 'xyz', rank: 4, atk: 2000, def: 1000,
    xyzMaterials: { count: 2 }, effects: [],
  });
  const s = scenario({ db: [xyz('permitted', 'allowed'), xyz('blocked', 'other'), ...RULE_CARDS], turn: 2,
    p0: { mmz: [{ id: 'r-zero' }], extra: ['permitted', 'blocked'] } });
  const source = uid(s, 0, 'mmz');
  const ctx = { source, controller: 0 as const, targets: [], targetSeqs: [] };
  runAction(s, ctx, { type: 'summonToken', token: { name: 'Material token', level: 4, atk: 0, def: 0,
    xyzMaterialOnlyFor: { tag: 'allowed' } } });
  expect(xyzOptions(s, 0).map(o => o.monster)).toEqual([uid(s, 0, 'extra')]);
});

test('negating an attack removes its temporary ATK modifiers before the next attack', () => {
  const s = scenario({ db: RULE_CARDS, turn: 2, phase: 'battle', p0: { mmz: [{ id: 'r-l5' }] } });
  const attacker = uid(s, 0, 'mmz');
  const ctx = { source: attacker, controller: 0 as const, targets: [attacker], targetSeqs: [s.cards[attacker].moveSeq] };
  s.attack = { attacker, target: null, defenders: 0 };
  runAction(s, ctx, { type: 'changeStat', amount: 600, duration: 'attack' });
  expect(currentAtk(s, attacker)).toBe(2600);
  runAction(s, ctx, { type: 'negateAttack' });
  s.attack = { attacker, target: null, defenders: 0 };
  expect(currentAtk(s, attacker)).toBe(2000);
});
