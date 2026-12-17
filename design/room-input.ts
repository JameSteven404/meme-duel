import { isRoomCode } from '../src/net/room-code';

// Kiểm tra cả giá trị trình duyệt tự điền, kể cả khi không có sự kiện input.
export function roomInput(value: string) {
  const code = value.toUpperCase();
  if (/^[a-zA-Z0-9]{6}$/.test(value) && isRoomCode(code)) return { code, error: '' };
  const error = value.length === 6
    ? 'Mã phòng chỉ dùng A–Z và 2–9, trừ I, L và O.'
    : `Mã phòng có 6 ký tự chữ/số (đang có ${value.length}).`;
  return { code: '', error };
}
