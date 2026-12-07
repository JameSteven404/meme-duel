import { CARD_DB_ALL as CARD_DB } from '../../src/game/decks';
import { scenario, uid } from '../helpers/scenario';
import { activate, passAll, pick } from '../rules/_util';

test('Bánh Mì Trí Nhớ đặt Bảo Bối lên đỉnh cho Doraemon Lục Túi', () => {
  let s = scenario({ db: Object.values(CARD_DB), p0: {
    hand: ['banh-mi-tri-nho'], mmz: [{ id: 'doraemon-luc-tui' }], deck: ['co-may-thoi-gian', 'vo-tri'],
  } });
  const [bread, tool, doraemon] = [uid(s, 0, 'hand'), uid(s, 0, 'deck'), uid(s, 0, 'mmz')];
  s = passAll(activate(s, 0, bread));
  expect(s.prompt?.options).toContain(tool);
  s = pick(s, 0, tool);
  expect(s.players[0].deck).toEqual([tool]);
  s = passAll(activate(s, 0, doraemon));
  expect(s.players[0].hand).toContain(tool);
  expect(s.players[0].deck).toEqual([]);
});
