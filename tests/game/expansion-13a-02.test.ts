import { CARD_DB } from '../../src/game/decks';
import { scenario, uid } from '../helpers/scenario';
import { act, activate, passAll } from '../rules/_util';

test('Né Cực Mạnh bảo vệ quái bị tấn công và bốc lá khi đang thua LP', () => {
  let s = scenario({ db: Object.values(CARD_DB), turn: 2, phase: 'battle', turnPlayer: 1, p0: {
    lp: 3000, mmz: [{ id: 'dien-thoai-cuc-gach-bat-tu', pos: 'def' }], deck: ['vo-tri'],
    stz: [{ id: 'ne-cuc-manh', set: true, setTurn: 1 }],
  }, p1: { mmz: [{ id: 'vo-tri' }] } });
  s.battleStep = 'start';
  const [phone, shield, attacker] = [uid(s, 0, 'mmz'), uid(s, 0, 'stz'), uid(s, 1, 'mmz')];
  s = act(s, 1, { type: 'attack', attacker, target: phone });
  s = passAll(activate(s, 0, shield));
  expect(s.attack).toBeNull();
  expect(s.players[0].mmz[0]).toBe(phone);
  expect(s.players[0].hand).toHaveLength(1);
});
