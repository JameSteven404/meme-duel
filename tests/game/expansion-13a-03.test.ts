import { CARD_DB } from '../../src/game/decks';
import { nextRandom } from '../../src/engine/rng';
import { scenario, uid } from '../helpers/scenario';
import { act, passAll, pick } from '../rules/_util';

test('Anh Em Ném Bom dùng đúng hai anh em và gây 800 sát thương cho mỗi mặt ngửa', () => {
  let s = scenario({ db: Object.values(CARD_DB), p0: {
    mmz: [{ id: 'bombardiro-crocodilo' }], gy: ['bombombini-gusini'], extra: ['anh-em-nem-bom'],
  } });
  const [first, second, boss] = [uid(s, 0, 'mmz'), uid(s, 0, 'gy'), uid(s, 0, 'extra')];
  const [, afterShuffle] = nextRandom(s.rng);
  const [a, one] = nextRandom(afterShuffle);
  const [b, two] = nextRandom(one);
  const [c] = nextRandom(two);
  const damage = [a, b, c].filter(r => r < 0.5).length * 800;
  s = act(s, 0, { type: 'extraSummon', method: 'contactFusion', uid: boss });
  s = passAll(pick(pick(s, 0, first, second), 0, 0));
  expect(s.players[0].mmz[0]).toBe(boss);
  expect(s.players[0].deck).toEqual(expect.arrayContaining([first, second]));
  expect(s.players[1].lp).toBe(8000 - damage);
});
