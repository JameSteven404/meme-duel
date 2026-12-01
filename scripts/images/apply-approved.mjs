// Gắn ảnh đã duyệt thành ảnh chính thức.
// Dùng: node scripts/images/apply-approved.mjs <approved.json> [--out <dir>] [--clean]
//   approved.json: file "Xuất kết quả" của design/images-review.html: { approved: [{ id, file, crop, ... }], rejected: [id] }
//   --out   thư mục ghi ảnh (mặc định public/cards). Dùng thư mục tạm để chạy thử.
//   --clean xoá ảnh ứng viên (_candidates) của các lá đã gắn. Chỉ chạy khi đã duyệt xong hẳn: ảnh vẫn còn trong lịch sử git.
// Ghi ra: <out>/<id>.webp (vuông, cạnh ≤ 840px, không phóng to, webp q88→70 ≤ ~250KB),
//         <out>/credits.json (id → nguồn, gộp với lần chạy trước) và <out>/CREDITS.md (sinh lại từ credits.json).
import { readFileSync, writeFileSync, readdirSync, existsSync, statSync, unlinkSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { buildIndex } from './build-index.mjs';

const CAND = resolve(import.meta.dirname, '../../public/cards/_candidates');
const args = process.argv.slice(2);
const approvedPath = args.find((a) => !a.startsWith('--') && args[args.indexOf(a) - 1] !== '--out');
const OUT = resolve(args.includes('--out') ? args[args.indexOf('--out') + 1] : resolve(import.meta.dirname, '../../public/cards'));
const CLEAN = args.includes('--clean');
if (!approvedPath) throw new Error('Dùng: node scripts/images/apply-approved.mjs <approved.json> [--out <dir>] [--clean]');
const SIZE = 840, MAX_BYTES = 250 * 1024;

/** Bộ lọc ffmpeg cắt về ô vuông theo kiểu người duyệt chọn. */
export function cropFilter(crop) {
  const sq = "'min(iw,ih)':'min(iw,ih)'";
  const f = {
    center: `crop=${sq}`,
    top: `crop=${sq}:(iw-ow)/2:0`,
    bottom: `crop=${sq}:(iw-ow)/2:ih-oh`,
    left: `crop=${sq}:0:(ih-oh)/2`,
    right: `crop=${sq}:iw-ow:(ih-oh)/2`,
    // làm tròn lên số chẵn: yuv420 làm tròn kích thước xuống, ảnh cạnh lẻ sẽ thành "pad nhỏ hơn ảnh" và lỗi.
    contain: "pad='ceil(max(iw,ih)/2)*2':'ceil(max(iw,ih)/2)*2':(ow-iw)/2:(oh-ih)/2:black",
  }[crop ?? 'center'];
  if (!f) throw new Error(`Kiểu crop lạ: ${crop}`);
  return `${f},scale='min(${SIZE},iw)':'min(${SIZE},ih)':flags=lanczos`;
}
console.assert(cropFilter('top').startsWith('crop='), 'crop top');
console.assert(cropFilter('contain').startsWith('pad='), 'contain');

function toSquareWebp(src, dst, crop) {
  for (const q of [88, 84, 80, 75, 70]) {
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', src, '-frames:v', '1', '-vf', cropFilter(crop),
      '-c:v', 'libwebp', '-quality', String(q), '-compression_level', '6', dst]);
    if (statSync(dst).size <= MAX_BYTES) return q;
  }
  return 70;
}

// Gộp manifest giống trang duyệt để lấy thông tin nguồn.
const byId = new Map();
for (const f of readdirSync(CAND).filter((f) => /^manifest.*\.json$/.test(f)).sort()) {
  try { for (const e of JSON.parse(readFileSync(join(CAND, f), 'utf8')).cards ?? []) byId.set(e.id, e); }
  catch { console.warn(`bỏ qua ${f}: JSON hỏng`); }
}

const input = JSON.parse(readFileSync(approvedPath, 'utf8'));
if (!Array.isArray(input.approved)) throw new Error('approved.json thiếu mảng "approved"');
mkdirSync(OUT, { recursive: true });
const creditsPath = join(OUT, 'credits.json');
const credits = existsSync(creditsPath) ? JSON.parse(readFileSync(creditsPath, 'utf8')) : {};
const done = [], problems = [];

