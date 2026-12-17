import { nextRandom, shuffle } from '../../src/engine/rng';

// Kết quả từ a52a52f để bắt cả trường hợp hai lần chạy cùng lệch so với ván cũ.
test.each([
  [0, 1144304738, 1831565813],
  [42, 2581720956, 1831565855],
  [0x7fffffff, 1842962257, -315917836],
  [0x80000000, 3524353788, -315917835],
  [0xffffffff, 3850105811, 1831565812],
])('phát lại đúng giá trị và trạng thái Mulberry32 từ seed %i', (seed, bits, state) => {
  expect(nextRandom(seed)).toEqual([bits / 2 ** 32, state]);
});

test('xáo bài giữ nguyên thứ tự và trạng thái sau bảy bước của ván cũ', () => {
  expect(shuffle([1, 2, 3, 4, 5, 6, 7, 8], 7)).toEqual([[5, 7, 2, 3, 4, 6, 8, 1], -63941190]);
});
