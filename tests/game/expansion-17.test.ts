import { currentAtk } from '../../src/engine/continuous';
import { legalActions } from '../../src/engine/legal';
import { CARD_DB_ALL as CARD_DB } from '../../src/game/decks';
import { scenario, uid } from '../helpers/scenario';
import { act, activate, passAll, pick } from '../rules/_util';

const deckNames = ['a', 'shuba-shuba', 'peko-peko', 'livestream-bat-dau', 'heart-heart-heart', 'superchat-do'];
const db = deckNames.map(id => CARD_DB[id]);

test('VTuber: mỗi bên chỉ được hồi sinh Neuro-sama qua Con Rùa một lần mỗi lượt', () => {
  const side = { mmz: [{ id: 'neuro-sama' }, { id: 'con-rua-lap-trinh' }] };
  let s = scenario({ db: side.mmz.map(({ id }) => CARD_DB[id]), turn: 2, phase: 'battle', p0: side, p1: side });
  s.battleStep = 'start';
  const [attacker, target] = [uid(s, 0, 'mmz'), uid(s, 1, 'mmz')];

  s = passAll(act(s, 0, { type: 'attack', attacker, target }));
  expect([s.cards[attacker].zone, s.cards[target].zone]).toEqual(['mmz', 'mmz']);
  expect(s.players.map(player => player.lp)).toEqual([8000, 8000]);

  s = passAll(act(s, 0, { type: 'attack', attacker, target }));
  expect([s.cards[attacker].zone, s.cards[target].zone]).toEqual(['gy', 'gy']);
  expect(s.players.map(player => player.lp)).toEqual([8000, 8000]);
});

test('VTuber: triệu hồi Pendulum, tích Stream rồi dùng Stream của Livestream để bốc 2 lá', () => {
  let s = scenario({ db, p0: {
    stz: [{ id: 'a' }, null, null, null, { id: 'shuba-shuba' }], field: 'livestream-bat-dau',
    hand: ['peko-peko', 'shuba-shuba', 'heart-heart-heart'], deck: ['a', 'a'], extra: ['superchat-do'],
  } });
  const [peko, shuba, heart] = s.players[0].hand;
  const live = uid(s, 0, 'field'), superchat = uid(s, 0, 'extra');
  s = act(s, 0, { type: 'pendulumSummon' });
  s = pick(pick(s, 0, peko), 0, 0);
  s = pick(pick(s, 0, shuba), 0, 1);
  expect(s.prompt?.kind).toBe('triggerOrder');
  s = passAll(pick(s, 0, ...s.prompt!.options));
  expect(s.players[1].lp).toBe(7400);
  expect(s.cards[live].namedCounters?.stream).toBe(2);
  expect(currentAtk(s, shuba)).toBe(1400);

  s = act(s, 0, { type: 'extraSummon', uid: superchat, method: 'link' });
  s = passAll(pick(pick(s, 0, peko, shuba), 0, 5));
  expect(s.cards[peko]).toMatchObject({ zone: 'extra', faceUp: true });
  const draw = { type: 'activate', uid: superchat, effectIndex: 0 };
  expect(legalActions(s, 0)).not.toContainEqual(draw);
  s = passAll(activate(s, 0, heart));
  expect(s.players[0].lp).toBe(8300);
  expect(s.cards[live].namedCounters?.stream).toBe(3);
  expect(legalActions(s, 0)).toContainEqual(draw);
  s = passAll(activate(s, 0, superchat));
  expect(s.cards[live].namedCounters?.stream).toBe(0);
  expect(s.players[0].hand.map(u => s.cards[u].defId)).toEqual(['a', 'a']);
});
