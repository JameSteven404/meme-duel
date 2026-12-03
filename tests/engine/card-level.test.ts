import type { CardDef } from '../../src/cards/schema';
import { validateCard } from '../../src/cards/validate';
import { applyAction } from '../../src/engine/apply';
import { currentLevel } from '../../src/engine/continuous';
import { matches } from '../../src/engine/effects/filter';
import { legalActions } from '../../src/engine/legal';
import { scenario, uid } from '../helpers/scenario';
import { activate, passAll, pick } from '../rules/_util';

const monster = (id: string, level: number, extra: Partial<CardDef> = {}): CardDef => ({
  id, name: id, kind: 'monster', monsterType: 'effect', level, atk: 1000, def: 1000, tags: [], effects: [], ...extra,
});
const xyz = (id: string, tags: string[] = []): CardDef => ({
  id, name: id, kind: 'monster', monsterType: 'xyz', rank: 4, atk: 1800, def: 1200, tags,
  xyzMaterials: { count: 2 }, effects: [],
});
const levelSpell: CardDef = { id: 'set-level', name: 'Số sao', kind: 'spell', subtype: 'normal', tags: [], effects: [{
  type: 'activate', target: { select: 'chosen', filter: { side: 'self', zone: 'mmz', faceUp: true, levelMax: 3 } },
  actions: [{ type: 'setStat', changeLevel: true, amount: 4, duration: 'turn' }],
}] };

test('đổi Level trong lượt mở lựa chọn Xyz và cập nhật bộ lọc của hiệu ứng', () => {
  let s = scenario({ turn: 2, db: [monster('l2', 2), monster('l4', 4), xyz('r4'), levelSpell],
    p0: { mmz: [{ id: 'l2' }, { id: 'l4' }], hand: ['set-level'], extra: ['r4'] } });
  const [low, spell, host] = [uid(s, 0, 'mmz'), uid(s, 0, 'hand'), uid(s, 0, 'extra')];
  const summon = { type: 'extraSummon', method: 'xyz', uid: host };
  expect(validateCard(levelSpell).ok).toBe(true);
  expect(legalActions(s, 0)).not.toContainEqual(summon);
  s = passAll(pick(activate(s, 0, spell), 0, low));
  expect(currentLevel(s, low)).toBe(4);
  expect(matches(s, 0, low, { levelMin: 4 })).toBe(true);
  expect(legalActions(s, 0)).toContainEqual(summon);
  s.turn++;
  expect(currentLevel(s, low)).toBe(2);
  expect(legalActions(s, 0)).not.toContainEqual(summon);
});

test('Level duy trì chỉ tăng cho quái ngửa phù hợp và không ảnh hưởng quái miễn đổi Level', () => {
  const continuous: CardDef = { id: 'raise', name: 'Tăng sao', kind: 'spell', subtype: 'continuous', tags: [], effects: [{
    type: 'continuous', levelModifier: 1, target: { select: 'all', filter: { side: 'self', zone: 'mmz', kind: 'monster' } },
  }] };
  const s = scenario({ db: [continuous, monster('l3', 3), monster('immune', 3, { ignoresLevelChanges: true })],
    p0: { mmz: [{ id: 'l3' }, { id: 'immune' }, { id: 'l3', faceDown: true }], stz: [{ id: 'raise' }] } });
  const u = uid(s, 0, 'mmz'), protectedCard = uid(s, 0, 'mmz', 1), set = uid(s, 0, 'mmz', 2);
  expect([currentLevel(s, u), currentLevel(s, protectedCard), currentLevel(s, set)]).toEqual([4, 3, 3]);
  s.cards[uid(s, 0, 'stz')].negatedUntilTurn = s.turn;
  expect(currentLevel(s, u)).toBe(3);
});

test('nguyên liệu đếm đôi chỉ áp dụng cho Xyz khớp hệ quy định', () => {
  let s = scenario({ turn: 2, db: [monster('double', 4, { materialCountAs: 2, materialCountForTag: 'themed' }),
    xyz('themed', ['themed']), xyz('unrelated')],
    p0: { mmz: [{ id: 'double' }], extra: ['themed', 'unrelated'] } });
  const material = uid(s, 0, 'mmz'), good = uid(s, 0, 'extra'), bad = uid(s, 0, 'extra', 1);
  expect(legalActions(s, 0).filter(a => a.type === 'extraSummon')).toEqual([{ type: 'extraSummon', uid: good, method: 'xyz' }]);
  expect(() => applyAction(s, 0, { type: 'extraSummon', uid: bad, method: 'xyz' })).toThrow();
  s = applyAction(s, 0, { type: 'extraSummon', uid: good, method: 'xyz' }).state;
  s = pick(s, 0, material);
  s = passAll(pick(s, 0, 0));
  expect(s.cards[good].overlay).toEqual([material]);
});
