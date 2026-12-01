// Sinh public/cards/_candidates/index.json gọn cho UI: { "<id>": { file, meme, name, code } },
// và review-index.json cho trang duyệt ảnh.
// Quy tắc chọn giống design/data/card-images.ts: gộp manifest*.json theo thứ tự tên file (file sau ghi đè lá trùng id),
// lấy ứng viên đầu tiên mà note không bắt đầu bằng "audit-reject". Lá không có ứng viên hợp lệ thì file = null.
// Dùng: node scripts/images/build-index.mjs   (fetch.mjs tự gọi sau mỗi lần ghi manifest)
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const DIR = resolve(import.meta.dirname, '../../public/cards/_candidates');
/** Manifest ghi đè (audit, fix, fill, phong-an...): manifest.<x>.json. Gốc: manifest.json, manifest-expansion-XX.json. */
const isOverride = (f) => /^manifest\./.test(f) && f !== 'manifest.json';

export function pick(candidates = []) {
  return candidates.find((c) => !(c.note ?? '').startsWith('audit-reject'))?.file ?? null;
}
console.assert(pick([{ file: 'a', note: 'audit-reject: sai' }, { file: 'b', note: 'ok' }]) === 'b', 'bỏ audit-reject');
console.assert(pick([]) === null, 'rỗng');

export function buildIndex(dir = DIR) {
  const byId = new Map();
  for (const f of readdirSync(dir).filter((f) => /^manifest.*\.json$/.test(f)).sort()) {
    let m;
    try { m = JSON.parse(readFileSync(join(dir, f), 'utf8')); } catch { console.warn(`bỏ qua ${f}: JSON hỏng`); continue; }
    // Mã lá lấy từ manifest đầu tiên khai báo id (manifest gốc của file bài); manifest ghi đè hay chép mã cũ.
    for (const e of m.cards ?? []) byId.set(e.id, { ...e, _m: f, code: byId.get(e.id)?.code || e.code, _base: byId.get(e.id)?._base ?? !isOverride(f) });
  }
  // Lá chỉ có trong manifest ghi đè mà mã đã thuộc về lá khác trong manifest gốc = lá đã bị xoá/đổi khỏi file bài.
  const baseCodes = new Set([...byId.values()].filter((e) => e._base && e.code).map((e) => e.code));
  const orphans = [...byId.values()].filter((e) => !e._base && e.code && baseCodes.has(e.code));
  for (const e of orphans) byId.delete(e.id);
  if (orphans.length) console.warn(`Bỏ ${orphans.length} lá đã xoá (chỉ còn trong manifest ghi đè): ${orphans.map((e) => `${e.id}(${e.code})`).join(', ')}`);
  const sorted = [...byId.values()].sort((a, b) => a.id.localeCompare(b.id));
  // code (mã lá) chỉ ghi khi duy nhất: mã trùng mà vẫn ghi thì bộ tra theo mã sẽ ra nhầm lá.
  const codeCount = new Map();
  for (const e of sorted) if (e.code) codeCount.set(e.code, (codeCount.get(e.code) ?? 0) + 1);
  const dupCodes = [...codeCount].filter(([, n]) => n > 1).map(([c]) => c);
  if (dupCodes.length) console.warn(`Mã lá trùng (không ghi code vào index): ${dupCodes.join(', ')}`);
  const index = {};
  // Lá đã có ảnh chính thức (public/cards/<id>.webp, do apply-approved.mjs ghi): file trỏ sang ảnh đó. Các bộ đọc ghép
  // `cards/_candidates/${file}` nên dùng "../<id>.webp" để mọi bộ đọc tự lấy ảnh chính thức, không phải sửa code.
  const official = new Set(readdirSync(resolve(dir, '..')).filter((f) => f.endsWith('.webp')).map((f) => f.slice(0, -5)));
  let rejected = {};
  try { rejected = JSON.parse(readFileSync(resolve(dir, '..', 'rejected.json'), 'utf8')); } catch { /* chưa có */ }
  const usable = (e) => (e.candidates ?? []).filter((c) => !(rejected[e.id] ?? []).includes(c.file));
  for (const e of sorted) index[e.id] = {
    file: official.has(e.id) ? `../${e.id}.webp` : pick(usable(e)), official: official.has(e.id),
    meme: e.meme ?? null, name: e.name ?? null, code: codeCount.get(e.code) === 1 ? e.code : null,
  };
  writeFileSync(join(dir, 'index.json'), JSON.stringify(index));

  // review-index.json: dữ liệu gọn cho trang duyệt (lưới không cần tải 70+ manifest).
  // c = [file, cờ] với cờ: l = low-res, u = chưa ai xem, r = audit-reject; d = id lá đầu tiên đã dùng cùng URL ảnh.
  const firstByUrl = new Map();
  const review = sorted.map((e) => ({
    id: e.id, code: e.code ?? '', name: e.name ?? e.id, sys: e.system ?? '', src: e.file ?? '', m: e._m,
    skip: (e.candidates ?? []).length ? undefined : (e.skip ?? 'chưa có ảnh'),
    c: (e.candidates ?? []).map((c) => {
      const owner = firstByUrl.get(c.url);
      if (!owner && c.url) firstByUrl.set(c.url, e.id);
      const flags = (c.lowRes ? 'l' : '') + (c.seen === false ? 'u' : '') + ((c.note ?? '').startsWith('audit-reject') ? 'r' : '');
      const dup = owner && owner !== e.id ? owner : (c.dupOf ?? undefined);
      return dup ? [c.file, flags, dup] : flags ? [c.file, flags] : [c.file];
    }),
  }));
  writeFileSync(join(dir, 'review-index.json'), JSON.stringify(review));
  return index;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const idx = buildIndex();
  const n = Object.values(idx);
  console.log(`index.json: ${n.length} lá, ${n.filter((x) => x.file).length} có ảnh`);
}
