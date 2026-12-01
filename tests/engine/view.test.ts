import { viewFor } from '../../src/engine';
import { scenario, uid } from '../helpers/scenario';

test('viewFor ẩn tay và lá úp của đối thủ, bộ bài, nhưng lộ lá ngửa', () => {
  const s = scenario({
    p0: { hand: ['thi'], deck: ['vo-tri'], mmz: [{ id: 'vo-tri', faceDown: true }] },
    p1: { hand: ['bao-thu'], deck: ['vo-tri'], mmz: [{ id: 'oi-doi-oi' }, { id: 'khum-quan-tam', faceDown: true }],
      stz: [{ id: 'test-cost-spell', set: true }] },
  });
  const v = viewFor(s, 0);
  const json = JSON.stringify(v);
  expect(json).not.toContain('bao-thu');
  expect(json).not.toContain('khum-quan-tam');
  expect(json).not.toContain('test-cost-spell');
  expect(v.cards[uid(s, 1, 'hand', 0)]).toEqual({ uid: uid(s, 1, 'hand', 0), hidden: true });
  expect(v.cards[uid(s, 1, 'deck', 0)]).toEqual({ uid: uid(s, 1, 'deck', 0), hidden: true });
  expect(v.cards[uid(s, 0, 'deck', 0)]).toEqual({ uid: uid(s, 0, 'deck', 0), hidden: true });
  expect(json).toContain('oi-doi-oi');
  expect(json).toContain('"thi"'); // tay mình
  expect(v.cards[uid(s, 0, 'mmz', 0)]).toMatchObject({ defId: 'vo-tri' }); // lá úp của mình
  expect(v).not.toHaveProperty('db');
  expect(v).not.toHaveProperty('rng');
  expect(v).not.toHaveProperty('seed');
});
