import type { CardDef } from '../../src/cards/schema';
import { runAction } from '../../src/engine/effects/actions';
import { evalCondition } from '../../src/engine/effects/condition';
import { isLegal, legalActions } from '../../src/engine/legal';
import { scenario, uid } from '../helpers/scenario';
import { act, activate, passAll } from '../rules/_util';

const soldier: CardDef = { id: 'soldier', name: 'Quái thử', kind: 'monster', monsterType: 'effect',
  level: 5, atk: 2000, def: 1000, tags: [], effects: [],
  noTributeWhen: { minCounters: { name: 'money', min: 4, filter: { side: 'self', zone: 'field' } } } };
const field: CardDef = { id: 'field', name: 'Sân thử', kind: 'spell', subtype: 'field', tags: [], effects: [] };

test('ngoại lệ Hiến tế dùng cho triệu hồi thường và giữ nguyên số Tiền', () => {
  let s = scenario({ db: [soldier, field], p0: { hand: [soldier.id], field: field.id } });
  const u = uid(s, 0, 'hand'), f = uid(s, 0, 'field');
  const normal = { type: 'normalSummon' as const, uid: u, tributes: [] };
  expect(legalActions(s, 0)).not.toContainEqual(normal);
  s.cards[f].namedCounters = { money: 4 };
  expect(legalActions(s, 0)).toContainEqual(normal);
  expect(legalActions(s, 0)).not.toContainEqual({ type: 'set', uid: u, tributes: [] });
  s = passAll(act(s, 0, normal));
  expect(s.cards[f].namedCounters?.money).toBe(4);
});

test('lượt vừa mất LP vẫn được ghi dù LP đã được hồi lại trong lượt đó', () => {
  const s = scenario({ db: [field], turn: 4, p0: { field: field.id } });
  const f = uid(s, 0, 'field');
  const ctx = { source: f, controller: 0 as const, targets: [], targetSeqs: [] };
  runAction(s, ctx, { type: 'damage', side: 'self', amount: 800 });
  runAction(s, ctx, { type: 'heal', amount: 800 });
  expect(s.players[0].lp).toBe(8000);
  s.turn++;
  expect(evalCondition(s, 0, { previousTurnLostLp: true }, f)).toBe(true);
  expect(evalCondition(s, 1, { previousTurnLostLp: true }, f)).toBe(false);
});

test('chọn theo tên khác nhau: hai bản của một lá không cùng tạo lời đáp hợp lệ', () => {
  const other: CardDef = { ...soldier, id: 'other', name: 'Quái thứ hai' };
  const search: CardDef = { id: 'search', name: 'Tìm', kind: 'spell', subtype: 'normal', tags: [], effects: [{
    type: 'activate', actions: [{ type: 'search', chooseOnResolve: true,
      target: { select: 'chosen', filter: { zone: 'deck', side: 'self' }, count: 2, min: 1, distinctNames: true } }],
  }] };
  let s = scenario({ db: [soldier, other, search], p0: {
    hand: [search.id], deck: [soldier.id, soldier.id, other.id],
  } });
  const [a, b, c] = s.players[0].deck;
  s = passAll(activate(s, 0, uid(s, 0, 'hand')));
  const promptId = s.prompt!.id;
  expect(isLegal(s, 0, { type: 'respond', promptId, choice: [a, b] })).toBe(false);
  expect(legalActions(s, 0)).toContainEqual({ type: 'respond', promptId, choice: [a, c] });
});

test('quyền tấn công trực tiếp vẫn chịu lệnh cấm tấn công trực tiếp', () => {
  const hunter: CardDef = { ...soldier, effects: [{ type: 'continuous', static: ['canAttackDirectly'] }] };
  const s = scenario({ db: [hunter], turn: 2, phase: 'battle',
    p0: { mmz: [{ id: hunter.id }] }, p1: { mmz: [{ id: hunter.id }] } });
  const attacker = uid(s, 0, 'mmz'), direct = { type: 'attack', attacker, target: null } as const;
  s.battleStep = 'start';
  expect(legalActions(s, 0)).toContainEqual(direct);
  s.cards[attacker].grants = [{ k: 'cannotAttackDirectly', untilTurn: s.turn }];
  expect(legalActions(s, 0)).not.toContainEqual(direct);
});
