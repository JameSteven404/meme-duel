import type { CardDef } from '../../src/cards/schema';
import { applyAction } from '../../src/engine/apply';
import { runAction, seqsOf } from '../../src/engine/effects/actions';
import { advancePhase } from '../../src/engine/phases';
import { moveCard } from '../../src/engine/zones';
import { scenario, uid } from '../helpers/scenario';

const cat: CardDef = {
  id: 'meo', name: 'Mèo', kind: 'monster', monsterType: 'effect', level: 3, atk: 1000, def: 1000,
  tags: ['meo'], effects: [], destructionCounter: { name: 'mang', oncePerTurn: true },
};

test('quái bị loại bỏ tạm trở về ở End Phase trong cùng thế và phát sự kiện triệu hồi', () => {
  let s = scenario({ db: [cat], p0: { mmz: [{ id: 'meo', pos: 'def' }] } });
  const meo = uid(s, 0, 'mmz');
  const seq = s.cards[meo].moveSeq;
  const event = runAction(s, { source: meo, controller: 0, targets: [], targetSeqs: [] },
    { type: 'banishTemporary', target: { select: 'self' }, returnAt: 'endPhase' });
  expect(event).toContainEqual(expect.objectContaining({ type: 'banished', card: meo }));
  expect(s.cards[meo].zone).toBe('banished');
  const result = applyAction(s, 0, { type: 'nextPhase' });
  s = result.state;
  expect(s.phase).toBe('end');
  expect(s.cards[meo]).toMatchObject({ zone: 'mmz', position: 'def', moveSeq: seq + 2 });
  expect(result.events).toContainEqual(expect.objectContaining({ type: 'returnedFromBanish', card: meo }));
  expect(result.events).toContainEqual(expect.objectContaining({ type: 'specialSummoned', card: meo }));
});

test('lá đã chuyển khỏi vùng loại bỏ không được mang về khi đến hạn', () => {
  const s = scenario({ db: [cat], p0: { mmz: [{ id: 'meo' }] } });
  const meo = uid(s, 0, 'mmz');
  runAction(s, { source: meo, controller: 0, targets: [], targetSeqs: [] },
    { type: 'banishTemporary', target: { select: 'self' }, returnAt: 'endPhase' });
  moveCard(s, meo, 'gy');
  moveCard(s, meo, 'banished');
  expect(advancePhase(s).some(e => e.type === 'returnedFromBanish')).toBe(false);
  expect(s.cards[meo].zone).toBe('banished');
});

test('counter thay lần phá đầu, lần thứ hai cùng lượt dùng luật phá bình thường', () => {
  const s = scenario({ db: [cat], p0: { mmz: [{ id: 'meo' }] }, p1: { mmz: [{ id: 'meo' }] } });
  const [meo, foe] = [uid(s, 0, 'mmz'), uid(s, 1, 'mmz')];
  s.cards[meo].namedCounters = { mang: 2 };
  const ctx = { source: foe, controller: 1 as const, targets: [meo], targetSeqs: seqsOf(s, [meo]) };
  expect(runAction(s, ctx, { type: 'destroy' })).toEqual([]);
  expect(s.cards[meo].namedCounters).toEqual({ mang: 1 });
  expect(runAction(s, ctx, { type: 'destroy' })).toContainEqual(expect.objectContaining({ type: 'destroyed', card: meo }));
  expect(s.cards[meo].zone).toBe('gy');
});
