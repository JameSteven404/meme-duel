import type { CardDef } from '../../src/cards/schema';
import { validateCard } from '../../src/cards/validate';
import { linkOptions } from '../../src/engine/linkSummon';
import { hasStatic } from '../../src/engine/continuous';
import { runAction } from '../../src/engine/effects/actions';
import { scenario, uid } from '../helpers/scenario';

const toy: CardDef = { id: 'bao-boi', name: 'Bảo bối', kind: 'spell', subtype: 'normal', tags: ['bao-boi'], effects: [{ type: 'activate' }] };
const link: CardDef = { id: 'sieu-link', name: 'Link', kind: 'monster', monsterType: 'link', atk: 800, tags: [],
  effects: [], linkRating: 1, linkArrows: ['bottom'], linkMaterials: { min: 1 } };
const ctx = { source: 0, controller: 0 as const, targets: [], targetSeqs: [] };

test('xem đúng đỉnh bộ và xử lý nhánh trượt mà không xáo cả bộ', () => {
  const spare = { ...toy, id: 'meme', tags: [] };
  const s = scenario({ db: [toy, spare], p0: { deck: ['meme', 'bao-boi'] } });
  const [other, wanted] = s.players[0].deck;
  const action = { type: 'sortTopCard', topFilter: { tag: 'bao-boi' }, topMiss: 'bottom' } as const;
  expect(validateCard({ ...toy, effects: [{ type: 'activate', actions: [action] }] }).ok).toBe(true);
  runAction(s, ctx, action);
  expect(s.players[0].deck).toEqual([wanted, other]);
  expect(s.players[0].hand).toEqual([]);
  runAction(s, ctx, action);
  expect(s.players[0].hand).toEqual([wanted]);
  expect(s.rng).toBe(s.seed);
});

test('Token Kẹo Con có tên, thuộc tính và trần, đồng thời không dùng được làm nguyên liệu Link', () => {
  const s = scenario({ db: [link], p0: { extra: [link.id] } });
  const action = { type: 'summonToken', count: 5, token: {
    id: 'token-keo', name: 'Kẹo', level: 1, atk: 0, def: 0, attribute: 'anh-sang', race: 'Fan',
    tags: ['ngot'], limitOnField: 3, cannotBeLinkMaterial: true,
  } } as const;
  runAction(s, ctx, { ...action, token: { ...action.token, tags: [...action.token.tags] } });
  expect(s.players[0].mmz.filter(Boolean)).toHaveLength(3);
  expect(s.cards[uid(s, 0, 'mmz')].tokenDef).toMatchObject({ id: 'token-keo', attribute: 'anh-sang', race: 'Fan' });
  expect(linkOptions(s, 0)).toEqual([]);
});

test('hiệu ứng tới hết lượt kế tiếp của đối thủ giữ qua lượt xen giữa', () => {
  const monster: CardDef = { id: 'duong-dua', name: 'Tay đua', kind: 'monster', monsterType: 'normal',
    level: 4, atk: 1600, def: 1000, tags: [], effects: [] };
  const s = scenario({ db: [monster], turn: 5, turnPlayer: 1, p1: { mmz: [{ id: monster.id }] } });
  const chosen = uid(s, 1, 'mmz');
  runAction(s, { ...ctx, targets: [chosen], targetSeqs: [0] },
    { type: 'grantStatic', static: 'cannotAttack', duration: 'nextOpponentTurn' });
  expect(hasStatic(s, chosen, 'cannotAttack')).toBe(true);
  s.turn = 7;
  expect(hasStatic(s, chosen, 'cannotAttack')).toBe(true);
  s.turn = 8;
  expect(hasStatic(s, chosen, 'cannotAttack')).toBe(false);
});
