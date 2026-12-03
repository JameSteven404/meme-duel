import type { CardDef } from '../../src/cards/schema';
import { damageCalc } from '../../src/engine/battle';
import { currentAtk } from '../../src/engine/continuous';
import { matches } from '../../src/engine/effects/filter';
import { ritualOptions } from '../../src/engine/ritual';
import { scenario, uid } from '../helpers/scenario';
import { activate, passAll, pick } from '../rules/_util';

const ember: CardDef = {
  id: 'ember', name: 'Lửa', kind: 'monster', monsterType: 'normal', level: 1, atk: 1000, def: 1000,
  attribute: 'fire', tags: ['pokemon'], effects: [],
};
const clay: CardDef = { ...ember, id: 'clay', attribute: 'earth', atk: 1800, level: 7, tags: [] };
const evolution: CardDef = { ...ember, id: 'evolution', level: 7, monsterType: 'ritual', ritualSpell: 'evolve',
  ritualMaterial: { id: ember.id } };

test('Nghi lễ có thể bắt buộc đúng vật tế và bỏ qua chênh lệch số sao', () => {
  const s = scenario({ db: [ember, clay, evolution], p0: { hand: [evolution.id, clay.id, ember.id] } });
  expect(ritualOptions(s, 0, { levelMode: 'atLeast' }, 'evolve')).toEqual([
    { monster: uid(s, 0, 'hand'), tributeSets: [[uid(s, 0, 'hand', 2)]] },
  ]);
});

test('khắc hệ chỉ tăng ATK trong phép tính sát thương, áp dụng cả khi đối thủ không phải Pokémon', () => {
  const s = scenario({ db: [ember, clay], p0: { mmz: [{ id: ember.id }] }, p1: { mmz: [{ id: clay.id }] } });
  const attacker = uid(s, 0, 'mmz'), target = uid(s, 1, 'mmz');
  s.attack = { attacker, target, defenders: 1 };
  expect(damageCalc(s)).toEqual([{ type: 'battleDamage', player: 1, card: attacker, amount: 200 }]);
  expect(currentAtk(s, attacker)).toBe(1000);
});

test('đối thủ có thể gửi 1 lá để thoát; nếu bỏ qua, quái đổi bên và nhận tag', () => {
  const capture: CardDef = { id: 'catch', name: 'Bắt', kind: 'spell', subtype: 'normal', tags: [], effects: [{
    type: 'activate', target: { select: 'chosen', filter: { side: 'opponent', zone: 'mmz' } },
    actions: [{ type: 'takeControl', control: { grantTag: 'pokemon', allowEscape: true } }],
  }] };
  let s = scenario({ db: [clay, capture], p0: { hand: [capture.id] }, p1: { hand: [clay.id], mmz: [{ id: clay.id }] } });
  const victim = uid(s, 1, 'mmz'), payment = uid(s, 1, 'hand');
  s = passAll(pick(activate(s, 0, uid(s, 0, 'hand')), 0, victim));
  expect(s.prompt).toMatchObject({ kind: 'discard', player: 1, min: 0, options: [payment] });
  const escaped = passAll(pick(s, 1, payment));
  expect(escaped.cards[victim].controller).toBe(1);
  expect(escaped.cards[payment].zone).toBe('gy');
  const captured = passAll(pick(s, 1));
  expect(captured.cards[victim].controller).toBe(0);
  expect(matches(captured, 0, victim, { tag: 'pokemon', controlledByEffect: capture.id })).toBe(true);
});
