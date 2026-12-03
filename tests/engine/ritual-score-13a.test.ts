import type { CardDef } from '../../src/cards/schema';
import { validateCard } from '../../src/cards/validate';
import { ritualOptions } from '../../src/engine';
import { countersOn, setCounters } from '../../src/engine/effects/counters';
import { scenario, uid } from '../helpers/scenario';
import { activate, passAll, pick } from '../rules/_util';

const score = 'test-points';
const name = 'ritual-of-test-points';
const recipe = { levelMode: 'atLeast', credits: { name: score, side: 'opponent', perLevel: 2, maxHalf: true } } as const;
const make = (id: string, level: number): CardDef => ({
  id, name: id, level, kind: 'monster', monsterType: 'effect', atk: 500, def: 500, tags: [], effects: [],
});
const power: CardDef = { ...make('test-point-ritual-monster', 8), monsterType: 'ritual', ritualSpell: name };
const spell: CardDef = {
  id: name, name, kind: 'spell', subtype: 'ritual', tags: [],
  effects: [{ type: 'activate', actions: [{ type: 'ritualSummon', ritual: recipe }] }],
};
const v3 = make('test-point-donor-3', 3);
const v4 = make('test-point-donor-4', 4);
const db = [power, spell, v3, v4];

test('Nghi lễ chỉ đổi counter của đối thủ theo tỉ lệ và tối đa nửa số sao', () => {
  let s = scenario({ db, p0: { hand: [spell.id, power.id, v4.id, v3.id], mmz: [{ id: v3.id }] },
    p1: { mmz: [{ id: v4.id }] } });
  const [ritual, monster, material, undersized] = s.players[0].hand;
  const [own, other] = [uid(s, 0, 'mmz'), uid(s, 1, 'mmz')];
  setCounters(s.cards[own], 10, score);
  setCounters(s.cards[other], 10, score);
  expect(validateCard(spell).ok).toBe(true);
  const option = ritualOptions(s, 0, recipe, name).find(o => o.monster === monster);
  expect(option?.tributeSets).toContainEqual([material]);
  expect(option?.tributeSets).not.toContainEqual([undersized]);
  s = passAll(activate(s, 0, ritual));
  s = pick(s, 0, monster);
  s = pick(s, 0, material);
  s = passAll(pick(s, 0, s.prompt!.options[0]));
  expect(s.cards[monster].ritualSummonedTurn).toBe(1);
  expect(countersOn(s.cards[other], score)).toBe(2);
  expect(countersOn(s.cards[own], score)).toBe(10);
});
