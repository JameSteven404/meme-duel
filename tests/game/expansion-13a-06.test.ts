import { CARD_DB } from '../../src/game/decks';
import { scenario, uid } from '../helpers/scenario';
import { act, passAll, pick } from '../rules/_util';

test('có quan Triều Đình thì Mèo Thỉnh Kinh gọi tiếp Thần Ngu Dốt từ tay', () => {
  let s = scenario({ db: Object.values(CARD_DB), p0: {
    mmz: [{ id: 'than-linh-chi' }], hand: ['meo-thinh-kinh', 'than-ngu-dot'],
  } });
  const [monk, friend] = s.players[0].hand;
  s = passAll(act(s, 0, { type: 'normalSummon', uid: monk, tributes: [] }));
  expect(s.prompt?.options).toEqual([friend]);
  s = pick(s, 0, friend);
  expect(uid(s, 0, 'mmz', 2)).toBe(friend);
  expect(s.cards[friend].summonedTurn).toBe(1);
});
