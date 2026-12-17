import { expect, it } from 'vitest';
import { roomInput } from '../../design/room-input';

it('chuyển mã hợp lệ được tự điền sang chữ hoa', () => {
  expect(roomInput('k7q2xm')).toEqual({ code: 'K7Q2XM', error: '' });
});
it.each(['AB', 'ABC#DE', 'AB&X=1', 'AB%2FC', 'AB0CDE', 'AB1CDE', 'ABICDE', 'ABLCDE', 'ABOCDE', 'ABCßD', 'abcdefg'])(
  'không trả mã dùng để chuyển trang nếu nhập %s', value => {
    const result = roomInput(value);
    expect(result.code).toBe('');
    expect(result.error).not.toBe('');
  },
);
