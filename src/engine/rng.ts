/**
 * Mulberry32 chỉ dùng cho mô phỏng. Giữ nguyên chuỗi và trạng thái int32
 * để phát lại ván cũ, kể cả khi seed ban đầu được lấy từ Web Crypto.
 */
export function nextRandom(rng: number): [value: number, nextRng: number] {
  const next = (rng + 0x6d2b79f5) | 0;
  const t = Math.imul(next ^ (next >>> 15), next | 1);
  // Hai bước trộn cùng một trạng thái. XOR giữ lại 32 bit thấp của tổng.
  let mixed = Math.imul(t ^ (t >>> 7), t | 61);
  mixed += t;
  mixed ^= t;
  return [((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296, next];
}

/** Fisher–Yates tất định; không sửa mảng đầu vào. */
export function shuffle<T>(arr: T[], rng: number): [T[], number] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const [r, n] = nextRandom(rng);
    rng = n;
    const j = Math.floor(r * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return [out, rng];
}
