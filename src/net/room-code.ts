// Bỏ 0/O, 1/I/L để đọc mã qua điện thoại không nhầm.
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const CODE_LENGTH = 6;

export const normalizeCode = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, '');
export const isRoomCode = (s: string) => s.length === CODE_LENGTH && [...s].every(ch => ALPHABET.includes(ch));

export function randomCode(): string {
  // Bỏ phần dư của 2^32 để mọi ký tự có xác suất bằng nhau (tránh lệch do phép %).
  const limit = 2 ** 32 - (2 ** 32 % ALPHABET.length);
  const samples = new Uint32Array(CODE_LENGTH);
  let code = '';
  while (code.length < CODE_LENGTH) {
    for (const n of crypto.getRandomValues(samples)) {
      if (n >= limit) continue;
      code += ALPHABET[n % ALPHABET.length];
      if (code.length === CODE_LENGTH) break;
    }
  }
  return code;
}
