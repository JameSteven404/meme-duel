import { CARD_DB } from '../../src/game/decks';
import { scenario, uid } from '../helpers/scenario';
import { act, passAll, pick } from '../rules/_util';

test('Mèo Thỉnh Kinh mở sân trống và gọi được quái Mèo 2 sao từ tay', () => {
  let s = scenario({ db: Object.values(CARD_DB), p0: {
    hand: ['meo-thinh-kinh', 'meo-ha', 'meo-lich-su'],
  } });
  const [monk, friend] = s.players[0].hand;
  s = passAll(act(s, 0, { type: 'normalSummon', uid: monk, tributes: [] }));
  expect(s.prompt?.options).toEqual([friend]);
  s = pick(s, 0, friend);
  expect(uid(s, 0, 'mmz', 1)).toBe(friend);
  expect(s.cards[friend].summonedTurn).toBe(1);
});
