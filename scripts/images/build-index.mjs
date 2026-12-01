// Sinh public/cards/_candidates/index.json gọn cho UI: { "<id>": { file, meme, name } }.
// Quy tắc chọn giống design/data/card-images.ts: gộp manifest*.json theo thứ tự tên file (file sau ghi đè lá trùng id),
// lấy ứng viên đầu tiên mà note không bắt đầu bằng "audit-reject". Lá không có ứng viên hợp lệ thì file = null.
// Dùng: node scripts/images/build-index.mjs   (fetch.mjs tự gọi sau mỗi lần ghi manifest)
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const DIR = resolve(import.meta.dirname, '../../public/cards/_candidates');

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
    for (const e of m.cards ?? []) byId.set(e.id, e);
  }
  const index = {};
  for (const e of [...byId.values()].sort((a, b) => a.id.localeCompare(b.id))) {
    index[e.id] = { file: pick(e.candidates), meme: e.meme ?? null, name: e.name ?? null };
  }
  writeFileSync(join(dir, 'index.json'), JSON.stringify(index));
  return index;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const idx = buildIndex();
  const n = Object.values(idx);
  console.log(`index.json: ${n.length} lá, ${n.filter((x) => x.file).length} có ảnh`);
}
