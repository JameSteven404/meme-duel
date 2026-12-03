import { hasStatic } from '../../src/engine/continuous';
import { CARD_DB } from '../../src/game/decks';
import { scenario, uid } from '../helpers/scenario';
import { act, passAll, pick } from '../rules/_util';

test('IGL lật Caster ở thế thủ để tìm đồng đội mà không cho Caster tấn công', () => {
  let s = scenario({ db: Object.values(CARD_DB), turn: 3, p0: {
    mmz: [{ id: 'igl-bomman-call-team', faceDown: true }, { id: 'caster-giai-ao-lang', faceDown: true }],
    deck: ['alo-vu-ha-vu', 'vo-tri'],
  } });
  const [igl, caster, teammate] = [uid(s, 0, 'mmz'), uid(s, 0, 'mmz', 1), uid(s, 0, 'deck')];
  s.cards[igl].setTurn = 1;
  s = act(s, 0, { type: 'flipSummon', uid: igl });
  s = passAll(pick(s, 0, caster));
  expect(s.cards[caster]).toMatchObject({ faceUp: true, position: 'def' });
  expect(hasStatic(s, caster, 'cannotAttack')).toBe(true);
  expect(s.prompt?.options).toEqual([teammate]);
  s = pick(s, 0, teammate);
  expect(s.players[0].hand).toContain(teammate);
});
