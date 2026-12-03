import type { CardDef } from '../../src/cards/schema';
import { currentAtk } from '../../src/engine/continuous';
import { matches } from '../../src/engine/effects/filter';
import { legalActions } from '../../src/engine/legal';
import { moveCard } from '../../src/engine/zones';
import { scenario, uid } from '../helpers/scenario';
import { act, activate, passAll, pick } from '../rules/_util';

const gemini: CardDef = {
  id: 'gemini', name: 'Gemini thử', kind: 'monster', monsterType: 'effect', gemini: true,
  level: 4, atk: 1000, def: 1000, tags: [],
  effects: [
    { type: 'ignition', actions: [{ type: 'damage', amount: 300 }] },
    { type: 'continuous', modifiers: [{ stat: 'atk', amount: 200, filter: { self: true } }] },
  ],
};

test('Gemini dùng cùng lượt Triệu hồi thường để bật hiệu ứng, về mộ thì trở lại quái thường', () => {
  let s = scenario({ db: [gemini], p0: { mmz: [{ id: gemini.id, pos: 'def' }], hand: [gemini.id] } });
  const host = uid(s, 0, 'mmz'), hand = uid(s, 0, 'hand');
  const normal = { type: 'normalSummon', uid: host, tributes: [] } as const;
  expect(legalActions(s, 0)).toContainEqual(normal);
  expect(matches(s, 0, host, { monsterType: 'normal' })).toBe(true);
  expect(matches(s, 0, hand, { monsterType: 'normal' })).toBe(false);
  expect(currentAtk(s, host)).toBe(1000);
  expect(legalActions(s, 0)).not.toContainEqual({ type: 'activate', uid: host, effectIndex: 0 });
  s = passAll(act(s, 0, { ...normal, tributes: [] }));
  expect(s.players[0].normalSummonUsed).toBe(true);
  expect(s.cards[host].position).toBe('def');
  expect(matches(s, 0, host, { monsterType: 'effect', live: true })).toBe(true);
  expect(currentAtk(s, host)).toBe(1200);
  s = passAll(activate(s, 0, host));
  expect(s.players[1].lp).toBe(7700);
  moveCard(s, host, 'gy');
  expect(matches(s, 0, host, { monsterType: 'normal', live: false })).toBe(true);
});

test('hiệu ứng bật Gemini mà không tiêu lượt Triệu hồi thường', () => {
  const spell: CardDef = { id: 'live', name: 'Bật live', kind: 'spell', subtype: 'quickplay', tags: [], effects: [{
    type: 'activate', target: { select: 'chosen', filter: { zone: 'mmz', side: 'self', live: false } },
    actions: [{ type: 'setLive', live: true }],
  }] };
  let s = scenario({ db: [gemini, spell], p0: { mmz: [{ id: gemini.id }], hand: [spell.id] } });
  const host = uid(s, 0, 'mmz');
  s = passAll(pick(activate(s, 0, uid(s, 0, 'hand')), 0, host));
  expect(s.cards[host].geminiLive).toBe(true);
  expect(matches(s, 0, host, { live: true })).toBe(true);
  expect(s.players[0].normalSummonUsed).toBe(false);
});

test('bộ bài có thể khai báo Gemini là quái Thường cả trên tay', () => {
  const variant: CardDef = { ...gemini, geminiNormalInHand: true };
  const s = scenario({ db: [variant], p0: { hand: [variant.id] } });
  const card = uid(s, 0, 'hand');
  expect(matches(s, 0, card, { monsterType: 'normal' })).toBe(true);
  expect(matches(s, 0, card, { monsterType: 'effect' })).toBe(false);
});

test('hiệu ứng tạm coi quái đang live là Thường rồi khôi phục hiệu ứng sau hạn', () => {
  const spell: CardDef = { id: 'offline', name: 'Offline', kind: 'spell', subtype: 'normal', tags: [], effects: [{
    type: 'activate', target: { select: 'chosen', filter: { zone: 'mmz', side: 'opponent', live: true } },
    actions: [{ type: 'negateEffect', asNormal: true, duration: 'nextTurn' }],
  }] };
  let s = scenario({ db: [gemini, spell], p0: { hand: [spell.id] }, p1: { mmz: [{ id: gemini.id }] } });
  const host = uid(s, 1, 'mmz');
  s.cards[host].geminiLive = true;
  s = passAll(pick(activate(s, 0, uid(s, 0, 'hand')), 0, host));
  expect(matches(s, 1, host, { live: false, monsterType: 'normal' })).toBe(true);
  expect(currentAtk(s, host)).toBe(1000);
  s.turn += 2;
  expect(matches(s, 1, host, { live: true, monsterType: 'effect' })).toBe(true);
  expect(currentAtk(s, host)).toBe(1200);
});
