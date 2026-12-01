// Tải ảnh ứng viên cho lá bài, kiểm tra là ảnh thật, chuẩn hoá về webp rộng tối đa 840px (giữ tỉ lệ, không crop,
// không phóng to) ≤ ~250KB, ghi manifest. Crop vuông do người duyệt chọn trên trang duyệt, áp khi gắn ảnh chính thức.
// Dùng: node scripts/images/fetch.mjs <cards.json> <research-dir> <raw-dir> [manifest-name] [tag]
//   manifest-name mặc định manifest.json; phiên mở rộng dùng manifest-expansion-XX.json (trang duyệt gộp mọi manifest*.json).
//   cards.json: [{ code, meme, system, file, view: CardView }]
//   research-dir: các file out-*.json [{ id, code, candidates: [{url,page,license,note}], skip }]
//   raw-dir: thư mục tạm NGOÀI repo để giữ file gốc.
// Ghi ra public/cards/_candidates/<id>-<n>.webp và public/cards/_candidates/manifest.json (gộp với manifest cũ).
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync, statSync, unlinkSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { buildIndex } from './build-index.mjs';

// tag: chèn vào tên file ứng viên (<id>-<tag><n>.webp) để không đè ảnh của manifest khác cùng id.
const [cardsPath, researchDir, rawDir, manName = 'manifest.json', tag = ''] = process.argv.slice(2);
if (!/^[a-z0-9]*$/.test(tag)) throw new Error('tag chỉ gồm a-z0-9');
if (!/^manifest[\w.-]*\.json$/.test(manName)) throw new Error('Tên manifest phải dạng manifest*.json');
if (!rawDir) throw new Error('Thiếu tham số: <cards.json> <research-dir> <raw-dir>');
const OUT = resolve(import.meta.dirname, '../../public/cards/_candidates');
const W = 840, MAX_H = 1260, MAX_BYTES = 250 * 1024, MAX_DL = 25 * 1024 * 1024;
mkdirSync(OUT, { recursive: true });
mkdirSync(rawDir, { recursive: true });

/** Nhận diện ảnh qua magic bytes. SVG/HTML bị loại (không nằm trong danh sách). */
export function sniff(b) {
  if (b.length < 12) return null;
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpg';
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (b.subarray(0, 6).toString('latin1') === 'GIF87a' || b.subarray(0, 6).toString('latin1') === 'GIF89a') return 'gif';
  if (b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP') return 'webp';
  return null;
}
// tự kiểm tra
console.assert(sniff(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg">')) === null, 'svg phải bị loại');
console.assert(sniff(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0])) === 'jpg', 'jpg');

/** Thử lại khi máy chủ báo 429/503 (Wikimedia hay giới hạn tần suất). */
async function download(url) {
  for (const wait of [0, 8000, 20000, 45000]) {
    if (wait) await new Promise((r) => setTimeout(r, wait));
    try { return await downloadOnce(url); } catch (e) { if (!/HTTP (429|503)/.test(e.message)) throw e; }
  }
  throw new Error('HTTP 429 sau nhiều lần thử');
}

async function downloadOnce(url) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 25000);
  try {
    const r = await fetch(url, {
      signal: ctl.signal,
      redirect: 'follow',
      // Wikimedia đòi UA ghi rõ công cụ (UA chung chung bị 429); CDN báo Việt thì cần UA kiểu trình duyệt + Referer.
      headers: /wikimedia\.org/.test(url)
        ? { 'User-Agent': 'MemeDuelImageFetcher/1.0 (https://github.com/jamesteven404/meme-duel; open-source card game)', Accept: 'image/*' }
        : { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36', Accept: 'image/avif,image/webp,image/*,*/*;q=0.5', Referer: new URL(url).origin + '/' },
    });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const len = Number(r.headers.get('content-length') ?? 0);
    if (len > MAX_DL) throw new Error('quá lớn');
    const b = Buffer.from(await r.arrayBuffer());
    if (b.length > MAX_DL) throw new Error('quá lớn');
    return b;
  } finally {
    clearTimeout(t);
  }
}

/** Kích thước gốc (khung đầu) qua ffprobe. */
function dims(src) {
  const out = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0:s=x', src]).toString().trim();
  const [w, h] = out.split(/\r?\n/)[0].split('x').map(Number);
  if (!w || !h) throw new Error('không đọc được kích thước');
  return { w, h };
}

