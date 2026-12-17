import { describe, expect, it } from 'vitest';
import { isRoomCode, randomCode } from '../../src/net/peer';

describe('randomCode', () => {
  it('luôn ra mã phòng hợp lệ 6 ký tự', () => {
    for (let i = 0; i < 500; i++) expect(isRoomCode(randomCode())).toBe(true);
  });
});
