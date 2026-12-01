// AUDIT §8 Extra Deck, §9 token, §10 thắng thua / hoà.
import { canActivate } from '../../src/engine/activate';
import { legalActions } from '../../src/engine/legal';
import { freeSummonZones, moveCard } from '../../src/engine/zones';
import { scenario, uid } from '../helpers/scenario';
import { activate, DB, lp, next, passAll } from './_util';

const main = (spec: Parameters<typeof scenario>[0]) => scenario({ db: DB, turn: 3, phase: 'main1', ...spec });

// [YP] Nomi – quái Extra Deck / Ritual chưa được Triệu hồi đúng cách thì không hồi sinh được.
test('§8.1 luật Nomi: quái Fusion bị gửi thẳng từ Extra xuống mộ không hồi sinh được', () => {
  const s = main({ p0: { gy: ['thi-max'], stz: [{ id: 'hoi-sinh', set: true, setTurn: 1 }] } });
  expect(canActivate(s, 0, uid(s, 0, 'stz'), 0)).toBe(false);
  s.cards[uid(s, 0, 'gy')].properlySummoned = true;
  expect(canActivate(s, 0, uid(s, 0, 'stz'), 0)).toBe(true);
});

// [PR] Master Rule 2020: Fusion/Synchro/Xyz từ Extra vào MMZ hoặc EMZ; mỗi người chỉ dùng 1 EMZ.
test('§8.2 đã giữ 1 EMZ thì quái Extra kế tiếp chỉ vào MMZ', () => {
  const s = main({ p0: { emz: [{ id: 'thi-max' }] } });
  expect(freeSummonZones(s, 0, true).every(z => z.zone === 'mmz')).toBe(true);
  const t = main({});
  expect(freeSummonZones(t, 0, true).filter(z => z.zone === 'emz').length).toBe(2);
});

// [PR]: quái Extra Deck bị trả về tay/bộ bài thì về Extra Deck.
test('§8.3 quái Extra Deck bị trả về tay → về Extra Deck', () => {
  const s = main({ p0: { mmz: [{ id: 'thi-max' }] } });
  const u = uid(s, 0, 'mmz');
  moveCard(s, u, 'hand');
  expect(s.cards[u].zone).toBe('extra');
});

// [PR] Xyz: nguyên liệu không phải lá trên sân; quái Xyz rời sân thì nguyên liệu vào mộ.
test('§8.4 quái Xyz rời sân → nguyên liệu vào mộ', () => {
  const s = main({ p0: { mmz: [{ id: 'thi-max', overlay: ['vo-tri', 'thi'] }] } });
  const x = uid(s, 0, 'mmz');
  const mats = [...s.cards[x].overlay];
  moveCard(s, x, 'gy');
  expect(mats.map(u => s.cards[u].zone)).toEqual(['gy', 'gy']);
});

// [YP] Token – token rời sân thì biến mất; không thể nằm ở tay/mộ.
test('§9.1 token rời sân thì biến mất', () => {
  // Dựng token bằng cờ token trên một quái sẵn có (summonToken cần một hiệu ứng thử).
  const t = main({ p0: { mmz: [{ id: 'vo-tri' }] } });
  const u = uid(t, 0, 'mmz');
  t.cards[u].token = true;
  moveCard(t, u, 'gy');
  expect([t.cards[u], t.players[0].gy.length, t.players[0].mmz[0]]).toEqual([undefined, 0, null]);
});

// [PR] thua khi LP về 0 hoặc phải bốc mà bộ bài hết.
test('§10.1 phải bốc khi bộ rỗng → thua', () => {
  const s = next(scenario({ db: DB, turn: 3, phase: 'end', p1: { deck: [] } }));
  expect(s.winner).toBe(0);
});

// [PR]: hai bên cùng về 0 LP cùng lúc → hoà.
test('§10.2 hai bên cùng về 0 LP cùng lúc → hoà', () => {
  let s = main({ p0: { hand: ['r-both-burn'] } });
  s = activate(s, 0, uid(s, 0, 'hand'));
  s = passAll(s);
  expect([s.winner, ...lp(s)]).toEqual(['draw', 0, 0]);
});

// [PR]: LP về 0 giữa chain là thua ngay, các link còn lại không resolve.
test('§10.3 LP về 0 giữa chain thì ván kết thúc ngay', () => {
  let s = main({ p0: { hand: ['khau-nghiep'] }, p1: { lp: 800, stz: [{ id: 'dinh-noc', set: true, setTurn: 1 }], mmz: [{ id: 'vo-tri' }] } });
  s = activate(s, 0, uid(s, 0, 'hand'));
  s = passAll(s);
  expect(s.winner).toBe(0);
  expect(legalActions(s, 0)).toEqual([]);
});
