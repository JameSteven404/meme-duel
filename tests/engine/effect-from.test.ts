import type { CardDef } from '../../src/cards/schema';
import { validateCard } from '../../src/cards/validate';
import { canActivate } from '../../src/engine/activate';
import { applyAction } from '../../src/engine/apply';
import { legalActions } from '../../src/engine/legal';
import { CARDS } from '../fixtures/cards';
import { scenario, uid } from '../helpers/scenario';

// EffectDef.from: hiệu ứng chỉ kích hoạt được khi lá đang ở đúng vùng khai báo (ví dụ hand trap).
const HAND_QUICK: CardDef = {
  id: 'test-hand-quick', name: 'Hand trap thử', kind: 'monster', monsterType: 'effect', level: 6, atk: 2300, def: 2000, tags: [],
  effects: [{ type: 'quick', from: 'hand', actions: [{ type: 'specialSummon', target: { select: 'self' } }] }],
};
const FIELD_QUICK: CardDef = {
  id: 'test-field-quick', name: 'Quick trên sân', kind: 'monster', monsterType: 'effect', level: 4, atk: 1500, def: 1000, tags: [],
  effects: [{ type: 'quick', actions: [{ type: 'damage', amount: 100, side: 'opponent' }] }],
};
const db = [...CARDS, HAND_QUICK, FIELD_QUICK];

test('validator chấp nhận from là một vùng hoặc mảng vùng, từ chối vùng lạ', () => {
  expect(validateCard(HAND_QUICK).ok).toBe(true);
  expect(validateCard({ ...HAND_QUICK, effects: [{ ...HAND_QUICK.effects[0], from: ['hand', 'gy'] }] }).ok).toBe(true);
  expect(validateCard({ ...HAND_QUICK, effects: [{ ...HAND_QUICK.effects[0], from: 'moon' }] }).ok).toBe(false);
});

test('hiệu ứng from: hand kích hoạt được khi lá ở trên tay', () => {
  const s = scenario({ db, phase: 'main1', p0: { hand: ['test-hand-quick'] } });
  expect(canActivate(s, 0, uid(s, 0, 'hand', 0), 0)).toBe(true);
});

// B-13: seed 120002 (The Early Adopter), seed 120008 (Plot twist, STZ đầy).
test.each([0, 5])('hiệu ứng quái trên tay giữ lá ở tay cho đến khi resolve (%i ô Phép/Bẫy đã dùng)', occupied => {
  const stz = Array.from({ length: occupied }, () => ({ id: 'khau-nghiep', set: true }));
  const s = scenario({ db, p0: { hand: ['test-hand-quick'], stz } });
  const monster = uid(s, 0, 'hand');
  const activate = { type: 'activate', uid: monster, effectIndex: 0 } as const;
  expect(legalActions(s, 0)).toContainEqual(activate);
  const activated = applyAction(s, 0, activate);
  expect(activated.events).toContainEqual(expect.objectContaining({ type: 'activateMonsterEffect', card: monster, from: 'hand' }));
  expect(activated.state.cards[monster].zone).toBe('hand');
  expect(activated.state.players[0].stz).toEqual(s.players[0].stz);

  const replied = applyAction(activated.state, 1, { type: 'pass' }).state;
  const resolved = applyAction(replied, 0, { type: 'pass' });
  expect(resolved.state.cards[monster].zone).toBe('mmz');
  expect(resolved.events).toContainEqual({ type: 'specialSummoned', player: 0, card: monster, from: 'hand' });
});

test('hiệu ứng from: hand KHÔNG kích hoạt được khi lá đã ở trên sân (không lặp vô hạn)', () => {
  const s = scenario({ db, phase: 'main1', p0: { mmz: [{ id: 'test-hand-quick' }] } });
  expect(canActivate(s, 0, uid(s, 0, 'mmz', 0), 0)).toBe(false);
});

test('hiệu ứng quái không khai báo from vẫn chỉ dùng được trên sân như trước', () => {
  const onField = scenario({ db, phase: 'main1', p0: { mmz: [{ id: 'test-field-quick' }] } });
  expect(canActivate(onField, 0, uid(onField, 0, 'mmz', 0), 0)).toBe(true);
  const inHand = scenario({ db, phase: 'main1', p0: { hand: ['test-field-quick'] } });
  expect(canActivate(inHand, 0, uid(inHand, 0, 'hand', 0), 0)).toBe(false);
});
