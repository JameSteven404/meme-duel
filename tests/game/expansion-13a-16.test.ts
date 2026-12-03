import raw from '../../docs/balance/effects-expansion/16.json';
import { validateCard } from '../../src/cards/validate';
import { currentAtk, legalActions } from '../../src/engine';
import { countersOn, setCounters } from '../../src/engine/effects/counters';
import { CARD_DB } from '../../src/game/decks';
import { scenario, uid } from '../helpers/scenario';
import { activate, passAll, pick } from '../rules/_util';

const db = [...Object.values(CARD_DB), ...raw.map(row => {
  const result = validateCard(row);
  if (!result.ok) throw new Error(result.errors.join(', '));
  return result.card;
})];
const ritual = 'lam-on-acn-toi-can-no-hay-ra-tiep-phan-toi-danh-gia-abcxyz';
const reviewer = 'toi-danh-gia-abcxyz-cua-ban';

test('ACN chấm 7 điểm, chỉ tiêu tám Điểm thay bốn sao rồi hồi theo Điểm còn lại', () => {
  let s = scenario({ db, p0: {
    hand: [ritual, 'hay-lam-nguoi-that-tot'], mmz: [{ id: 'anh-cong-nhan' }], stz: [{ id: reviewer }],
  }, p1: { mmz: [{ id: 'vo-tri' }, { id: 'ban-nhau-thieu-mot-nguoi' }] } });
  const [spell, boss] = s.players[0].hand;
  const [review, tribute, marked, other] = [uid(s, 0, 'stz'), uid(s, 0, 'mmz'), uid(s, 1, 'mmz'), uid(s, 1, 'mmz', 1)];
  setCounters(s.cards[other], 3, 'diem');
  const before = currentAtk(s, marked);
  s = activate(s, 0, review, 1);
  expect(s.prompt?.kind).toBe('mode');
  s = pick(s, 0, 6);
  expect(s.prompt?.options).toEqual([marked]);
  s = passAll(pick(s, 0, marked));
  expect(countersOn(s.cards[marked], 'diem')).toBe(7);
  expect(currentAtk(s, marked)).toBe(before + 500);
  s = passAll(activate(s, 0, spell));
  s = pick(s, 0, boss);
  expect(s.prompt?.min).toBe(1);
  s = pick(s, 0, tribute);
  s = passAll(pick(s, 0, s.prompt!.options[0]));
  expect(s.cards[boss].ritualSummonedTurn).toBe(1);
  expect(countersOn(s.cards[marked], 'diem') + countersOn(s.cards[other], 'diem')).toBe(2);
  expect(s.players[0].lp).toBe(8400);
});

test('đủ Điểm vẫn không được thay quá nửa số sao của Nghi lễ ACN', () => {
  const s = scenario({ db, p0: {
    hand: [ritual, 'hay-lam-nguoi-that-tot', '99-anh-em-xem-video-nay-deu-la-fan-cung'],
  }, p1: { mmz: [{ id: 'vo-tri' }] } });
  setCounters(s.cards[uid(s, 1, 'mmz')], 10, 'diem');
  const spell = uid(s, 0, 'hand');
  expect(legalActions(s, 0)).not.toContainEqual({ type: 'activate', uid: spell, effectIndex: 0 });
});
