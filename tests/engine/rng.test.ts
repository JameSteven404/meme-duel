import { nextRandom, shuffle } from '../../src/engine/rng';

test('mulberry32 tất định', () => {
  const [a, r1] = nextRandom(42); const [b] = nextRandom(42);
  expect(a).toBe(b); expect(a).toBeGreaterThanOrEqual(0); expect(a).toBeLessThan(1);
  expect(nextRandom(r1)[0]).not.toBe(a);
});
test('shuffle tất định và giữ đủ phần tử', () => {
  const [x] = shuffle([1,2,3,4,5,6,7,8], 7); const [y] = shuffle([1,2,3,4,5,6,7,8], 7);
  expect(x).toEqual(y); expect([...x].sort()).toEqual([1,2,3,4,5,6,7,8]);
});
