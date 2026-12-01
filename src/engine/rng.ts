/** mulberry32: trả về [giá trị trong [0,1), trạng thái RNG kế tiếp]. */
export function nextRandom(rng: number): [value: number, nextRng: number] {
  const next = (rng + 0x6d2b79f5) | 0;
  let t = Math.imul(next ^ (next >>> 15), next | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return [((t ^ (t >>> 14)) >>> 0) / 4294967296, next];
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
