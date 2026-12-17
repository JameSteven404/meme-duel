import { afterEach, describe, expect, it, vi } from 'vitest';
import { isRoomCode, joinRoom, normalizeCode, randomCode } from '../../src/net/peer';

describe('randomCode', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('luôn ra mã phòng hợp lệ 6 ký tự', () => {
    for (let i = 0; i < 500; i++) expect(isRoomCode(randomCode())).toBe(true);
  });

  it('bỏ cả bốn số dư ngoài miền đồng đều và giữ ký tự đã chọn khi lấy thêm mẫu', () => {
    // 2^32 = 31 × 138547332 + 4. Mẫu hợp lệ cuối cùng phải ra ký tự 9.
    const batches = [[0xfffffffc, 0, 0xfffffffd, 1, 0xfffffffe, 0xfffffffb], [0xffffffff, 2, 3, 4, 5, 6]];
    vi.stubGlobal('crypto', {
      getRandomValues(samples: Uint32Array) {
        samples.set(batches.shift()!);
        return samples;
      },
    });
    expect(randomCode()).toBe('AB9CDE');
    expect(batches).toHaveLength(0);
  });
});

it('bộ lọc trên trang chủ và khi kết nối dùng cùng bảng mã', async () => {
  expect(normalizeCode('ab-c 234')).toBe('ABC234');
  expect(isRoomCode('ABC234')).toBe(true);
  for (const code of ['ABC23', 'ABC2345', 'ABC234/', 'ABCL01', 'abc234']) {
    expect(isRoomCode(code)).toBe(false);
    await expect(joinRoom(code)).rejects.toThrow(/Mã phòng/);
  }
});
