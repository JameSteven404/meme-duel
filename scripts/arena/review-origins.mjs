// node scripts/arena/review-origins.mjs [output-directory]
// Offline cross-check. A previous print for a pending card is never a replacement.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { labels, reviews, reviewUrl } from './review.mjs'

const root = resolve(import.meta.dirname, '../..')
const destination = resolve(process.argv[2] || join(root, 'arena/out/guide'))
const read = name => JSON.parse(readFileSync(join(root, name), 'utf8'))
const hash = name => createHash('sha256').update(readFileSync(join(root, name))).digest('hex')
const credits = read('public/cards/credits.json')
const originals = read('arena/data/originals.json')
const plans = read('arena/data/illustrations.json')
const candidates = 'public/cards/_candidates'
const byFile = new Map()
for (const file of readdirSync(join(root, candidates)).sort()) {
  if (!/^manifest.*\.json$/.test(file)) continue
  for (const card of read(join(candidates, file)).cards || []) {
    for (const candidate of card.candidates || []) {
      if (!byFile.has(candidate.file)) byFile.set(candidate.file, [])
      byFile.get(candidate.file).push({ ...candidate, manifest: file })
    }
  }
}

const rows = []
for (const { code, art, held } of read('arena/data/source.json').cards) {
  const review = reviews[code]
  if (held || (review.art === 'match' && review.status === 'confirmed')) continue
  const pending = review.art === 'pending'
  const record = credits[art]
  const source = originals[code]
  const page = reviewUrl(record?.page)
  const image = reviewUrl(record?.url)
  const inReview = page && review.sources.some(url => reviewUrl(url) === page)
  // Keep code and image slug separate. Several old records lack their deck prefix.
  const mismatch = !!record && record.code !== code
  let match
  if (source) {
    assert.match(art, /^[a-z0-9_-]+$/)
    assert.match(source.file, /^[a-z0-9-]+\.webp$/)
    assert.equal(hash(join(candidates, source.file)), source.original, code + ' · ảnh gốc đã đổi')
    assert.equal(hash('public/cards/' + art + '.webp'), source.printed, code + ' · bản in đã đổi')
    if (!pending) assert.equal(review.sha256, source.printed, code + ' · hồ sơ khác bản in')
    match = (byFile.get(source.file) || []).find(row =>
      page && reviewUrl(row.page) === page && image && reviewUrl(row.url) === image)
  }
  let action
  if (pending) action = plans[code]?.memo || 'Tìm ảnh thay thế và kiểm tra lại.'
  else if (!page) action = 'Tìm nơi đăng đúng ảnh, tách riêng tư liệu về câu đùa.'
  else if (!match || mismatch) action = 'Đối chiếu lại ghi công với tệp gốc trước khi dùng liên kết.'
  else if (review.art === 'unclear') action = 'So khung hình và chữ trên ảnh với trang đăng và ghi chú.'
  else action = 'Tìm bản gốc và cách cộng đồng dùng lại, đối chiếu với tên in.'
  rows.push({ code, pending, page, match, mismatch, inReview, source, fields: [
    code, review.name, labels.art[review.art], labels.status[review.status], action,
    pending ? 'Ảnh cũ, không dùng' : 'Bản in hiện tại', page, image, record?.code,
    !record ? 'Thiếu ghi công' : mismatch ? 'Mã khác' : 'Cùng mã',
    !page ? '' : inReview ? 'Đã có' : 'Chưa có', record?.license,
    source?.file, match?.manifest, source?.original, source?.printed || review.sha256,
    review.note, review.sources.join(' | ')
  ] })
}

// Quote cells and neutralise spreadsheet formulas in free text.
function cell(value) {
  const text = String(value ?? '').replace(/[\r\n\t]+/g, ' ')
  return '"' + (/^\s*[=+@-]/.test(text) ? "'" : '') + text.replaceAll('"', '""') + '"'
}
const header = [
  'Mã', 'Tên in', 'Ảnh', 'Nhận diện', 'Việc cần làm', 'Phạm vi ghi công',
  'Trang ghi công', 'Liên kết tệp trong ghi công', 'Mã ghi công', 'Đối chiếu mã',
  'Trang đã có trong hồ sơ', 'Nhãn giấy phép chưa kiểm chứng', 'Tệp đối chứng',
  'Bảng khớp cả hai URL', 'SHA256 đối chứng', 'SHA256 bản in web', 'Ghi chú duyệt', 'Tư liệu nhận diện'
]
const table = [header, ...rows.map(row => row.fields)]
assert(table.every(row => row.length === header.length))
const summary = [
  '# Đối chiếu nguồn ảnh của ' + rows.length + ' lá cần duyệt',
  '',
  '[Mở bảng theo mã lá](nguon-anh.csv). Lọc theo cột **Phạm vi ghi công** trước khi xem nguồn.',
  '',
  '| Nhóm | Số lá | Có trang ghi công | Khớp hai URL và hai tệp | Trang chưa có trong hồ sơ |',
  '|---|---:|---:|---:|---:|'
]
for (const pending of [false, true]) {
  const group = rows.filter(row => row.pending === pending)
  const count = predicate => group.filter(predicate).length
  summary.push('| ' + [pending ? 'Ảnh cũ đã ẩn' : 'Bản in hiện tại', group.length,
    count(r => r.page), count(r => r.match && !r.mismatch), count(r => r.page && !r.inReview)].join(' | ') + ' |')
}
const codes = predicate => rows.filter(predicate).map(r => r.code).sort().join(', ') || 'Không có'
summary.push('',
  '- **Thiếu trang ghi công** — ' + codes(r => !r.page) + '.',
  '- **Mã ghi công khác mã lá** — ' + codes(r => r.mismatch) + '.',
  '- **Bản in hiện tại cần kiểm lại chuỗi đối chứng** — ' + codes(r => !r.pending && (!r.match || r.mismatch)) + '.',
  '',
  'Bảng kiểm ngoại tuyến ghép mã ảnh trong source.json với credits.json. Để tính là khớp, mã lá phải trùng, bảng ứng viên phải có cả URL trang và URL tệp trùng với ghi công, đồng thời SHA-256 của tệp đối chứng và bản in WebP phải khớp originals.json.',
  '',
  'Các trang chưa có trong hồ sơ là đầu mối để kiểm tra thủ công. Chưa kiểm tra khả năng truy cập, tác giả, quyền sử dụng hay ý nghĩa meme qua các liên kết này. Không đưa ảnh cũ đã ẩn trở lại game. Dùng cột **Việc cần làm** để tìm đúng chi tiết còn thiếu.', '')
mkdirSync(destination, { recursive: true })
writeFileSync(join(destination, 'nguon-anh.csv'), '\uFEFF' + table.map(row => row.map(cell).join(',')).join('\r\n') + '\r\n')
writeFileSync(join(destination, 'nguon-anh.md'), summary.join('\n'))
console.log(summary.join('\n'))