/** Thu về rộng ≤ 840px (cao ≤ 1260px), giữ tỉ lệ, không phóng to; hạ chất lượng từ 90 tới khi ≤ 250KB. */
function toWebp(src, dst) {
  for (const q of [90, 88, 85, 80, 75, 70]) {
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', src, '-frames:v', '1',
      '-vf', `scale='min(${W},iw)':'min(${MAX_H},ih)':force_original_aspect_ratio=decrease:flags=lanczos`,
      '-c:v', 'libwebp', '-quality', String(q), '-compression_level', '6', dst]);
    if (statSync(dst).size <= MAX_BYTES) return q;
  }
  return 70; // shortcut: ảnh rất chi tiết có thể vượt 250KB một chút ở q70; chấp nhận thay vì làm mờ thêm.
}

const cards = JSON.parse(readFileSync(cardsPath, 'utf8'));
// Vòng sau ghi đè vòng trước: out2-*.json thắng out-*.json cho cùng id.
const research = readdirSync(researchDir).filter((f) => /^out\d*-.*\.json$/.test(f)).sort((a, b) => b.localeCompare(a))
  .flatMap((f) => JSON.parse(readFileSync(join(researchDir, f), 'utf8')));
/** hash ảnh gốc → id lá đầu tiên dùng nó, để đánh dấu ảnh trùng giữa các lá. */
const seen = new Map();
const manPath = join(OUT, manName);
const manifest = existsSync(manPath) ? JSON.parse(readFileSync(manPath, 'utf8')) : { cards: [] };
const SYS = { 'Hội AE': 'Hội Anh Em' };

for (const c of cards) {
  const id = c.view.id;
  const r = research.find((x) => x.id === id);
  const entry = {
    id, code: c.code, name: c.view.name, meme: c.meme, system: SYS[c.system] ?? c.system, file: c.file,
    view: c.view, origin: r?.origin ?? null, candidates: [], skip: r?.skip ?? (r ? null : 'chưa tìm'), failed: [],
  };
  let n = 0;
  for (const cand of r?.candidates ?? []) {
    if (n >= 3) break;
    try {
      const b = await download(cand.url);
      const ext = sniff(b);
      if (!ext) throw new Error('không phải file ảnh');
      const hash = createHash('sha1').update(b).digest('hex');
      if (r.candidates.some((x, k) => k < r.candidates.indexOf(cand) && x.hash === hash)) throw new Error('trùng ứng viên trước');
      cand.hash = hash;
      const dupOf = seen.get(hash) ?? null;
      if (!dupOf) seen.set(hash, id);
      const raw = join(rawDir, `${id}-${tag}${n + 1}.${ext}`);
      writeFileSync(raw, b);
      const file = `${id}-${tag}${n + 1}.webp`;
      const { w, h } = dims(raw);
      const quality = toWebp(raw, join(OUT, file));
      n++;
      // lowRes: cạnh ngắn < 840px nghĩa là ô ảnh vuông 2x sẽ bị phóng to khi hiển thị.
      entry.candidates.push({ file, url: cand.url, page: cand.page ?? null, license: cand.license ?? null, note: cand.note ?? '', seen: cand.seen === true, context: cand.context ?? null,
        width: w, height: h, lowRes: Math.min(w, h) < W, quality, bytes: statSync(join(OUT, file)).size, dupOf });
    } catch (e) {
      entry.failed.push({ url: cand.url, error: String(e.message ?? e) });
    }
  }
  entry.skip = entry.candidates.length ? null : (entry.skip ?? "tải ứng viên lỗi");
  const i = manifest.cards.findIndex((x) => x.id === id);
  if (i >= 0) manifest.cards[i] = entry; else manifest.cards.push(entry);
  console.log(`${c.code.padEnd(6)} ${id.padEnd(28)} ${entry.candidates.length} ảnh${entry.failed.length ? `, ${entry.failed.length} lỗi` : ''}`);
}
writeFileSync(manPath, JSON.stringify(manifest, null, 1));
buildIndex(); // giữ index.json gọn cho UI khớp với manifest
const ok = manifest.cards.filter((x) => x.candidates.length).length;
console.log(`Xong: ${ok}/${manifest.cards.length} lá có ảnh.`);
