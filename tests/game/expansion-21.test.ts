import { legalActions } from '../../src/engine/legal';
import { CARD_DB_ALL as CARD_DB } from '../../src/game/decks';
import { scenario, uid } from '../helpers/scenario';
import { act, activate, next, passAll, pick } from '../rules/_util';

const db = Object.values(CARD_DB).filter(c => c.tags.includes('bong-da'));

test('Bóng Đá: Tiền Vệ gọi đồng đội, Trận Chung Kết tích điểm, Cúp Vàng chồng Xyz và tiêu 3 Bàn Thắng', () => {
  let s = scenario({ db, turn: 2, p0: {
    field: 'tran-chung-ket', hand: ['tien-ve-kien-tao', 'quang-hai-dang-lam-tho-tren-san-co'],
    extra: ['u23-thuong-chau', 'cup-vang'],
  } });
  const pitch = uid(s, 0, 'field'), [midfielder, forward] = s.players[0].hand;
  const [team, cup] = s.players[0].extra;
  s.cards[pitch].namedCounters = { 'ban-thang': 1 };
  s = passAll(act(s, 0, { type: 'normalSummon', uid: midfielder, tributes: [] }));
  s = passAll(pick(s, 0, forward));
  s = act(s, 0, { type: 'extraSummon', uid: team, method: 'xyz' });
  s = passAll(pick(pick(s, 0, midfielder, forward), 0, 0));
  expect(s.cards[pitch].namedCounters?.['ban-thang']).toBe(2);
  const stack = { type: 'extraSummon', uid: cup, method: 'xyzAlt' } as const;
  expect(legalActions(s, 0)).not.toContainEqual(stack);

  s = next(s);
  s = passAll(act(s, 0, { type: 'attack', attacker: team, target: null }));
  expect(s.cards[pitch].namedCounters?.['ban-thang']).toBe(3);
  expect(s.players[1].lp).toBe(5300);
  while (s.phase === 'battle') s = passAll(next(s));
  expect(legalActions(s, 0)).toContainEqual(stack);
  s = passAll(pick(act(s, 0, stack), 0, team));
  expect(new Set(s.cards[cup].overlay)).toEqual(new Set([team, midfielder, forward]));
  s = passAll(activate(s, 0, cup, 1));
  expect(s.cards[pitch].namedCounters?.['ban-thang']).toBe(0);
  expect(s.players[1].lp).toBe(3800);
});

test('Cái Chân Trái Ma Thuật lấy ATK đang áp dụng ngay trước khi phá mục tiêu', () => {
  let s = scenario({ db, p0: { mmz: [{ id: 'cai-chan-trai-ma-thuat', overlay: ['thu-mon-bat-penalty', 'tien-ve-kien-tao'] }] },
    p1: { mmz: [{ id: 'thu-mon-bat-penalty' }] } });
  const shooter = uid(s, 0, 'mmz'), target = uid(s, 1, 'mmz');
  s.cards[target].mods.push({ stat: 'atk', mode: 'add', value: 600, untilTurn: s.turn, source: target });
  s = passAll(pick(activate(s, 0, shooter), 0, target));
  expect(s.cards[target].zone).toBe('gy');
  expect(s.players[1].lp).toBe(7300);
});
