/// <reference types="vite/client" />
// Ảnh lá bài cho các trang design: ảnh chính thức public/cards/<id>.webp nếu có, không thì ảnh ứng viên tốt nhất
// trong public/cards/_candidates/manifest*.json (ứng viên đầu tiên mà note không bắt đầu bằng "audit-reject").
// Gộp manifest giống design/images-review.ts: sắp theo tên file, manifest sau ghi đè lá trùng id.
//
// Manifest nặng ~2,7 MB nên KHÔNG nhúng vào bundle: lúc build chỉ lấy danh sách tên file (glob không eager,
// không gọi loader), lúc chạy mới tải từ public/ rồi rút còn bảng id → ảnh.
import type { CardView } from '../../src/ui/card';

interface Candidate { file: string; note?: string | null }
interface Entry { id: string; name?: string; meme?: string | null; candidates?: Candidate[]; skip?: string | null }
export interface CardImage { src: string; meme?: string }

const BASE = import.meta.env.BASE_URL;
const MANIFESTS = Object.keys(import.meta.glob('../../public/cards/_candidates/manifest*.json')).sort();
const OFFICIAL = new Set(
  Object.keys(import.meta.glob('../../public/cards/*.webp')).map((p) => p.split('/').pop()!.replace(/\.webp$/, '')),
);
const publicUrl = (p: string) => BASE + p.replace(/^(\.\.\/)+public\//, '');

const slug = (s: string) =>
  s.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

let cache: Promise<Map<string, CardImage>> | null = null;

/** Bảng id (và slug tên) → ảnh. Tải một lần, các lần gọi sau dùng lại. Manifest hỏng/thiếu thì bỏ qua file đó. */
export function loadCardImages(): Promise<Map<string, CardImage>> {
  cache ??= (async () => {
    const byId = new Map<string, Entry>();
    const lists = await Promise.all(
      MANIFESTS.map((p) =>
        fetch(publicUrl(p))
          .then((r) => (r.ok ? (r.json() as Promise<{ cards?: Entry[] }>) : { cards: [] }))
          .catch(() => ({ cards: [] as Entry[] })),
      ),
    );
    for (const m of lists) for (const e of m.cards ?? []) byId.set(e.id, e);
    const out = new Map<string, CardImage>();
    for (const e of byId.values()) {
      const pick = (e.candidates ?? []).find((c) => !(c.note ?? '').startsWith('audit-reject'));
      const src = OFFICIAL.has(e.id) ? `${BASE}cards/${e.id}.webp` : pick ? `${BASE}cards/_candidates/${pick.file}` : undefined;
      const img: CardImage = { src: src ?? '', meme: e.meme ?? undefined };
      out.set(e.id, img);
      if (e.name) out.set(`name:${slug(e.name)}`, img);
    }
    for (const id of OFFICIAL) if (!out.has(id)) out.set(id, { src: `${BASE}cards/${id}.webp` });
    return out;
  })();
  return cache;
}

/** Gắn ảnh + tên meme vào lá (theo id, không có thì theo tên). Trả lá mới, không sửa lá gốc. */
export function withImage<T extends CardView>(c: T, map: Map<string, CardImage>): T {
  const hit = map.get(c.id) ?? map.get(`name:${slug(c.name)}`);
  if (!hit) return c;
  return { ...c, image: c.image ?? (hit.src || undefined), meme: c.meme ?? hit.meme };
}

/** Trang dùng lá mẫu: vẽ ngay, khi bảng ảnh tải xong thì gắn ảnh vào chính các lá đó rồi gọi `redraw`. */
export function attachImages(cards: CardView[], redraw: () => void): void {
  void loadCardImages().then((map) => {
    for (const c of cards) {
      const n = withImage(c, map);
      c.image = n.image;
      c.meme = n.meme;
    }
    redraw();
  });
}
