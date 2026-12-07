import { hasStatic } from '../../src/engine/continuous';
import { countersOn, setCounters } from '../../src/engine/effects/counters';
import { CARD_DB_ALL as CARD_DB } from '../../src/game/decks';
import { scenario, uid } from '../helpers/scenario';
import { act, activate, passAll, pick } from '../rules/_util';

test('Toya chỉ trở lại một lần khi liên tục mất Combo vì bị phá trong chiến đấu', () => {
  let s = scenario({ db: Object.values(CARD_DB), turn: 2, phase: 'battle', p0: {
    field: 'event-cay-rank-xuyen-dem', mmz: [{ id: 'toya-mat-full-combo' }],
  }, p1: { mmz: [{ id: 'liem' }] } });
  s.battleStep = 'start';
  const [toya, enemy, field] = [uid(s, 0, 'mmz'), uid(s, 1, 'mmz'), uid(s, 0, 'field')];
  setCounters(s.cards[field], 2, 'combo');
  const attack = () => passAll(act(s, 0, { type: 'attack', attacker: toya, target: enemy }));

  s = attack();
  if (s.prompt?.kind === 'target') s = passAll(pick(s, 0, field));
  expect(s.cards[toya].zone).toBe('mmz');
  expect(countersOn(s.cards[field], 'combo')).toBe(2);

  s = attack();
  if (s.prompt?.kind === 'target') s = passAll(pick(s, 0, field));
  expect(s.cards[toya].zone).toBe('gy');
  expect(countersOn(s.cards[field], 'combo')).toBe(0);
});

test('KAITO đưa Wonderlands×Showtime lên sân, thu hồi nguyên liệu và đặt Combo', () => {
  let s = scenario({ db: Object.values(CARD_DB), p0: {
    field: 'event-cay-rank-xuyen-dem',
    mmz: [{ id: 'kaito-sekai-xu-so-dieu-ky' }, { id: 'wonderhoy' }, { id: 'nene-robo' }],
    extra: ['wonderlands-showtime-show-phai-tiep-tuc'],
  }, p1: { mmz: [{ id: 'vo-tri' }] } });
  const materials = [uid(s, 0, 'mmz'), uid(s, 0, 'mmz', 1), uid(s, 0, 'mmz', 2)];
  const [boss, enemy, field] = [uid(s, 0, 'extra'), uid(s, 1, 'mmz'), uid(s, 0, 'field')];
  s = act(s, 0, { type: 'extraSummon', uid: boss, method: 'synchro' });
  s = pick(s, 0, ...materials);
  s = passAll(pick(s, 0, s.prompt!.options[0]));
  s = pick(s, 0, materials[1]);
  expect(s.players[0].hand).toContain(materials[1]);
  s = activate(s, 0, boss);
  s = passAll(pick(s, 0, enemy));
  if (s.prompt?.kind === 'target') s = pick(s, 0, field);
  expect(hasStatic(s, enemy, 'cannotAttack')).toBe(true);
  expect(countersOn(s.cards[field], 'combo')).toBe(1);
});
