// Kiểm cách tra ảnh lá: mọi lá phải ra ĐÚNG ảnh của chính nó.
// Quy tắc chuẩn (phiên chính chốt): tra theo id thật trong index.json; chỉ khi không có id mới dùng tên rút gọn,
// và nếu tên rút gọn trùng nhiều lá thì KHÔNG lấy ảnh (để nền mặc định).
// Dùng: node scripts/images/check-lookup.mjs [catalog.json]
//   catalog.json: [{ id, name }] là danh sách lá mà bộ đọc của bạn dùng (design, gacha, demo...). Bỏ trống thì
//   lấy chính các lá trong index.json. Thoát mã 1 nếu có lá tra sai.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

export const slug = (s) =>
  String(s ?? '').normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Bộ tra chuẩn: trả { id, file } của lá ứng với ảnh, hoặc null. */
export function makeResolver(index) {
  const bySlug = new Map();
  for (const [id, v] of Object.entries(index)) {
    const k = slug(v.name);
    if (k) bySlug.set(k, bySlug.has(k) ? null : id); // null = tên rút gọn trùng nhiều lá
  }
  return ({ id, name }) => {
    if (id && index[id]) return { id, file: index[id].file };
    const hit = bySlug.get(slug(name));
    return hit ? { id: hit, file: index[hit].file } : null;
  };
}

// tự kiểm
{
  const r = makeResolver({ thi: { name: 'Thì?', file: 'thi-1.webp' }, 'thi-mat-cuoi': { name: 'Thì? :)', file: 'tmc-1.webp' } });
  console.assert(r({ id: 'thi-mat-cuoi', name: 'Thì? :)' }).file === 'tmc-1.webp', 'tra theo id');
  console.assert(r({ id: 'thi-2', name: 'Thì? :)' }) === null, 'slug trùng thì không lấy ảnh');
}

if (import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop())) {
  const index = JSON.parse(readFileSync(resolve(import.meta.dirname, '../../public/cards/_candidates/index.json'), 'utf8'));
  const catalog = process.argv[2] ? JSON.parse(readFileSync(process.argv[2], 'utf8')) : Object.entries(index).map(([id, v]) => ({ id, name: v.name }));
  const r = makeResolver(index);
  const groups = new Map();
  for (const [id, v] of Object.entries(index)) { const k = slug(v.name); groups.set(k, [...(groups.get(k) ?? []), id]); }
  const collide = [...groups].filter(([, ids]) => ids.length > 1);
  const wrong = [], missing = [];
  for (const c of catalog) {
    const hit = r(c);
    if (!index[c.id]) missing.push(`${c.id} ("${c.name}")${hit ? ` → đang ra ảnh của ${hit.id}` : ''}`);
    else if (hit?.id !== c.id) wrong.push(`${c.id} → ${hit?.id ?? 'không ảnh'}`);
  }
  console.log(`${catalog.length} lá kiểm, ${collide.length} tên rút gọn bị trùng (không được tra theo tên): ${collide.map(([k, ids]) => `${k}=[${ids.join(',')}]`).join(' ')}`);
  if (missing.length) console.log(`Id không có trong index.json (${missing.length}), bộ đọc phải dùng đúng id kho bài:\n  ` + missing.join('\n  '));
  if (wrong.length) console.log(`Tra sai (${wrong.length}):\n  ` + wrong.join('\n  '));
  process.exit(wrong.length || missing.some((m) => m.includes('→')) ? 1 : 0);
}
