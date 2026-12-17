// Gắn các đợt duyệt ảnh theo thứ tự truyền vào.
// Dùng: node scripts/images/apply-approved.mjs <đợt-1.json> [đợt-2.json ...] [--out <dir>] [--clean]
import {
  closeSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, openSync, readFileSync, readdirSync,
  renameSync, rmdirSync, statSync, unlinkSync, writeFileSync,
} from 'node:fs';
import { createHash } from 'node:crypto';
import { join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { buildIndex } from './build-index.mjs';
import { parseArtAdjustment } from '../../src/ui/card/art-adjustment.ts';

const OUTPUT = resolve(import.meta.dirname, '../../public/cards');
const CANDIDATES = join(OUTPUT, '_candidates');
const SIZE = 840, MAX_BYTES = 250 * 1024;
const CARD_ID = /^[a-z0-9][a-z0-9-]*$/;
const FILE = /^[a-z0-9][a-z0-9-]*\.webp$/;
const SHA256 = /^[a-f0-9]{64}$/;
const ART_FILE = 'art-adjust.json';
const sha256 = (path) => createHash('sha256').update(readFileSync(path)).digest('hex');

/** Bộ lọc ffmpeg cắt về ô vuông theo kiểu người duyệt chọn. */
export function cropFilter(crop = 'center') {
  const sq = "'min(iw,ih)':'min(iw,ih)'";
  const filters = {
    center: 'crop=' + sq,
    top: 'crop=' + sq + ':(iw-ow)/2:0',
    bottom: 'crop=' + sq + ':(iw-ow)/2:ih-oh',
    left: 'crop=' + sq + ':0:(ih-oh)/2',
    right: 'crop=' + sq + ':iw-ow:(ih-oh)/2',
    // Chẵn để bộ lọc yuv420 không làm tròn pad xuống dưới kích thước ảnh đầu vào.
    contain: "pad='ceil(max(iw,ih)/2)*2':'ceil(max(iw,ih)/2)*2':(ow-iw)/2:(oh-ih)/2:black",
  };
  const mode = crop ?? 'center';
  if (!Object.hasOwn(filters, mode)) throw new Error('Kiểu crop lạ: ' + mode);
  return filters[mode] + ",scale='min(" + SIZE + ",iw)':'min(" + SIZE + ",ih)':flags=lanczos";
}

function toSquareWebp(src, dst, crop) {
  const filter = cropFilter(crop);
  for (const q of [88, 84, 80, 75, 70]) {
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', src, '-frames:v', '1', '-vf', filter,
      '-c:v', 'libwebp', '-quality', String(q), '-compression_level', '6', dst], { windowsHide: true });
    if (statSync(dst).size <= MAX_BYTES) return q;
  }
  return 70;
}

function readBatches(paths) {
  if (!paths.length) throw new Error('Cần ít nhất một file kết quả duyệt.');
  return paths.map((path) => {
    const input = JSON.parse(readFileSync(path, 'utf8'));
    const approved = input?.approved ?? (Array.isArray(input?.artAdjust) ? [] : undefined);
    if (!Array.isArray(approved) || !Array.isArray(input?.rejected ?? []) || !Array.isArray(input?.artAdjust ?? [])) {
      throw new Error(path + ' phải có mảng approved hoặc artAdjust; rejected là mảng tuỳ chọn.');
    }
    return { approved, rejected: input.rejected ?? [], artAdjust: input.artAdjust ?? [] };
  });
}

function loadManifests(dir) {
  const byId = new Map();
  for (const file of readdirSync(dir).filter((f) => /^manifest.*\.json$/.test(f)).sort()) {
    let cards;
    try { cards = JSON.parse(readFileSync(join(dir, file), 'utf8')).cards ?? []; }
    catch { console.warn('Bỏ qua ' + file + ' vì JSON hỏng.'); continue; }
    for (const e of cards) {
      const sources = byId.get(e.id)?.sources ?? new Map();
      for (const c of e.candidates ?? []) sources.set(c.file, c);
      byId.set(e.id, { ...e, sources });
    }
  }
  return byId;
}

