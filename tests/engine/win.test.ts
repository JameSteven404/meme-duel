import { drawCards, checkWin } from '../../src/engine';
import { scenario } from '../helpers/scenario';

test('bốc 2 lá khi bộ còn 1 → đối thủ thắng', () => {
  const s = scenario({ p0: { deck: ['vo-tri'] } });
  drawCards(s, 0, 2);
  expect(s.drewFromEmpty[0]).toBe(true);
  checkWin(s);
  expect(s.winner).toBe(1);
});

test('cả hai bên LP 0 → hoà', () => {
  const s = scenario({ p0: { lp: 0 }, p1: { lp: 0 } });
  checkWin(s);
  expect(s.winner).toBe('draw');
});

test('LP một bên về 0 → bên kia thắng; đã có winner thì không ghi đè', () => {
  const s = scenario({ p1: { lp: -100 } });
  checkWin(s);
  expect(s.winner).toBe(0);
  s.players[0].lp = 0;
  checkWin(s);
  expect(s.winner).toBe(0);
});
