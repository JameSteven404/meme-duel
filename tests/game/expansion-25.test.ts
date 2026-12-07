import { currentAtk } from '../../src/engine/continuous';
import { isLive, matches } from '../../src/engine/effects/filter';
import { CARD_DB_ALL as CARD_DB } from '../../src/game/decks';
import { scenario, uid } from '../helpers/scenario';
import { act, activate, passAll, pick } from '../rules/_util';

const db = Object.values(CARD_DB).filter(c => c.tags.includes('streamer'));
const clap = 'vo-tay-vo-tay-vo-tay';
const rap = 'rap-god';
const pelu = 'pelu-nha-tien-tri';
const on = 'da-len-song';
const off = 'tat-stream-di-ngu';
const phrase = 'van-mau-streamer';
const collab = 'collab-van-mau';

test('Streamer: Đã Lên Sóng mở lựa chọn lấy Phép/Bẫy của Văn Mẫu', () => {
  let s = scenario({ db, p0: { hand: [on, phrase, rap], mmz: [{ id: clap }], deck: [off, pelu] } });
  const [start, search, gemini] = s.players[0].hand;
  const host = uid(s, 0, 'mmz'), stop = uid(s, 0, 'deck');
  expect(matches(s, 0, gemini, { monsterType: 'normal' })).toBe(true);
  expect(isLive(s, host)).toBe(false);
  s = passAll(pick(activate(s, 0, start), 0, host));
  expect(isLive(s, host)).toBe(true);
  expect(s.players[0].normalSummonUsed).toBe(false);
  s = activate(s, 0, search);
  expect(s.prompt).toMatchObject({ kind: 'mode', options: [0, 1] });
  s = passAll(pick(s, 0, 1));
  expect(s.prompt).toMatchObject({ kind: 'target', options: [stop] });
  s = passAll(pick(s, 0, stop));
  expect(s.cards[stop].zone).toBe('hand');
});

test('Streamer: ba tên khác nhau Dung hợp Tiếp xúc, các quái Gemini vào mộ nuôi Collab', () => {
  let s = scenario({ db, p0: { extra: [collab], mmz: [{ id: clap }, { id: rap }, { id: pelu }] } });
  const boss = uid(s, 0, 'extra'), materials = s.players[0].mmz.filter((u): u is number => u !== null);
  s = act(s, 0, { type: 'extraSummon', uid: boss, method: 'contactFusion' });
  s = passAll(pick(pick(s, 0, ...materials), 0, 0));
  expect(s.players[0].gy).toEqual(materials);
  expect(s.cards[boss].properlySummoned).toBe(true);
  expect(isLive(s, boss)).toBe(true);
  expect(currentAtk(s, boss)).toBe(3400);
});
