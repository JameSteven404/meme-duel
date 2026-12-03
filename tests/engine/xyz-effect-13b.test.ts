import type { CardDef } from '../../src/cards/schema';
import { hasStatic } from '../../src/engine/continuous';
import { legalActions } from '../../src/engine/legal';
import { scenario, uid } from '../helpers/scenario';
import { activate, passAll, pick } from '../rules/_util';

const idol: CardDef = { id: 'idol', name: 'Ca sĩ thử', kind: 'monster', monsterType: 'effect',
  level: 4, atk: 1500, def: 1000, tags: ['stage'], effects: [] };
const debut: CardDef = { id: 'debut', name: 'Ra mắt', kind: 'monster', monsterType: 'xyz',
  rank: 4, atk: 2200, def: 1900, tags: ['stage'], xyzMaterials: { count: 2 }, effects: [] };

test('hiệu ứng Xyz chồng đúng một hạng, giữ nguyên liệu và ghi nhận triệu hồi đúng cách', () => {
  const comeback: CardDef = { id: 'comeback', name: 'Comeback', kind: 'spell', subtype: 'normal', tags: [], effects: [{
    type: 'activate', target: { select: 'chosen', filter: { zone: 'mmz', side: 'self', monsterType: 'xyz' } },
    actions: [{ type: 'xyzSummon', xyz: { mode: 'rankUp', filter: { tag: 'stage' }, cannotAttack: true } }],
  }] };
  const award: CardDef = { ...debut, id: 'award', rank: 5,
    xyzMaterials: { onlyAlt: true, alt: { spell: comeback.id, onTopOf: { id: debut.id } } } };
  const wrong: CardDef = { ...debut, id: 'wrong', rank: 6 };
  let s = scenario({ db: [idol, comeback, debut, award, wrong], p0: {
    hand: [comeback.id], extra: [award.id, wrong.id], mmz: [{ id: debut.id, overlay: [idol.id] }],
  } });
  const boss = uid(s, 0, 'extra'), host = uid(s, 0, 'mmz'), material = s.cards[host].overlay[0];
  expect(legalActions(s, 0)).not.toContainEqual({ type: 'extraSummon', uid: boss, method: 'xyzAlt' });
  s = passAll(pick(activate(s, 0, uid(s, 0, 'hand')), 0, host));
  expect(s.prompt).toMatchObject({ kind: 'target', options: [boss] });
  s = passAll(pick(s, 0, boss));
  expect(s.players[0].mmz[0]).toBe(boss);
  expect(s.cards[boss].properlySummoned).toBe(true);
  expect(s.cards[boss].overlay).toEqual([host, material]);
  expect(hasStatic(s, boss, 'cannotAttack')).toBe(true);
});

test('hiệu ứng Xyz dùng hai quái trên tay, chọn quái Extra và ô qua các prompt', () => {
  const spell: CardDef = { id: 'showcase', name: 'Showcase', kind: 'spell', subtype: 'normal', tags: [], effects: [{
    type: 'activate', actions: [{ type: 'xyzSummon', xyz: { mode: 'hand', filter: { rank: 4 }, materialFilter: { tag: 'stage' } } }],
  }] };
  const outsider = { ...idol, id: 'outsider', tags: [] };
  let s = scenario({ db: [idol, outsider, debut, spell], p0: {
    hand: [spell.id, idol.id, idol.id, outsider.id], extra: [debut.id],
  } });
  const [source, a, b, other] = s.players[0].hand, boss = uid(s, 0, 'extra');
  s = passAll(activate(s, 0, source));
  s = pick(s, 0, boss);
  expect(s.prompt).toMatchObject({ kind: 'materials', options: [a, b], min: 2, max: 2 });
  s = passAll(pick(pick(s, 0, a, b), 0, 0));
  expect(s.cards[boss].overlay).toEqual([a, b]);
  expect(s.cards[other].zone).toBe('hand');
});

test('gắn đỉnh bộ vào Xyz được chọn và tháo hết nguyên liệu của nó', () => {
  const target = { select: 'chosen' as const, filter: { zone: 'mmz' as const, monsterType: 'xyz' as const } };
  const attach: CardDef = { id: 'stack', name: 'Gắn', kind: 'spell', subtype: 'normal', tags: [],
    effects: [{ type: 'activate', target, actions: [{ type: 'attachMaterial', attachment: { topDeck: true } }] }] };
  const detach: CardDef = { id: 'unstack', name: 'Tháo', kind: 'spell', subtype: 'normal', tags: [],
    effects: [{ type: 'activate', target, actions: [{ type: 'detachMaterial', detachAllFromTargets: true }] }] };
  let s = scenario({ db: [idol, debut, attach, detach], p0: {
    mmz: [{ id: debut.id, overlay: [idol.id] }], hand: [attach.id, detach.id], deck: [idol.id, idol.id],
  } });
  const [stack, unstack] = s.players[0].hand, [top, bottom] = s.players[0].deck, host = uid(s, 0, 'mmz');
  const original = s.cards[host].overlay[0];
  s = passAll(pick(activate(s, 0, stack), 0, host));
  expect(s.cards[host].overlay).toEqual([original, top]);
  expect(s.players[0].deck).toEqual([bottom]);
  s = passAll(pick(activate(s, 0, unstack), 0, host));
  expect(s.cards[host].overlay).toEqual([]);
  expect([original, top].map(u => s.cards[u].zone)).toEqual(['gy', 'gy']);
});

test('Xyz bằng hiệu ứng dùng bộ nguyên liệu trên sân và nhận đúng lá từ mộ đối thủ', () => {
  const spell: CardDef = { id: 'field-xyz', name: 'Xyz trên sân', kind: 'spell', subtype: 'normal', tags: [], effects: [{
    type: 'activate', actions: [
      { type: 'xyzSummon', xyz: { mode: 'field', filter: { id: debut.id } } },
      { type: 'attachMaterial', attachment: { fromSummoned: true }, chooseOnResolve: true,
        target: { select: 'chosen', filter: { zone: 'gy', side: 'opponent' } } },
    ],
  }] };
  let s = scenario({ db: [idol, debut, spell], p0: {
    hand: [spell.id], extra: [debut.id], mmz: [{ id: idol.id }, { id: idol.id }],
  }, p1: { gy: [idol.id] } });
  const boss = uid(s, 0, 'extra'), a = uid(s, 0, 'mmz'), b = uid(s, 0, 'mmz', 1), data = uid(s, 1, 'gy');
  s = passAll(activate(s, 0, uid(s, 0, 'hand')));
  s = pick(s, 0, boss);
  expect(s.prompt).toMatchObject({ kind: 'materials', context: { sets: [[a, b]] } });
  s = pick(pick(s, 0, a, b), 0, 0);
  expect(s.prompt).toMatchObject({ kind: 'target', options: [data] });
  s = passAll(pick(s, 0, data));
  expect(s.cards[boss].overlay).toEqual([a, b, data]);
  expect(s.cards[data].owner).toBe(1);
});
