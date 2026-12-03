import type { CardDef } from '../../src/cards/schema';
import { canActivate } from '../../src/engine/activate';
import { declareAttack } from '../../src/engine/battle';
import { fusionOptions } from '../../src/engine/fusion';
import { legalActions } from '../../src/engine/legal';
import { scenario, uid } from '../helpers/scenario';

const guard: CardDef = {
  id: 'guard', name: 'Quái thử', kind: 'monster', monsterType: 'effect', level: 4,
  atk: 1400, def: 1000, tags: ['required'],
  effects: [{ type: 'continuous', static: ['canAttackTwice', 'attackPreventsOpponentTraps'] }],
};

test('đòn thứ hai hợp lệ, đòn thứ ba bị chặn và đối thủ không lật Bẫy trong đòn đó', () => {
  const trap: CardDef = { id: 'trap', name: 'Bẫy thử', kind: 'trap', subtype: 'normal', tags: [],
    effects: [{ type: 'activate', when: { event: 'attackDeclared', by: 'opponent' }, actions: [{ type: 'negateAttack' }] }] };
  const s = scenario({ db: [guard, trap], turn: 2, phase: 'battle', p0: { mmz: [{ id: guard.id }] },
    p1: { stz: [{ id: trap.id, set: true, setTurn: 1 }] } });
  const attacker = uid(s, 0, 'mmz'), set = uid(s, 1, 'stz');
  s.battleStep = 'battle';
  s.cards[attacker].attacksThisTurn = 1;
  expect(legalActions(s, 0)).toContainEqual({ type: 'attack', attacker, target: null });
  s.eventsThisStep = declareAttack(s, 0, attacker, null);
  s.priority = 1;
  expect(canActivate(s, 1, set, 0)).toBe(false);
  s.attack = null;
  s.priority = null;
  expect(legalActions(s, 0)).not.toContainEqual({ type: 'attack', attacker, target: null });
});

test('Dung hợp theo hiệu ứng phải có ít nhất một nguyên liệu khớp bộ lọc bổ sung', () => {
  const filler: CardDef = { ...guard, id: 'filler', tags: [] };
  const fusion: CardDef = { ...guard, id: 'fusion', monsterType: 'fusion', level: 8,
    fusionMaterials: [{ count: 2, filter: {} }], tags: [], effects: [] };
  const s = scenario({ db: [guard, filler, fusion], p0: { extra: [fusion.id],
    mmz: [{ id: guard.id }, { id: filler.id }, { id: filler.id }] } });
  const a = uid(s, 0, 'mmz'), b = uid(s, 0, 'mmz', 1), c = uid(s, 0, 'mmz', 2);
  expect(fusionOptions(s, 0, { requiredMaterial: { tag: 'required' } })).toEqual([
    { monster: uid(s, 0, 'extra'), materialSets: [[a, b], [a, c]] },
  ]);
});