function readMap(path) {
  if (!existsSync(path)) return new Map();
  const data = JSON.parse(readFileSync(path, 'utf8'));
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('Dữ liệu không hợp lệ ở ' + path);
  return new Map(Object.entries(data));
}

function readArt(path) {
  if (!existsSync(path)) return new Map();
  const rows = JSON.parse(readFileSync(path, 'utf8'));
  if (!Array.isArray(rows)) throw new Error('Dữ liệu không hợp lệ ở ' + path);
  const records = new Map();
  for (const row of rows) {
    const art = parseArtAdjustment(row);
    if (!art || records.has(art.id)) throw new Error('Bản căn ảnh thiếu, sai hoặc trùng mã ở ' + path);
    records.set(art.id, art);
  }
  return records;
}

function creditsMarkdown(credits) {
  const md = (s) => String(s ?? '').replace(/\s+/g, ' ').trim().replace(/[\\|\[\]<>`]/g, '\\$&');
  const link = (value, label) => {
    if (typeof value !== 'string' || !/^https?:\/\//i.test(value) || /[\\\u0000-\u001f\u007f]/.test(value)) return '';
    let url;
    try { url = new URL(value); } catch { return ''; }
    if (url.username || url.password) return '';
    // Không để dấu ngoặc đóng liên kết hoặc dấu | tách ô trong bảng Markdown.
    const href = url.href.replaceAll('(', '%28').replaceAll(')', '%29').replaceAll('|', '%7C');
    return '[' + label + '](' + href + ')';
  };
  const rows = [...credits].sort(([a], [b]) => a.localeCompare(b)).map(([, c]) => {
    const links = [link(c.url, 'ảnh'), link(c.page, 'trang'), link(c.context, 'ngữ cảnh')].filter(Boolean).join(' · ');
    const license = md(c.license) || 'chưa rõ';
    const attribution = [md(c.author), link(c.license_url, license) || license].filter(Boolean).join(' · ');
    return '| ' + [md(c.code), md(c.name), md(c.meme), links, attribution].join(' | ') + ' |';
  });
  return [
    '# Nguồn ảnh lá bài', '',
    'Ảnh meme dùng cho dự án phi lợi nhuận, mã nguồn mở. Bản quyền thuộc về tác giả và chủ sở hữu gốc.',
    'Nếu bạn là chủ sở hữu và muốn gỡ ảnh, hãy mở issue trên GitHub.', '',
    'Ảnh WebP đã được chỉnh khung và đổi kích thước khi cần.', '',
    'Sinh tự động bởi `scripts/images/apply-approved.mjs` từ `credits.json`. ' + rows.length + ' lá.', '',
    '| Mã | Lá | Meme gốc | Nguồn | Tác giả và giấy phép |', '|---|---|---|---|---|', ...rows, '',
  ].join('\n');
}

/** Thay thế từng file bằng rename cùng ổ đĩa, giữ bản cũ để khôi phục nếu một lần ghi thất bại. */
function install(writes, stage) {
  const moved = [];
  try {
    for (const [src, dest] of writes) {
      const backup = existsSync(dest) ? join(stage, 'backup-' + moved.length) : null;
      if (backup) copyFileSync(dest, backup);
      renameSync(src, dest);
      moved.push({ dest, backup });
    }
  } catch (error) {
    const cleanupErrors = [];
    for (const { dest, backup } of moved.reverse()) {
      try { backup ? renameSync(backup, dest) : unlinkSync(dest); }
      catch (err) { cleanupErrors.push(err); }
    }
    if (cleanupErrors.length) {
      throw Object.assign(new AggregateError([error, ...cleanupErrors], 'Khôi phục chưa xong. Bản sao tạm ở ' + stage), { keepStage: true });
    }
    throw error;
  }
}

function applyBatches(batches, options, stage) {
  const { out, candidatesDir, clean } = options;
  const manifests = loadManifests(candidatesDir);
  const credits = readMap(join(out, 'credits.json'));
  const rejected = readMap(join(out, 'rejected.json'));
  const artById = readArt(join(out, ART_FILE));
  const staged = new Map();
  const done = new Set(), problems = [], skipped = [];
  let installed = 0, rejectionChanges = 0;
  let artChanges = 0;

  function setArt(id, art) {
    if (art === null) {
      if (artById.delete(id)) artChanges++;
    } else if (JSON.stringify(artById.get(id)) !== JSON.stringify(art)) {
      artById.set(id, art);
      artChanges++;
    }
  }

  for (const batch of batches) {
    // Những thay đổi này dành cho ảnh đang gắn. Ảnh thay thế được áp sau trong cùng đợt.
    for (const row of batch.artAdjust) {
      const { id, imageSha256, adjustment } = row ?? {};
      const art = adjustment === null ? null : parseArtAdjustment(adjustment);
      if (typeof id !== 'string' || !CARD_ID.test(id) || typeof imageSha256 !== 'string' || !SHA256.test(imageSha256) ||
          (art !== null && art?.id !== id)) {
        problems.push((id ?? '?') + ' · bản căn ảnh hoặc mã kiểm ảnh không hợp lệ.');
        continue;
      }
      const dest = join(out, id + '.webp'), current = staged.get(dest) ?? dest;
      if (!existsSync(current) || sha256(current) !== imageSha256) {
        skipped.push(id);
        continue;
      }
      setArt(id, art);
    }

    for (const a of batch.approved) {
      const { id, file, crop, replaceIfSha256, artAdjust } = a ?? {};
      const art = artAdjust === undefined ? null : parseArtAdjustment(artAdjust);
      if (typeof id !== 'string' || !CARD_ID.test(id) || typeof file !== 'string' || !FILE.test(file) ||
          (replaceIfSha256 !== undefined && (typeof replaceIfSha256 !== 'string' || !SHA256.test(replaceIfSha256))) ||
          (art !== null && art?.id !== id)) {
        problems.push((id ?? '?') + ' · id, file, bản căn ảnh hoặc mã kiểm ảnh không hợp lệ.');
        continue;
      }
      const dest = join(out, id + '.webp');
      const current = staged.get(dest) ?? dest;
      const existing = existsSync(current);
      const canWrite = replaceIfSha256
        ? existing && sha256(current) === replaceIfSha256
        : !existing;
      if (!canWrite) {
        skipped.push(id);
        continue;
      }
      const e = manifests.get(id), cand = e?.sources.get(file);
      const src = join(candidatesDir, file);
      if (!cand || !existsSync(src)) {
        problems.push(id + ' · thiếu ứng viên của lá này (' + file + ').');
        continue;
      }
      const tmp = join(stage, 'image-' + installed + '.webp');
      try {
        let q = null;
        if (art) copyFileSync(src, tmp);
        else q = toSquareWebp(src, tmp, crop);
        staged.set(dest, tmp);
        credits.set(id, {
          name: e.name ?? a.name ?? id, code: e.code ?? a.code ?? null, meme: e.meme ?? null,
          url: cand.url ?? a.url ?? null, page: cand.page ?? a.page ?? null, context: cand.context ?? null,
          author: cand.author ?? null, license_url: cand.license_url ?? null,
          license: cand.license ?? a.license ?? null, crop: art ? null : crop ?? 'center', quality: q,
        });
        setArt(id, art);
        rejected.delete(id);
        done.add(id);
        installed++;
      } catch (err) {
        problems.push(id + ' · ' + String(err.message).split(/\r?\n/)[0]);
      }
    }

    for (const item of batch.rejected) {
      const id = typeof item === 'string' ? item : item?.id;
      if (typeof id !== 'string' || !CARD_ID.test(id)) {
        problems.push('Lá loại có id không hợp lệ.');
        continue;
      }
      const dest = join(out, id + '.webp');
      if (staged.has(dest) || existsSync(dest)) {
        skipped.push(id);
        continue;
      }
      const e = manifests.get(id);
      const files = typeof item === 'string' ? (e?.candidates ?? []).map((c) => c.file) : item.files;
      if (!Array.isArray(files) || files.some((f) => typeof f !== 'string' || !FILE.test(f) || !e?.sources.has(f))) {
        problems.push(id + ' · danh sách ảnh đã loại không hợp lệ.');
        continue;
      }
      const before = rejected.get(id) ?? [];
      const after = [...new Set([...before, ...files])];
      if (after.length !== before.length) {
        rejected.set(id, after);
        rejectionChanges++;
      }
    }
  }

  let cleaned = 0;
  const writes = Array.from(staged, ([dest, src]) => [src, dest]);
  if (staged.size || rejectionChanges) {
    const metadata = [
      ['credits.json', JSON.stringify(Object.fromEntries(credits), null, 1)],
      ['rejected.json', JSON.stringify(Object.fromEntries(rejected), null, 1)],
      ['CREDITS.md', creditsMarkdown(credits)],
    ];
    for (const [file, content] of metadata) {
      const tmp = join(stage, file);
      writeFileSync(tmp, content);
      writes.push([tmp, join(out, file)]);
    }
  }
  if (artChanges) {
    const tmp = join(stage, ART_FILE);
    const rows = [...artById.values()].sort((a, b) => a.id.localeCompare(b.id));
    writeFileSync(tmp, JSON.stringify(rows, null, 2) + '\n');
    writes.push([tmp, join(out, ART_FILE)]);
  }
  if (writes.length) install(writes, stage);
  if (staged.size || rejectionChanges) {
    if (clean) {
      for (const id of done) for (const { file } of manifests.get(id).candidates ?? []) {
        const src = join(candidatesDir, file);
        if (FILE.test(file) && existsSync(src)) { unlinkSync(src); cleaned++; }
      }
    }
    if (out === OUTPUT && candidatesDir === CANDIDATES) buildIndex();
  }
  return { done: [...done], installed, rejectionChanges, artChanges, skipped, cleaned, problems };
}

export function applyApproved(paths, { out = OUTPUT, candidatesDir = CANDIDATES, clean = false } = {}) {
  const batches = readBatches(paths);
  out = resolve(out);
  mkdirSync(out, { recursive: true });
  const lock = join(out, '.apply-approved.lock');
  let fd;
  try { fd = openSync(lock, 'wx'); }
  catch (err) {
    if (err.code === 'EEXIST') throw new Error('Một lượt gắn ảnh khác đang dùng ' + out + '. Thử lại sau khi lượt đó hoàn tất.');
    throw err;
  }
  let stage, keepStage = false;
  try {
    stage = mkdtempSync(join(out, '.apply-approved-'));
    return applyBatches(batches, { out, candidatesDir: resolve(candidatesDir), clean }, stage);
  } catch (err) {
    keepStage = !!err.keepStage;
    throw err;
  } finally {
    try {
      if (stage && !keepStage) {
        for (const file of readdirSync(stage)) unlinkSync(join(stage, file));
        rmdirSync(stage);
      }
    } finally {
      closeSync(fd);
      unlinkSync(lock);
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const paths = [], options = {};
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--out') {
      const dir = args[++i];
      if (!dir || dir.startsWith('--')) throw new Error('Thiếu thư mục sau --out.');
      options.out = dir;
    } else if (args[i] === '--clean') options.clean = true;
    else if (args[i].startsWith('--')) throw new Error('Tham số lạ: ' + args[i]);
    else paths.push(args[i]);
  }
  const result = applyApproved(paths, options);
  console.log('Đã gắn ' + result.done.length + ' lá từ ' + paths.length + ' đợt. Cập nhật loại ảnh cho ' + result.rejectionChanges + ' lượt.');
  if (result.artChanges) console.log('Đã cập nhật ' + result.artChanges + ' lượt căn ảnh.');
  if (result.skipped.length) console.log('Bỏ qua ' + result.skipped.length + ' quyết định đã áp dụng hoặc ảnh chính thức đã đổi.');
  if (options.clean) console.log('Đã dọn ' + result.cleaned + ' ảnh ứng viên.');
  if (result.problems.length) {
    console.error('Lỗi (' + result.problems.length + '):\n  ' + result.problems.join('\n  '));
    process.exitCode = 1;
  }
}
