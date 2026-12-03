import type { CardDef } from '../../src/cards/schema';
import { legalActions } from '../../src/engine/legal';
import { scenario, uid } from '../helpers/scenario';
import { act, activate, next, passAll, RULE_CARDS } from '../rules/_util';

test('a token can forbid direct attacks until a continuous permission applies', () => {
  const maker: CardDef = {
    id: 'token-rule', name: 'Token rule', kind: 'spell', subtype: 'normal', tags: [],
    effects: [{ type: 'activate', actions: [{ type: 'summonToken', token: {
      id: 'restricted-token', name: 'Token', level: 1, atk: 100, def: 100, noDirectAttackByDefault: true,
    } }] }],
  };
  const permit: CardDef = {
    id: 'permit', name: 'Permit', kind: 'spell', subtype: 'continuous', tags: [],
    effects: [{ type: 'activate' }, { type: 'continuous', static: ['canAttackDirectly'],
      target: { select: 'all', filter: { zone: 'mmz', side: 'self', id: 'restricted-token' } } }],
  };
  const play = (permitAttack: boolean) => {
    let s = scenario({ db: [maker, permit], turn: 2,
      p0: { hand: [maker.id, ...(permitAttack ? [permit.id] : [])] } });
    s = passAll(activate(s, 0, uid(s, 0, 'hand')));
    if (permitAttack) s = passAll(activate(s, 0, uid(s, 0, 'hand')));
    s = passAll(next(s));
    return legalActions(s, 0).some(a => a.type === 'attack' && a.target === null);
  };
  expect(play(false)).toBe(false);
  expect(play(true)).toBe(true);
});

test('the attack declaration cap applies across all monsters on a side', () => {
  const limiter: CardDef = {
    id: 'limiter', name: 'Limiter', kind: 'spell', subtype: 'continuous', tags: [],
    effects: [{ type: 'continuous', static: ['limitOpponentAttacksToTwo'] }],
  };
  let s = scenario({ db: [...RULE_CARDS, limiter], turn: 2,
    p0: { mmz: [{ id: 'r-l5' }, { id: 'r-l5' }, { id: 'r-l5' }] }, p1: { stz: [{ id: 'limiter' }] } });
  s = passAll(next(s));
  for (const slot of [0, 1]) s = passAll(act(s, 0, { type: 'attack', attacker: uid(s, 0, 'mmz', slot), target: null }));
  expect(s.players[1].lp).toBe(4000);
  expect(legalActions(s, 0).some(a => a.type === 'attack')).toBe(false);
});
