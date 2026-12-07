import cards from '../../docs/balance/effects-expansion/phase-and-token.json';
import { validateCard } from '../../src/cards/validate';
import type { CardDef } from '../../src/cards/schema';
import { legalActions } from '../../src/engine/legal';
import { moveCard } from '../../src/engine/zones';
import { CARD_DB_ALL as CARD_DB } from '../../src/game/decks';
import { scenario, uid } from '../helpers/scenario';
import { act, activate, next, passAll, pick, RULE_CARDS } from '../rules/_util';

test.each([false, true])('Ngươi Đã Chết Rồi chỉ phá đúng quái còn nguyên vị trí tới End Phase (%s)', (leave) => {
  let s = scenario({ db: Object.values(CARD_DB), turn: 2, phase: 'main2',
    p0: { hand: ['nguoi-da-chet-roi'] }, p1: { mmz: [{ id: 'vo-tri' }] } });
  const monster = uid(s, 1, 'mmz');
  s = passAll(pick(activate(s, 0, uid(s, 0, 'hand')), 0, monster));
  expect(s.players[1].mmz[0]).toBe(monster);
  if (leave) {
    moveCard(s, monster, 'hand');
    moveCard(s, monster, 'mmz', { index: 0, faceUp: true });
  }
  s = passAll(next(s));
  expect(s.phase).toBe('end');
  expect(s.cards[monster].zone).toBe(leave ? 'mmz' : 'gy');
});

test('Tăng 2 chỉ hẹn úp lại một quái 500BRO vừa bị phá trong chiến đấu', () => {
  let s = scenario({ db: Object.values(CARD_DB), turn: 2, phase: 'battle',
    p0: { mmz: [{ id: 'bomman-nguoi-min' }], gy: ['bomman-nguoi-min'],
      hand: ['tang-2-de-hom-sau'] }, p1: { mmz: [{ id: 'vo-tri' }] } });
  const monster = uid(s, 0, 'mmz');
  const defender = uid(s, 1, 'mmz');
  s.cards[monster].mods.push({ stat: 'atk', value: 100, mode: 'set', untilTurn: null, source: monster });
  s.battleStep = 'start';
  const spell = uid(s, 0, 'hand');
  expect(legalActions(s, 0)).not.toContainEqual({ type: 'activate', uid: spell, effectIndex: 0 });
  s = passAll(act(s, 0, { type: 'attack', attacker: monster, target: defender }));
  expect(s.cards[monster].zone).toBe('gy');
  s = activate(s, 0, spell);
  expect(s.prompt?.options).toEqual([monster]);
  s = passAll(pick(s, 0, monster));
  expect(s.cards[monster].zone).toBe('gy');
  for (let i = 0; i < 4 && s.phase !== 'end'; i++) s = passAll(next(s));
  expect(s.phase).toBe('end');
  expect(s.cards[monster]).toMatchObject({ zone: 'mmz', faceUp: false, position: 'def' });
});

test('Tam Thái Tử giữ Token ngửa, cấm tế qua thủ tục và chi phí, rồi phá ở End Phase lượt sau', () => {
  const tributeCost: CardDef = { id: 'tribute-cost-test', name: 'Tế làm chi phí', kind: 'spell', subtype: 'normal', tags: [],
    effects: [{ type: 'activate', cost: [{ type: 'sendToGrave', tribute: true,
      target: { select: 'chosen', filter: { zone: 'mmz', side: 'self' } } }], actions: [{ type: 'heal', amount: 100 }] }] };
  let s = scenario({ db: [...Object.values(CARD_DB), ...RULE_CARDS, tributeCost], turn: 2,
    p0: { hand: ['tam-thai-tu', 'r-l5', tributeCost.id] }, p1: { deck: ['vo-tri'] } });
  s = passAll(activate(s, 0, uid(s, 0, 'hand')));
  const tokens = s.players[0].mmz.filter(u => u !== null);
  expect(tokens).toHaveLength(2);
  for (const u of tokens) expect(s.cards[u]).toMatchObject({ token: true, faceUp: true, position: 'def' });
  const legal = legalActions(s, 0);
  expect(legal.some(a => a.type === 'normalSummon' || a.type === 'set' || a.type === 'activate')).toBe(false);
  s = passAll(act(s, 0, { type: 'nextPhase', to: 'end' }));
  expect(tokens.every(u => s.cards[u])).toBe(true);
  s = passAll(next(s));
  for (let i = 0; i < 3 && s.phase !== 'main1'; i++) s = passAll(next(s));
  expect(s.phase).toBe('main1');
  s = passAll(act(s, 1, { type: 'nextPhase', to: 'end' }));
  expect(tokens.every(u => !s.cards[u])).toBe(true);
});

test('Remember November kiểm đúng lần Chờ và lá có còn trên sân', () => {
  let s = scenario({ db: Object.values(CARD_DB), turn: 2,
    p0: { hand: ['remember-november-2026-is-coming'], gy: ['vo-tri'], deck: ['vo-tri', 'vo-tri'] },
    p1: { deck: ['vo-tri', 'vo-tri'] } });
  const spell = uid(s, 0, 'hand');
  const target = uid(s, 0, 'gy');
  s = passAll(pick(activate(s, 0, spell), 0, target));
  for (let i = 0; i < 27 && !(s.turn === 4 && s.phase === 'standby'); i++) s = passAll(next(s));
  expect([s.turn, s.phase, s.cards[target].zone]).toEqual([4, 'standby', 'gy']);
  let intact = s;
  let returned = structuredClone(s);
  const index = returned.players[0].stz.indexOf(spell);
  moveCard(returned, spell, 'hand');
  moveCard(returned, spell, 'stz', { index, faceUp: true });
  for (let i = 0; i < 27 && !(intact.turn === 6 && intact.phase === 'standby'); i++) {
    intact = passAll(next(intact));
    returned = passAll(next(returned));
  }
  expect([intact.turn, intact.phase, intact.cards[target].zone, intact.cards[spell].zone]).toEqual([6, 'standby', 'hand', 'gy']);
  expect([returned.cards[target].zone, returned.cards[spell].zone]).toEqual(['gy', 'stz']);
});

test('Tất cả lá của đợt End Phase và Token được bộ nạp nhận', () => {
  for (const entry of cards) {
    const validated = validateCard(entry);
    if (!validated.ok) throw new Error(entry.id + ' ' + validated.errors.join(', '));
    expect(CARD_DB[entry.id]).toEqual(validated.card);
  }
});
