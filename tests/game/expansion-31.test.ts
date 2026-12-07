import { currentAtk } from '../../src/engine/continuous';
import { countersOn } from '../../src/engine/effects/counters';
import { CARD_DB_ALL as CARD_DB } from '../../src/game/decks';
import { scenario, uid } from '../helpers/scenario';
import { act, activate, passAll, pick } from '../rules/_util';

const db = Object.values(CARD_DB).filter(c => c.tags.includes('cs'));

test('CS: Rank Bạc gọi đồng đội, Link Đội Hình, dùng hai Tiền để gây 800 sát thương', () => {
  let s = scenario({ db, p0: { hand: ['rank-bac-doan-ket', 'ok-let-s-go', 'fire-in-the-hole'],
    extra: ['doi-hinh-5-nguoi'] } });
  const [a, b, shot] = s.players[0].hand, link = uid(s, 0, 'extra');
  s = passAll(act(s, 0, { type: 'normalSummon', uid: a, tributes: [] }));
  s = passAll(pick(s, 0, b));
  expect(currentAtk(s, a)).toBe(800);
  s = act(s, 0, { type: 'extraSummon', uid: link, method: 'link' });
  s = passAll(pick(pick(s, 0, a, b), 0, 5));
  expect(countersOn(s.cards[link], 'money')).toBe(2);
  s = passAll(activate(s, 0, shot));
  expect(countersOn(s.cards[link], 'money')).toBe(0);
  expect(s.players[1].lp).toBe(7200);
});

test('CS: Terrorists Win bỏ mọi Tiền và thêm sát thương đúng số Tiền vừa bỏ', () => {
  let s = scenario({ db, turn: 2, phase: 'battle', p0: {
    field: 'dust-2', mmz: [{ id: 'terrorists-win' }, { id: 'doi-hinh-5-nguoi' }],
  } });
  const boss = uid(s, 0, 'mmz'), stage = uid(s, 0, 'field'), team = uid(s, 0, 'mmz', 1);
  s.battleStep = 'start';
  s.cards[stage].namedCounters = { money: 3 };
  s.cards[team].namedCounters = { money: 1 };
  const attack = currentAtk(s, boss);
  s = passAll(act(s, 0, { type: 'attack', attacker: boss, target: null }));
  expect(s.players[1].lp).toBe(8000 - attack - 800);
  expect(countersOn(s.cards[stage], 'money') + countersOn(s.cards[team], 'money')).toBe(0);
});
