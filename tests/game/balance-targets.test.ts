import { currentAtk } from '../../src/engine/continuous';
import { CARD_DB } from '../../src/game/decks';
import { scenario, uid } from '../helpers/scenario';
import { act, activate, passAll, pick } from '../rules/_util';

const db = Object.values(CARD_DB);

test('Thì? chỉ tự tăng ATK khi có quái Mặt cười ngửa', () => {
  const s = scenario({ db, p0: { mmz: [{ id: 'thi' }, { id: 'mat-cuoi' }] }, p1: { mmz: [{ id: 'vo-tri' }] } });
  expect(currentAtk(s, uid(s, 0, 'mmz'))).toBe(3000);
  expect(currentAtk(s, uid(s, 0, 'mmz', 1))).toBe(CARD_DB['mat-cuoi'].atk);
  expect(currentAtk(s, uid(s, 1, 'mmz'))).toBe(CARD_DB['vo-tri'].atk);
});

test('Đông như kiến và Swole Doge chỉ tự tăng ATK', () => {
  const s = scenario({ db, p0: { mmz: [
    { id: 'dong-nhu-kien', overlay: ['anh-em-oi', 'ten-ten'] },
    { id: 'swole-doge' }, { id: 'cheems' },
  ] }, p1: { mmz: [{ id: 'vo-tri' }] } });
  expect(currentAtk(s, uid(s, 0, 'mmz'))).toBe(2800);
  expect(currentAtk(s, uid(s, 0, 'mmz', 1))).toBe(2400);
  expect(currentAtk(s, uid(s, 0, 'mmz', 2))).toBe(CARD_DB.cheems.atk);
  expect(currentAtk(s, uid(s, 1, 'mmz'))).toBe(CARD_DB['vo-tri'].atk);
});

test.each([
  { id: 'get-go', hand: ['oi-doi-oi', 'boc-phot', 'ua-em'] },
  { id: 'anh-em-oi', hand: ['ae-minh-cu-the-thoi-he-he', 'chill-guy', 'ten-ten'] },
])('$id chỉ triệu hồi quái đúng sao từ tay', ({ id, hand }) => {
  let s = scenario({ db, p0: { hand: [id, ...hand] } });
  const [summoned, first, second] = s.players[0].hand;
  s = passAll(act(s, 0, { type: 'normalSummon', uid: summoned, tributes: [] }));
  expect(s.prompt?.kind).toBe('optionalTrigger');
  s = passAll(pick(s, 0, s.prompt!.options[0]));
  expect(s.prompt).toMatchObject({ kind: 'target', options: [first, second] });
  s = passAll(pick(s, 0, first));
  expect(s.cards[first].zone).toBe('mmz');
});

test('Tẻn tẻn tìm quái Hội Anh Em đúng 3 sao', () => {
  let s = scenario({ db, p0: { hand: ['ten-ten'], deck: ['goi-hoi', 'cheems', 'swole-doge'] } });
  const [first, second] = s.players[0].deck;
  s = passAll(act(s, 0, { type: 'normalSummon', uid: uid(s, 0, 'hand'), tributes: [] }));
  expect(s.prompt).toMatchObject({ kind: 'target', options: [first, second] });
  s = passAll(pick(s, 0, first));
  expect(s.players[0].hand).toEqual([first]);
});

test('Gọi đồng bọn tìm quái thuộc hệ và bỏ qua lá Trung lập hoặc thiếu tag hệ', () => {
  const s = scenario({ db, p0: { hand: ['goi-dong-bon'],
    deck: ['meo-ha', 'tay-trai-cua-ke-nhay-mua', 'liem', 'tra-xanh', 'mat-cuoi'] } });
  const [cat, piece] = s.players[0].deck;
  const after = passAll(activate(s, 0, uid(s, 0, 'hand')));
  expect(after.prompt).toMatchObject({ kind: 'target', options: [cat, piece] });
});