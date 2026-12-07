import { currentAtk } from '../../src/engine/continuous';
import { countersOn } from '../../src/engine/effects/counters';
import { CARD_DB_ALL as CARD_DB } from '../../src/game/decks';
import { scenario, uid } from '../helpers/scenario';
import { act, activate, next, passAll, pick } from '../rules/_util';

const db = Object.values(CARD_DB).filter(c => c.tags.includes('khoi'));

test('Khối: Đào, dùng Khoáng dựng Token và dùng ba Khoáng thay một nguyên liệu khi chế Golem', () => {
  let s = scenario({ db, p0: { field: 'ban-che-tao', mmz: [{ id: 'toi-la-steve' }],
    hand: ['kim-cuong', 'kim-cuong'], extra: ['golem-sat'] } });
  const craft = uid(s, 0, 'field'), golem = uid(s, 0, 'extra'), steve = uid(s, 0, 'mmz');
  const [first, second] = s.players[0].hand;
  s = passAll(activate(s, 0, first));
  s = passAll(activate(s, 0, second));
  expect(countersOn(s.cards[craft], 'khoang')).toBe(4);
  s = passAll(activate(s, 0, craft, 2));
  const token = uid(s, 0, 'mmz', 1);
  expect(s.cards[token]).toMatchObject({ token: true, tokenDef: { id: 'token-khoi-dat' } });
  expect(countersOn(s.cards[craft], 'khoang')).toBe(3);
  s = passAll(activate(s, 0, craft, 1));
  s = pick(s, 0, golem);
  expect(s.prompt).toMatchObject({ kind: 'materials', min: 2, max: 2, context: { sets: [[steve, token]] } });
  s = passAll(pick(pick(s, 0, steve, token), 0, 0));
  expect(s.cards[golem]).toMatchObject({ properlySummoned: true, zone: 'mmz' });
  expect(countersOn(s.cards[craft], 'khoang')).toBe(0);
  expect(s.cards[token]).toBeUndefined();
});

test('Khối: Tóc Thịt Xông Khói hồi sinh ở Standby kế tiếp với ATK 0 và tạo Token mới', () => {
  let s = scenario({ db, turn: 2, turnPlayer: 1, phase: 'battle', p0: {
    mmz: [{ id: 'toc-thit-xong-khoi', pos: 'def' }], deck: ['toi-la-steve'],
  }, p1: { mmz: [{ id: 'wither' }] } });
  s.battleStep = 'start';
  const bacon = uid(s, 0, 'mmz'), attacker = uid(s, 1, 'mmz');
  s = passAll(act(s, 1, { type: 'attack', attacker, target: bacon }));
  expect(s.cards[bacon]).toMatchObject({ zone: 'gy', revivalTurn: 3 });
  for (let i = 0; i < 8 && !(s.turn === 3 && s.phase === 'standby'); i++) s = passAll(next(s));
  expect(s.cards[bacon]).toMatchObject({ zone: 'mmz', position: 'def' });
  expect(currentAtk(s, bacon)).toBe(0);
  expect(s.players[0].mmz.some(u => u !== null && s.cards[u].token)).toBe(true);
});
