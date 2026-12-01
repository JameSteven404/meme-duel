// Ảnh lá thật cho gacha: public/cards/_candidates/index.json (slug tên → file ảnh đã chọn, do phiên card-images giữ).
// Tải lúc chạy (≈220 KB) thay vì nhúng vào bundle. Lỗi mạng thì giữ lá không ảnh (ô ảnh tạm của khung lá).
import type { GachaCard } from './catalog';

interface Entry { file: string | null; meme?: string; name?: string }

const slug = (s: string) =>
  s.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Gắn `image` vào các lá (sửa tại chỗ). Trả số lá có ảnh. */
export async function attachCardImages(catalog: GachaCard[], base = '/'): Promise<number> {
  let idx: Record<string, Entry>;
  try {
    const r = await fetch(`${base}cards/_candidates/index.json`);
    if (!r.ok) return 0;
    idx = await r.json();
  } catch {
    return 0;
  }
  let n = 0;
  for (const c of catalog) {
    const e = idx[c.id] ?? idx[slug(c.name)];
    if (e?.file) { c.image = `${base}cards/_candidates/${e.file}`; n++; }
  }
  return n;
}
