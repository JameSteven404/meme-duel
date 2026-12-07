import { CARD_DB_ALL as CARD_DB } from '../../src/game/decks';
import { scenario, uid } from '../helpers/scenario';
import { act, activate, passAll, pick } from '../rules/_util';

test('Kho Biểu Cảm dùng hai Pendulum rồi lấy lại quái Đấu Đồ ngửa từ Extra', () => {
  let s = scenario({ db: Object.values(CARD_DB), p0: {
    mmz: [{ id: 'toi-la-ai-toi-dang-o-dau-toi-dang-lam-gi' }, { id: 'sat-thu-kem-que' }],
    extra: ['kho-bieu-cam'],
  } });
  const [duel, other, link] = [uid(s, 0, 'mmz'), uid(s, 0, 'mmz', 1), uid(s, 0, 'extra')];
  s = act(s, 0, { type: 'extraSummon', uid: link, method: 'link' });
  s = pick(s, 0, duel, other);
  s = passAll(pick(s, 0, 5));
  expect(s.players[0].extra).toEqual([duel, other]);
  s = passAll(activate(s, 0, link, 1));
  expect(s.prompt?.options).toEqual([duel]);
  s = pick(s, 0, duel);
  expect(s.players[0].hand).toContain(duel);
});
