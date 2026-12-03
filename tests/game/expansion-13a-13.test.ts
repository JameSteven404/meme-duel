import { currentAtk } from '../../src/engine/continuous';
import { countersOn } from '../../src/engine/effects/counters';
import { CARD_DB } from '../../src/game/decks';
import { scenario, uid } from '../helpers/scenario';
import { activate, passAll, pick } from '../rules/_util';

test('hai lần Đếm Số Nguyên Tố nạp ゴ cho Pillar Men, chỉ bốc khi tổng là số nguyên tố', () => {
  let s = scenario({ db: Object.values(CARD_DB), p0: {
    field: 'gogogogo', hand: ['dem-so-nguyen-to-de-binh-tinh', 'dem-so-nguyen-to-de-binh-tinh', 'pillar-men-thuc-giac'],
    mmz: [{ id: 'vo-tri' }], deck: ['vo-tri', 'vo-tri'],
  } });
  const [prime1, prime2, boss] = s.players[0].hand;
  const field = uid(s, 0, 'field');
  const tribute = uid(s, 0, 'mmz');
  s = pick(passAll(activate(s, 0, prime1)), 0, field);
  s = pick(passAll(activate(s, 0, prime2)), 0, field);
  expect(s.players[0].deck).toHaveLength(1);
  expect(countersOn(s.cards[field], 'menacing')).toBe(4);
  s = activate(s, 0, boss);
  s = passAll(pick(s, 0, tribute));
  expect(s.players[0].mmz).toContain(boss);
  expect(countersOn(s.cards[field], 'menacing')).toBe(1);
  expect(currentAtk(s, boss)).toBe(3000);
});
