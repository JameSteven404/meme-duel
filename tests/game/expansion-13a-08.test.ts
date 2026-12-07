import { hasStatic } from '../../src/engine/continuous';
import { CARD_DB_ALL as CARD_DB } from '../../src/game/decks';
import { scenario, uid } from '../helpers/scenario';
import { act, passAll, pick } from '../rules/_util';

test('Bwoah ghép Synchro Drive To Survive, thu hồi lá F1 và bảo vệ đồng đội', () => {
  let s = scenario({ db: Object.values(CARD_DB), p0: {
    mmz: [{ id: 'bwoah' }, { id: 'ghe-phoi-nang-ben-duong-dua' }, { id: 'bwoah' }],
    extra: ['drive-to-survive'],
  } });
  const [tuner, racer, ally] = [uid(s, 0, 'mmz'), uid(s, 0, 'mmz', 1), uid(s, 0, 'mmz', 2)];
  const boss = uid(s, 0, 'extra');
  s = act(s, 0, { type: 'extraSummon', uid: boss, method: 'synchro' });
  s = pick(s, 0, tuner, racer);
  s = passAll(pick(s, 0, s.prompt!.options[0]));
  s = pick(s, 0, racer);
  expect(s.players[0].hand).toContain(racer);
  expect(hasStatic(s, ally, 'cannotBeDestroyedByBattle')).toBe(true);
  expect(hasStatic(s, ally, 'cannotBeDestroyedByEffect')).toBe(true);
});