for (const a of input.approved) {
  // approved.json là file người dùng gửi lại: kiểm tra tên trước khi đụng tới đĩa.
  if (!/^[a-z0-9][a-z0-9-]*$/.test(a.id ?? '') || !/^[a-z0-9][a-z0-9-]*\.webp$/.test(a.file ?? '')) { problems.push(`${a.id}: id/file không hợp lệ`); continue; }
  const src = join(CAND, a.file);
  if (!existsSync(src)) { problems.push(`${a.id}: thiếu ${a.file}`); continue; }
  const e = byId.get(a.id);
  const cand = e?.candidates?.find((c) => c.file === a.file);
  try {
    const q = toSquareWebp(src, join(OUT, `${a.id}.webp`), a.crop);
    credits[a.id] = {
      name: e?.name ?? a.name ?? a.id, code: e?.code ?? a.code ?? null, meme: e?.meme ?? null,
      url: cand?.url ?? a.url ?? null, page: cand?.page ?? a.page ?? null, context: cand?.context ?? null,
      license: cand?.license ?? a.license ?? null, crop: a.crop ?? 'center', quality: q,
    };
    done.push(a.id);
  } catch (err) {
    try { unlinkSync(join(OUT, `${a.id}.webp`)); } catch { /* chưa có file */ } // không để lại file rỗng/hỏng
    problems.push(`${a.id}: ${String(err.message).split(/\r?\n/)[0]}`);
  }
}

writeFileSync(creditsPath, JSON.stringify(credits, null, 1));
// Lá bị loại: ghi lại mọi ảnh ứng viên lúc loại, để build-index không đưa chúng vào game; ảnh thêm sau vẫn được dùng.
const rejPath = join(OUT, 'rejected.json');
const rejected = existsSync(rejPath) ? JSON.parse(readFileSync(rejPath, 'utf8')) : {};
for (const id of input.rejected ?? []) {
  if (!/^[a-z0-9][a-z0-9-]*$/.test(id)) continue;
  rejected[id] = [...new Set([...(rejected[id] ?? []), ...(byId.get(id)?.candidates ?? []).map((c) => c.file)])];
}
for (const id of done) delete rejected[id]; // lá đã gắn ảnh thì không còn là bị loại
writeFileSync(rejPath, JSON.stringify(rejected, null, 1));
const md = (s) => String(s ?? '').replace(/\|/g, '\\|').replace(/\s+/g, ' ').trim();
const link = (u, t) => (u && /^https?:\/\//.test(u) ? `[${t}](${u})` : '');
const rows = Object.entries(credits).sort(([a], [b]) => a.localeCompare(b)).map(([id, c]) =>
  `| ${md(c.code)} | ${md(c.name)} | ${md(c.meme)} | ${[link(c.url, 'ảnh'), link(c.page, 'trang'), link(c.context, 'ngữ cảnh')].filter(Boolean).join(' · ')} | ${md(c.license) || 'chưa rõ'} |`);
writeFileSync(join(OUT, 'CREDITS.md'), `# Nguồn ảnh lá bài

Ảnh meme dùng cho dự án phi lợi nhuận, mã nguồn mở. Bản quyền thuộc về tác giả và chủ sở hữu gốc.
Nếu bạn là chủ sở hữu và muốn gỡ ảnh, hãy mở issue trên GitHub.

Sinh tự động bởi \`scripts/images/apply-approved.mjs\` từ \`credits.json\`. ${rows.length} lá.

| Mã | Lá | Meme gốc | Nguồn | Giấy phép |
|---|---|---|---|---|
${rows.join('\n')}
`);

if (CLEAN) {
  let n = 0;
  for (const id of done) for (const c of byId.get(id)?.candidates ?? []) {
    const p = join(CAND, c.file);
    if (/^[a-z0-9][a-z0-9-]*\.webp$/.test(c.file) && existsSync(p)) { unlinkSync(p); n++; }
  }
  console.log(`--clean: đã xoá ${n} ảnh ứng viên của ${done.length} lá đã gắn.`);
}
if (OUT === resolve(import.meta.dirname, '../../public/cards')) buildIndex();

console.log(`Đã gắn ${done.length}/${input.approved.length} lá vào ${OUT}.`);
if (problems.length) console.log(`Lỗi (${problems.length}):\n  ` + problems.join('\n  '));
if (input.rejected?.length) console.log(`Lá bị loại cần tìm ảnh khác (${input.rejected.length}): ${input.rejected.join(', ')}`);
