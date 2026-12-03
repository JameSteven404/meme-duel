import { CARD_DB } from '../../src/game/decks';
import { scenario, uid } from '../helpers/scenario';
import { activate, passAll, pick } from '../rules/_util';

test('Ở Thị Trấn Này Ai Cũng Đi Quẩy Trừ Tôi tìm đúng đồng đội Hội Anh Em 3 sao', () => {
  let s = scenario({ db: Object.values(CARD_DB), p0: {
    mmz: [{ id: 'o-thi-tran-nay-ai-cung-di-quay-tru-toi' }], deck: ['vo-tri', 'ban-nhau-thieu-mot-nguoi'],
  } });
  const [caller, team] = [uid(s, 0, 'mmz'), uid(s, 0, 'deck', 1)];
  s = passAll(activate(s, 0, caller));
  expect(s.prompt?.options).toEqual([team]);
  s = pick(s, 0, team);
  expect(s.players[0].hand).toEqual([team]);
});
