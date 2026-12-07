import { CARD_DB_ALL as CARD_DB } from '../../src/game/decks';
import { scenario, uid } from '../helpers/scenario';
import { act, activate, lp, passAll, pick } from '../rules/_util';

test('hai quái bốn sao lên Chicken Gang rồi đổi một nguyên liệu lấy chênh lệch LP', () => {
  let s = scenario({ db: Object.values(CARD_DB), p0: {
    lp: 6000, mmz: [{ id: 'angseng' }, { id: 'neu-may-nhay-thi-tao-nhay' }], extra: ['chicken-gang'],
  } });
  const xyz = uid(s, 0, 'extra');
  const materials = [uid(s, 0, 'mmz'), uid(s, 0, 'mmz', 1)];
  s = act(s, 0, { type: 'extraSummon', uid: xyz, method: 'xyz' });
  s = pick(s, 0, ...materials);
  s = passAll(pick(s, 0, 0));
  expect(s.cards[xyz].overlay).toEqual(materials);
  s = activate(s, 0, xyz);
  if (s.prompt?.kind === 'cost') s = pick(s, 0, materials[0]);
  s = passAll(s);
  expect(s.cards[xyz].overlay).toHaveLength(1);
  expect(lp(s)).toEqual([6500, 7500]);
});
