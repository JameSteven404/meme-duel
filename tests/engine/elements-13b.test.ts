import type { CardDef, Element } from '../../src/cards/schema';
import { applyElement, applyEndPhaseBurns } from '../../src/engine/elements';
import { hasStatic } from '../../src/engine/continuous';
import { replaceDestruction } from '../../src/engine/effects/counters';
import { runAction } from '../../src/engine/effects/actions';
import { viewFor } from '../../src/engine/view';
import { moveCard } from '../../src/engine/zones';
import { scenario, uid } from '../helpers/scenario';
import { activate, passAll, pick, RULE_CARDS } from '../rules/_util';

const elemental = (element: Element): CardDef => ({
  id: element, name: element, element, kind: 'monster', monsterType: 'effect', level: 4,
  atk: 1400, def: 1000, tags: [], effects: [],
});

test('elemental freeze lasts through the marked monster controller’s next turn', () => {
  const s = scenario({ db: [elemental('cryo'), elemental('hydro')], turn: 2,
    p0: { mmz: [{ id: 'cryo' }] }, p1: { mmz: [{ id: 'hydro' }] } });
  const source = uid(s, 0, 'mmz'), target = uid(s, 1, 'mmz');
  s.cards[target].elementMark = 'hydro';
  expect(applyElement(s, source, target)).toContainEqual(expect.objectContaining({ reaction: 'freeze' }));
  expect(s.cards[target].elementMark).toBeUndefined();
  s.turn = 3;
  expect(hasStatic(s, target, 'cannotChangePosition')).toBe(true);
  expect(hasStatic(s, target, 'cannotAttack')).toBe(true);
  s.turn = 4;
  expect(hasStatic(s, target, 'cannotAttack')).toBe(false);
});

test('burning triggers at two end phases and bloom damages the owner when the token leaves', () => {
  const s = scenario({ db: [elemental('dendro'), elemental('pyro')], turn: 2,
    p0: { mmz: [{ id: 'dendro' }] }, p1: { mmz: [{ id: 'pyro' }] } });
  const source = uid(s, 0, 'mmz'), target = uid(s, 1, 'mmz');
  s.cards[target].elementMark = 'pyro';
  applyElement(s, source, target);
  applyEndPhaseBurns(s);
  expect(s.players[1].lp).toBe(7700);
  s.turn++;
  applyEndPhaseBurns(s);
  expect(s.players[1].lp).toBe(7400);
  s.turn++;
  applyEndPhaseBurns(s);
  expect(s.players[1].lp).toBe(7400);
  s.cards[target].elementMark = 'hydro';
  applyElement(s, source, target);
  const bloom = uid(s, 1, 'mmz', 1);
  expect(s.cards[bloom].token).toBe(true);
  expect(moveCard(s, bloom, 'gy')).toContainEqual(expect.objectContaining({ type: 'effectDamage', player: 1, amount: 500 }));
  expect(s.players[1].lp).toBe(6900);
});

test('crystallize blocks the next destruction regardless of whether it is by battle or effect', () => {
  const s = scenario({ db: [elemental('geo'), elemental('electro')],
    p0: { mmz: [{ id: 'geo' }] }, p1: { mmz: [{ id: 'electro' }] } });
  const source = uid(s, 0, 'mmz'), target = uid(s, 1, 'mmz');
  s.cards[target].elementMark = 'electro';
  applyElement(s, source, target);
  expect(s.players[0].lp).toBe(8500);
  expect(replaceDestruction(s, source)).toBe(true);
  const effect = runAction(s, { source: target, controller: 1, targets: [source], targetSeqs: [s.cards[source].moveSeq] }, { type: 'destroy' });
  expect(effect).toContainEqual(expect.objectContaining({ type: 'destroyed', card: source }));
});

test('a deck ordering prompt exposes the current order only to the player arranging it', () => {
  const sorter: CardDef = { id: 'sorter', name: 'Sorter', kind: 'spell', subtype: 'normal', tags: [],
    effects: [{ type: 'activate', actions: [{ type: 'reorderTop', count: 3 }] }] };
  let s = scenario({ db: [sorter, ...RULE_CARDS],
    p0: { hand: ['sorter'], deck: ['r-l5', 'r-l7', 'r-zero', 'r-ignition'] } });
  const [first, second, third, fourth] = s.players[0].deck;
  s = passAll(activate(s, 0, uid(s, 0, 'hand')));
  expect(viewFor(s, 0).choiceCards).toEqual({ [first]: 'r-l5', [second]: 'r-l7', [third]: 'r-zero' });
  expect(viewFor(s, 1).prompt?.options).toEqual([]);
  expect(viewFor(s, 1).choiceCards).toBeUndefined();
  s = passAll(pick(s, 0, third, first, second));
  expect(s.players[0].deck).toEqual([third, first, second, fourth]);
});
