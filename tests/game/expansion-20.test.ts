import { countersOn } from '../../src/engine/effects/counters';
import { defOf } from '../../src/engine/effects/filter';
import { legalActions } from '../../src/engine/legal';
import { viewFor } from '../../src/engine/view';
import { CARD_DB_ALL as CARD_DB } from '../../src/game/decks';
import { scenario, uid } from '../helpers/scenario';
import { act, activate, passAll, pick, RULE_CARDS } from '../rules/_util';

const db = [...Object.values(CARD_DB).filter(card => card.tags.includes('reels') || card.id === 'rickroll'), ...RULE_CARDS];
const feed = 'reels-facebook-da-khien-toi-so-hai';
const iphone = 'xem-tiktok-da-giup-toi-co-iphone-16';
const tuner = 'roi-den-roi-den-roi-den-roi-den';
const clip = 'nha-rang-tao-noi-dung';
const twice = 'nhung-reels-nay-khong-he-real';
const meme2030 = 'nhung-meme-den-tu-nam-2030';
const doom = 'xem-tiktok-viet-nam-vi-toi-la-mot-doomscroller-noi-loan';
const unemployed = 'meme-that-nghiep-danh-cho-nhung-nguoi-that-nghiep';

test('Reels: Lướt chọn Nhà Ráng Tạo, sinh Clip Ngắn rồi ghép Synchro 7 sao', () => {
  let s = scenario({ db, turn: 2, p0: { field: feed, hand: [iphone], mmz: [{ id: tuner }],
    deck: [clip, twice, 'r-zero', unemployed, doom], extra: [meme2030] } });
  const [creator, twoClips, zero, last, fifth] = s.players[0].deck;
  const [song, field, boss] = [uid(s, 0, 'mmz'), uid(s, 0, 'field'), uid(s, 0, 'extra')];
  s = passAll(activate(s, 0, uid(s, 0, 'hand')));
  expect(s.prompt).toMatchObject({ kind: 'mode', options: [0, 1] });
  s = pick(s, 0, 0);
  expect(s.prompt?.options).toEqual([creator, twoClips]);
  s = pick(s, 0, creator);
  expect(viewFor(s, 1).prompt?.options).toEqual([]);
  s = passAll(pick(s, 0, zero, twoClips));
  if (s.prompt?.kind === 'triggerOrder') s = passAll(pick(s, 0, ...s.prompt.options));
  expect(s.players[0].deck).toEqual([last, fifth, zero, twoClips]);
  const token = s.players[0].mmz.find(u => u !== null && s.cards[u].token)!;
  expect(countersOn(s.cards[field], 'gio-man-hinh')).toBe(1);
  expect(legalActions(s, 0)).toContainEqual({ type: 'extraSummon', uid: boss, method: 'synchro' });
  s = act(s, 0, { type: 'extraSummon', uid: boss, method: 'synchro' });
  s = passAll(pick(pick(s, 0, song, creator, token), 0, 0));
  expect(s.cards[boss]).toMatchObject({ zone: 'mmz', properlySummoned: true });
  expect(s.cards[token]).toBeUndefined();
});

test('Reels: thêm một lá lên tay thay cho kích hoạt hiệu ứng được lướt tới', () => {
  let s = scenario({ db, turn: 2, p0: { field: feed, hand: [iphone], deck: [twice, unemployed, 'r-zero', doom] } });
  const [two, job, zero, fourth] = s.players[0].deck;
  s = passAll(activate(s, 0, uid(s, 0, 'hand')));
  s = pick(s, 0, 1);
  s = pick(s, 0, job);
  s = passAll(pick(s, 0, two, zero));
  expect(s.players[0].hand).toEqual([job]);
  expect(s.players[0].deck).toEqual([fourth, two, zero]);
  expect(s.players[0].mmz.every(u => u === null)).toBe(true);
  expect(countersOn(s.cards[uid(s, 0, 'field')], 'gio-man-hinh')).toBe(1);
});

test('Reels: xả sáu Giờ Màn Hình bốc ba lá và khóa lệnh Lướt', () => {
  let s = scenario({ db, turn: 2, p0: { field: feed, mmz: [{ id: doom }],
    hand: ['qua-du-reels-cho-ngay-hom-nay'], deck: [unemployed, clip, tuner] } });
  s.cards[uid(s, 0, 'field')].namedCounters = { 'gio-man-hinh': 6 };
  s = passAll(activate(s, 0, uid(s, 0, 'hand')));
  expect(s.players[0].hand).toHaveLength(3);
  expect(countersOn(s.cards[uid(s, 0, 'field')], 'gio-man-hinh')).toBe(0);
  expect(legalActions(s, 0)).not.toContainEqual({ type: 'activate', uid: uid(s, 0, 'mmz'), effectIndex: 0 });
});

test('Reels: mỗi Token Hàng Temu lấy cấp từ một lần đổ xúc xắc riêng', () => {
  let s = scenario({ db, turn: 2, p0: { hand: ['nhung-video-tu-temu'] } });
  s = passAll(activate(s, 0, uid(s, 0, 'hand')));
  const levels = s.players[0].mmz.filter(u => u !== null).map(u => defOf(s, u).level);
  const rolls = s.log.filter(line => line.startsWith('Gieo xúc xắc')).map(line => Number(line.match(/[1-6]/)?.[0]));
  expect(levels).toEqual(rolls);
  expect(levels).toHaveLength(2);
  expect(s.players[0].lp).toBe(7500);
});
