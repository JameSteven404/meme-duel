import type { CardDef } from '../../src/cards/schema';
import { nomiLocked } from '../../src/engine/effects/filter';
import { legalActions } from '../../src/engine/legal';
import { scenario, uid } from '../helpers/scenario';
import { act, passAll, pick } from '../rules/_util';

const player: CardDef = {
  id: 'player', name: 'Cầu thủ', kind: 'monster', monsterType: 'normal', level: 5, atk: 1500, def: 1000, tags: ['sport'], effects: [],
};
const field: CardDef = {
  id: 'goal-field', name: 'Sân', kind: 'spell', subtype: 'field', tags: [], effects: [{ type: 'activate' },
    { type: 'trigger', when: { event: 'battleDamage', by: 'opponent', direct: true, card: { tag: 'sport' } },
      actions: [{ type: 'addCounter', counter: 'goal' }] }],
};

test('chỉ đòn trực tiếp gây sát thương mới đặt counter bàn thắng', () => {
  const opponent = { ...player, id: 'defender', atk: 1000, tags: [] };
  const duel = (blocked: boolean) => {
    const s = scenario({ db: [player, field, opponent], turn: 2, phase: 'battle',
      p0: { field: field.id, mmz: [{ id: player.id }] }, p1: { mmz: blocked ? [{ id: opponent.id }] : [] } });
    s.battleStep = 'battle';
    return passAll(act(s, 0, { type: 'attack', attacker: uid(s, 0, 'mmz'), target: s.players[1].mmz[0] }));
  };
  const direct = duel(false);
  const blocked = duel(true);
  expect(direct.cards[uid(direct, 0, 'field')].namedCounters?.goal).toBe(1);
  expect(blocked.cards[uid(blocked, 0, 'field')].namedCounters?.goal).toBeUndefined();
});

test('chỉ được chồng Xyz khi đủ counter và đúng hạng, giữ nguyên liệu có sẵn', () => {
  const rank4: CardDef = { id: 'rank-four', name: 'Hạng 4', kind: 'monster', monsterType: 'xyz',
    atk: 2000, def: 2000, rank: 4, xyzMaterials: { count: 2 }, tags: ['sport'], effects: [] };
  const rank5: CardDef = { ...rank4, id: 'rank-five', name: 'Hạng 5', rank: 5, xyzMaterials: { onlyAlt: true,
    alt: { onTopOf: { rank: 4, tag: 'sport' }, condition: { minCounters: { name: 'goal', min: 3 } } } } };
  let s = scenario({ db: [rank4, rank5, field, player], p0: { field: field.id, extra: [rank5.id],
    mmz: [{ id: rank4.id, overlay: [player.id] }, { id: player.id }, { id: player.id }] } });
  const pitch = uid(s, 0, 'field'), base = uid(s, 0, 'mmz'), boss = uid(s, 0, 'extra');
  const material = s.cards[base].overlay[0];
  const summon = { type: 'extraSummon', method: 'xyzAlt', uid: boss } as const;
  s.cards[pitch].namedCounters = { goal: 2 };
  expect(legalActions(s, 0)).not.toContainEqual(summon);
  s.cards[pitch].namedCounters.goal = 3;
  expect(legalActions(s, 0)).not.toContainEqual({ ...summon, method: 'xyz' });
  expect(legalActions(s, 0)).toContainEqual(summon);
  s = passAll(pick(act(s, 0, summon), 0, base));
  expect(s.cards[boss].overlay).toEqual([base, material]);
  expect(nomiLocked(s, boss)).toBe(true);
  expect(s.cards[pitch].namedCounters?.goal).toBe(3);
});
