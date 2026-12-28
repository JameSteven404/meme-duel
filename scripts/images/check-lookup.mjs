// Kiểm cách tra ảnh lá: mọi lá phải ra ĐÚNG ảnh của chính nó.
// Quy tắc chuẩn (phiên chính chốt): tra theo id thật trong index.json; chỉ khi không có id mới dùng tên rút gọn,
// và nếu tên rút gọn trùng nhiều lá thì KHÔNG lấy ảnh (để nền mặc định).
// Dùng: node scripts/images/check-lookup.mjs [catalog.json]
//   catalog.json: [{ id, name }] là danh sách lá mà bộ đọc của bạn dùng (design, gacha, demo...). Bỏ trống thì
//   lấy chính các lá trong index.json. Thoát mã 1 nếu có lá tra sai.
import assert from 'node:assert/strict';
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
  assert(r({ id: 'thi-mat-cuoi', name: 'Thì? :)' }).file === 'tmc-1.webp', 'tra theo id');
  assert(r({ id: 'thi-2', name: 'Thì? :)' }) === null, 'slug trùng thì không lấy ảnh');
}

if (import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop())) {
  const index = JSON.parse(readFileSync(resolve(import.meta.dirname, '../../public/cards/_candidates/index.json'), 'utf8'));
  const catalog = process.argv[2] ? JSON.parse(readFileSync(process.argv[2], 'utf8')) : Object.entries(index).map(([id, v]) => ({ id, name: v.name }));
  const r = makeResolver(index);
  const groups = new Map();
  for (const [id, v] of Object.entries(index)) { const k = slug(v.name); groups.set(k, [...(groups.get(k) ?? []), id]); }
  const collide = [...groups].filter(([, ids]) => ids.length > 1);
  const collideSet = new Set(collide.map(([k]) => k));
  const exact = (n) => String(n ?? '').normalize('NFC').toLowerCase().replace(/\s+/g, '');
  /** So tên: theo slug; riêng slug bị trùng nhiều lá thì phải giống nguyên văn (slug("Thì? :)") === slug("Thì?")). */
  const sameName = (a, b) => slug(a) === slug(b) && (!collideSet.has(slug(a)) || exact(a) === exact(b));
  // Lá có id khác index (id kho bài = slug tên hiện tại, index giữ id cũ) mà khớp đúng MỘT lá cùng tên rút gọn: đúng, chỉ ghi chú.
  const wrong = [], viaName = [], noImage = [];
  for (const c of catalog) {
    const hit = r(c);
    if (index[c.id]) {
      if (hit?.id !== c.id) wrong.push(`${c.id} → ${hit?.id ?? 'không ảnh'}`);
      // id có trong index nhưng là của lá tên khác: bộ đọc đặt sai id (lỗi "Thì? :)" mang id "thi").
      else if (sameName(index[c.id].name, c.name) === false) wrong.push(`${c.id} ("${c.name}") trỏ tới lá "${index[c.id].name}"`);
      continue;
    }
    if (!hit) noImage.push(`${c.id} ("${c.name}")`);
    else if (slug(index[hit.id].name) === slug(c.name)) viaName.push(`${c.id} = ${hit.id}`);
    else wrong.push(`${c.id} ("${c.name}") → ${hit.id}`);
  }
  console.log(`${catalog.length} lá kiểm, ${collide.length} tên rút gọn bị trùng (không được tra theo tên): ${collide.map(([k, ids]) => `${k}=[${ids.join(',')}]`).join(' ')}`);
  if (viaName.length) console.log(`Khớp qua tên rút gọn duy nhất, đúng ảnh dù id khác index (${viaName.length}): ${viaName.join(', ')}`);
  if (noImage.length) console.log(`Không có trong index, sẽ hiện nền mặc định (${noImage.length}):\n  ` + noImage.join('\n  '));
  if (wrong.length) console.log(`TRA SAI (${wrong.length}):\n  ` + wrong.join('\n  '));
  process.exit(wrong.length ? 1 : 0);
}
