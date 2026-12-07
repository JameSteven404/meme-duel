import { countersOn } from '../../src/engine/effects/counters';
import { CARD_DB_ALL as CARD_DB } from '../../src/game/decks';
import { scenario, uid } from '../helpers/scenario';
import { act, activate, next, passAll, pick } from '../rules/_util';

test('Chiikawa Khóc tích Dũng Cảm rồi dùng làm nguyên liệu Link để bốc bài', () => {
  let s = scenario({ db: Object.values(CARD_DB), turn: 2, turnPlayer: 1, phase: 'battle', p0: {
    mmz: [{ id: 'chiikawa-khoc' }, { id: 'nantoka-nare-roi-se-on-thoi' }],
    extra: ['chiikawa-va-hachiware'], deck: ['vo-tri', 'ta-on-hoang-thuong'],
  }, p1: { mmz: [{ id: 'ban-nhau-thieu-mot-nguoi' }] } });
  s.battleStep = 'battle';
  const [cry, partner, link] = [uid(s, 0, 'mmz'), uid(s, 0, 'mmz', 1), uid(s, 0, 'extra')];
  s = act(s, 1, { type: 'attack', attacker: uid(s, 1, 'mmz'), target: cry });
  s = passAll(activate(s, 0, cry));
  expect(s.cards[cry].position).toBe('def');
  expect(countersOn(s.cards[cry], 'dung-cam')).toBe(1);
  for (let i = 0; i < 8 && (s.turnPlayer !== 0 || s.phase !== 'main1'); i++) s = passAll(next(s));
  expect([s.turnPlayer, s.phase]).toEqual([0, 'main1']);
  s = act(s, 0, { type: 'extraSummon', uid: link, method: 'link' });
  s = pick(s, 0, cry, partner);
  s = passAll(pick(s, 0, 5));
  expect(s.emz[0]).toBe(link);
  expect(s.players[0].hand).toHaveLength(2);
});
