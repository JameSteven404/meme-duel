import { currentAtk, originalStat } from '../../src/engine/continuous';
import { legalActions } from '../../src/engine/legal';
import { CARD_DB_ALL as CARD_DB } from '../../src/game/decks';
import { scenario, uid } from '../helpers/scenario';
import { act, activate, passAll, pick } from '../rules/_util';

const db = Object.values(CARD_DB).filter(c => c.tags.includes('murica'));

test("Murica: 'MURICA tìm Phép Murica khi triệu hồi thường", () => {
  let s = scenario({ db, p0: { hand: ['murica'],
    deck: ['bua-sang-kieu-my', 'don-vi-tu-do', 'cho-toi-gap-quan-ly'] } });
  const [breakfast, freedom] = s.players[0].deck;
  s = passAll(act(s, 0, { type: 'normalSummon', uid: uid(s, 0, 'hand'), tributes: [] }));
  expect(s.prompt).toMatchObject({ kind: 'target', options: [breakfast, freedom] });
  s = passAll(pick(s, 0, freedom));
  expect(s.players[0].hand).toEqual([freedom]);
});

test('Murica: Tiếng Thét gọi Đại Bàng, đổi ATK gốc và Synchro Touchdown 7 sao', () => {
  let s = scenario({ db, p0: { hand: ['tieng-thet-dai-bang-hoi', 'dai-bang-hoi-keu-that-chip-chip'],
    extra: ['touchdown-super-bowl'] } });
  const [tuner, eagle] = s.players[0].hand, touchdown = uid(s, 0, 'extra');
  s = passAll(act(s, 0, { type: 'normalSummon', uid: tuner, tributes: [] }));
  s = passAll(pick(s, 0, eagle));
  expect(originalStat(s, eagle, 'atk')).toBe(2400);
  s = act(s, 0, { type: 'extraSummon', uid: touchdown, method: 'synchro' });
  s = passAll(pick(pick(s, 0, tuner, eagle), 0, 0));
  expect(s.cards[touchdown]).toMatchObject({ zone: 'mmz', properlySummoned: true });
  expect(s.cards[eagle].zone).toBe('gy');
});

test('Murica: Hoá Đơn ở trên người chơi và Đồng Hồ ngăn trừ LP lúc End Phase', () => {
  const invoice = 'hoa-don-vien-phi';
  const clock = 'dong-ho-no-quoc-gia';
  let s = scenario({ db, p0: { hand: [invoice] } });
  s = passAll(activate(s, 0, uid(s, 0, 'hand')));
  expect(s.players[0].playerCounters?.['hoa-don']?.count).toBe(4);
  s = passAll(act(s, 0, { type: 'nextPhase' }));
  expect(s.players[0].lp).toBe(10200);
  let protectedGame = scenario({ db, p0: { hand: [invoice], mmz: [{ id: clock }] } });
  protectedGame = passAll(activate(protectedGame, 0, uid(protectedGame, 0, 'hand')));
  expect(currentAtk(protectedGame, uid(protectedGame, 0, 'mmz'))).toBe(3200);
  protectedGame = passAll(act(protectedGame, 0, { type: 'nextPhase' }));
  expect(protectedGame.players[0].lp).toBe(11000);
});

test('Murica: Chuối một sao có thể tính ba sao khi làm nguyên liệu Touchdown', () => {
  const s = scenario({ db, p0: { mmz: [{ id: 'dung-chuoi-de-so-sanh' }, { id: 'yeehaw' }],
    extra: ['touchdown-super-bowl'] } });
  expect(legalActions(s, 0)).toContainEqual({ type: 'extraSummon', uid: uid(s, 0, 'extra'), method: 'synchro' });
});

test('Murica: Đơn Vị Tự Do chọn đúng một quái giữa hai mục tiêu', () => {
  const s = scenario({ db, turn: 2, p0: { hand: ['don-vi-tu-do'], mmz: [{ id: 'yeehaw' }] },
    p1: { mmz: [{ id: 'murica' }] } });
  const pending = activate(s, 0, uid(s, 0, 'hand'));
  expect(pending.prompt).toMatchObject({ kind: 'target', min: 1, max: 1,
    options: [uid(s, 0, 'mmz'), uid(s, 1, 'mmz')] });
});

test('Murica: Kilometer chỉ đổi đơn vị trên sân của chính mình', () => {
  const kilometer = 'what-the-hell-is-a-kilometer';
  const s = scenario({ db, turn: 2, p0: { mmz: [{ id: kilometer }] },
    p1: { mmz: [{ id: 'murica' }] } });
  const own = uid(s, 0, 'mmz');
  const pending = pick(activate(s, 0, own), 0, 0);
  expect(pending.prompt).toMatchObject({ kind: 'target', options: [own] });
});

test('Murica: Bữa Sáng cần quái trên sân và trả 500 LP trước khi bốc', () => {
  const breakfast = 'bua-sang-kieu-my';
  const deck = ['yeehaw', 'murica'];
  const empty = scenario({ db, p0: { hand: [breakfast], deck } });
  const activateBreakfast = (s: typeof empty) => ({ type: 'activate', uid: uid(s, 0, 'hand'), effectIndex: 0 });
  expect(legalActions(empty, 0)).not.toContainEqual(activateBreakfast(empty));
  const hungry = scenario({ db, p0: { hand: [breakfast], deck, lp: 400, mmz: [{ id: 'yeehaw' }] } });
  expect(legalActions(hungry, 0)).not.toContainEqual(activateBreakfast(hungry));
  const ready = scenario({ db, p0: { hand: [breakfast], deck, mmz: [{ id: 'yeehaw' }] } });
  const after = passAll(activate(ready, 0, uid(ready, 0, 'hand')));
  expect(after.players[0].lp).toBe(7500);
  expect(after.players[0].hand).toHaveLength(2);
  expect(after.players[0].playerCounters?.['hoa-don']?.count).toBe(2);
});
