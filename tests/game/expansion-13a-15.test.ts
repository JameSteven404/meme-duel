import { currentAtk } from '../../src/engine/continuous';
import { countersOn, setCounters } from '../../src/engine/effects/counters';
import { CARD_DB } from '../../src/game/decks';
import { scenario, uid } from '../helpers/scenario';
import { activate, passAll, pick } from '../rules/_util';

test('Luffy tích Truy nã từ Thịt, rồi Nami tiêu hai Truy nã để bốc', () => {
  let s = scenario({ db: Object.values(CARD_DB), p0: {
    hand: ['vo-tri'], deck: ['let-sanji-cook'], mmz: [{ id: 'thit' }, { id: 'nami-mat-beri' }],
  } });
  const [luffy, nami, food, drawn] = [uid(s, 0, 'mmz'), uid(s, 0, 'mmz', 1), uid(s, 0, 'hand'), uid(s, 0, 'deck')];
  setCounters(s.cards[nami], 1, 'truy-na');
  s = passAll(pick(activate(s, 0, luffy), 0, food));
  expect(s.players[0].gy).toContain(food);
  expect(countersOn(s.cards[luffy], 'truy-na')).toBe(1);
  expect(currentAtk(s, luffy)).toBe(1800);
  s = passAll(activate(s, 0, nami));
  expect(s.players[0].hand).toEqual([drawn]);
  expect(countersOn(s.cards[luffy], 'truy-na')).toBe(0);
  expect(countersOn(s.cards[nami], 'truy-na')).toBe(0);
  expect(currentAtk(s, luffy)).toBe(1700);
});
