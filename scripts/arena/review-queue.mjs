// node scripts/arena/review-queue.mjs path/to/Duyet-meme.html [--no-thumbnails | --embed]
// Offline worklist. The original review remains authoritative.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { identityTable, labels, reviews } from './review.mjs'

const root = fileURLToPath(new URL('../../', import.meta.url))
const read = name => JSON.parse(readFileSync(resolve(root, 'arena/data', name + '.json'), 'utf8'))
const groups = { pending:'Chờ ảnh', unclear:'Cần so ảnh', source:'Ảnh khớp, cần nguồn' }

export function buildQueue(cards = read('source').cards, decks = read('presets').decks, rows = reviews) {
  const active = cards.filter(c => !c.held)
  const counts = new Map(active.map(c => [c.id, []]))
  assert.equal(counts.size, active.length, 'Trùng ID trong kho')
  assert.equal(new Set(decks.map(d => d.id)).size, decks.length, 'Trùng mã bộ')
  for (const { id, name, main, extra } of decks) {
    const copies = new Map()
    for (const card of [...main, ...extra]) copies.set(card, (copies.get(card) || 0) + 1)
    for (const [card, n] of copies) {
      assert.ok(counts.has(card), id + ' dùng lá đã rút hoặc thiếu trong kho ' + card)
      counts.get(card).push({ id, name, copies:n })
    }
  }
  const tasks = new Map(identityTable(rows).map(r => [r.code, r]))
  const items = []
  for (const { id, code, art } of active) {
    const r = rows[code]
    assert.ok(r && r.status !== 'held', code + ' thiếu hồ sơ đang chơi')
    if (r.art === 'match' && r.status === 'confirmed') continue
    const group = r.art === 'match' ? 'source' : r.art
    assert.ok(Object.hasOwn(groups, group), code + ' sai trạng thái ảnh')
    const { alias, need, ticket } = tasks.get(code)
    const used = counts.get(id)
    items.push({ code, name:r.name, alias, meme:r.meme, note:r.note, sources:r.sources, ticket, need,
      group, status:r.status, image:r.sha256 ? art : '', decks:used, copies:used.reduce((s,d) => s+d.copies, 0) })
  }
  assert.equal(new Set(items.map(i => i.code)).size, items.length, 'Trùng mã trong danh sách')
  return { active:active.length, decks:decks.map(({id,name}) => ({id,name})), items, groups, status:labels.status }
}

// Shared by node tests and the exported file. Count decks and card copies separately.
export function selectItems(items, { query='', group='', status='', deck='', order='' } = {}) {
  const fold = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replaceAll('đ','d')
  const terms = fold(query).trim().split(/\s+/)
  const compare = (a,b) => a.code.localeCompare(b.code, 'en', {numeric:true})
  return items.filter(i => {
    if ((group && i.group !== group) || (status && i.status !== status) ||
        (deck && !i.decks.some(d => d.id === deck))) return false
    const match = fold([i.code, i.name, i.alias, i.meme, i.ticket, ...i.decks.map(d => d.name)].join(' '))
    return terms.every(t => match.includes(t))
  }).sort((a,b) => {
    if (order === 'code') return compare(a,b)
    if (order === 'copies') return b.copies-a.copies || compare(a,b)
    if (order === 'sources') return a.sources.length-b.sources.length || compare(a,b)
    return b.decks.length-a.decks.length || b.copies-a.copies || compare(a,b)
  })
}

function start(data) {
  const { groups, items, decks, status } = data
  const byId = id => document.getElementById(id)
  function add(parent, tag, text, cls) {
    const el = document.createElement(tag)
    if (text) el.textContent = text
    if (cls) el.className = cls
    parent.append(el)
    return el
  }
  function link(parent, url, text) {
    const anchor = add(parent, 'a', text)
    anchor.href = url
    anchor.target = '_blank'
    anchor.rel = 'noreferrer noopener'
    return anchor
  }
  const issues = { PT27:11, 'CE1-CKG2':12 }
  function row(item) {
    const { code, name, image, group, ticket, need, note, sources, meme } = item
    const card = document.createElement('details')
    const summary = add(card, 'summary')
    const thumb = add(summary, 'div', '—', 'thumb')
    if (image) {
      const img = add(thumb, 'img')
      img.alt = 'Ảnh in của ' + code
      img.loading = 'lazy'
      img.onerror = () => img.remove()
      img.src = image
    }
    const about = add(summary, 'div')
    add(about, 'small', code + (ticket ? '   ·   ' + ticket : ''))
    add(about, 'strong', name)
    add(about, 'span', groups[group], group)
    const frequency = add(summary, 'div', '', 'freq')
    add(frequency, 'strong', item.decks.length + ' bộ')
    add(frequency, 'small', item.copies + ' bản')
    const body = add(card, 'div', '', 'body')
    add(body, 'strong', status[item.status] + (meme ? ' · ' + meme : ''))
    add(body, 'p', note)
    if (need) add(body, 'p', need, 'need')
    if (image) link(body, image, 'Xem ảnh in')
    if (Object.hasOwn(issues, code)) link(body, 'https://github.com/JameSteven404/meme-duel/issues/' + issues[code], 'GitHub #' + issues[code])
    for (const [index,url] of sources.entries()) link(body, url, (index+1) + ' · ' + new URL(url).hostname.replace(/^www\./,''))
    add(body, 'p', item.decks.map(d => d.name + ' × ' + d.copies).join('   ·   ') || 'Chưa có trong bộ mẫu', 'muted')
    return card
  }
  for (const [key,label] of Object.entries(groups)) {
    byId('group').add(new Option(label + ' (' + items.filter(i => i.group === key).length + ')', key))
  }
  for (const [key,label] of Object.entries(status)) {
    if (items.some(i => i.status === key)) byId('status').add(new Option(label, key))
  }
  for (const d of decks) byId('deck').add(new Option(d.name, d.id))
  const form = byId('filters')
  const cards = new Map(items.map(i => [i.code,row(i)]))
  let visible
  function update() {
    visible = selectItems(items, Object.fromEntries(new FormData(form)))
    byId('list').replaceChildren(...visible.map(i => cards.get(i.code)))
    byId('count').textContent = visible.length + ' / ' + items.length + ' lá cần duyệt'
    byId('empty').hidden = !!visible.length
    byId('save').disabled = !visible.length
  }
  form.oninput = update
  form.onsubmit = e => e.preventDefault()
  byId('clear').onclick = () => { form.reset(); update(); byId('query').focus() }
  byId('save').onclick = () => {
    const tasks = visible.map(i => ({ code:i.code, name:i.name, ticket:i.ticket, task:groups[i.group],
      evidence:status[i.status], note:i.note, need:i.need, sources:i.sources, decks:i.decks, proposedSource:'', comment:'' }))
    const blob = new Blob([JSON.stringify(tasks, null, 2)], {type:'application/json'})
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'Meme-Duel-' + tasks.length + '-la.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 3000)
  }
  update()
}

export function renderQueue(queue, output, thumbnails=true) {
  const folder = relative(dirname(output), resolve(root,'public/cards'))
  const embed = thumbnails === 'embed'
  if (thumbnails && !embed && isAbsolute(folder)) throw Error('Xuất cùng ổ với kho hoặc dùng --no-thumbnails')
  const path = folder.split(sep).map(encodeURIComponent).join('/') || '.'
  const items = queue.items.map(i => {
    if (i.image) assert.match(i.image, /^[a-z0-9_-]+$/)
    if (embed && i.image) {
      const bytes = readFileSync(resolve(root,'public/cards',i.image + '.webp'))
      assert.equal(createHash('sha256').update(bytes).digest('hex'), reviews[i.code].sha256)
      return {...i, image:'data:image/webp;base64,' + bytes.toString('base64')}
    }
    return { ...i, image:thumbnails && i.image ? path + '/' + i.image + '.webp' : '' }
  })
  const json = JSON.stringify({...queue, items}).replaceAll('<','\\u003c')
  const script = selectItems.toString() + '\n(' + start.toString() + ')(' + json + ')'
  const pin = createHash('sha256').update(script.replace(/\r\n?/g,'\n')).digest('base64')
  return `<!DOCTYPE html>
<html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src ${embed ? 'data:' : "file: 'self'"}; style-src 'unsafe-inline'; script-src 'sha256-${pin}'; base-uri 'none'; form-action 'none'">
<title>Meme Duel · Duyệt ảnh và nguồn</title>
<style>
*{box-sizing:border-box}body{background:#f5f5ef;color:#142d34;max-width:940px;margin:auto;font:16px/1.5 system-ui,sans-serif;padding:30px 16px 80px}
h1{font-size:clamp(1.7rem,5vw,2.5rem);line-height:1.15;margin:12px 0}p{margin:8px 0 12px}
small,label{font-weight:650;font-size:.83rem;color:#466069}header small{color:#00685c;letter-spacing:.1em}
form,.bar{display:flex;flex-wrap:wrap;gap:10px;align-items:end}form{margin-top:22px}label{flex:1 0 178px;min-width:0}label:first-child{flex-basis:100%}
input,select,button{font:1rem system-ui;padding:10px;border-radius:8px;color:inherit;background:white;border:1px solid #91a5a1}
input,select{display:block;width:100%;margin-top:4px}button,summary{cursor:pointer}button:hover,summary:hover{background:#edf8f2}
button:last-child{background:#0a6257;color:#fff}button:disabled{opacity:.6}*:focus-visible{outline:3px solid #0764ca}
.bar{align-items:center;margin:20px 0}.bar strong{margin-right:auto}details{background:white;border:1px solid #d4dfda;border-radius:12px;margin-bottom:8px}
summary{display:grid;grid-template-columns:74px 1fr auto 18px;align-items:center;gap:14px;border-radius:12px;padding:12px;overflow-wrap:anywhere}
summary::-webkit-details-marker{display:none}summary:after{content:'+';font-size:1.35rem}details[open] summary:after{content:'−'}
.thumb{display:grid;position:relative;place-items:center;background:#edf1ee;aspect-ratio:1;border-radius:7px;overflow:hidden}
img{width:100%;height:100%;object-fit:contain;position:absolute;background:#edf1ee}summary strong{display:block;font-size:1.05rem}
.freq{text-align:right;white-space:nowrap}summary span{display:inline-block;font-size:.81rem;font-weight:600;border-radius:5px;padding:2px 8px;margin-top:5px}
.pending{background:#faead6;color:#864308}.unclear{background:#f1e7fa;color:#653983}.source{background:#e1f2ef;color:#045349}
.body{border-top:1px solid #e2ede8;padding:16px 20px;overflow-wrap:anywhere}.need{border-left:3px solid #39806a;padding-left:12px}
a{display:inline-block;color:#005f83;margin:0 16px 5px 0}.muted{color:#466069;font-size:.91rem}
@media(max-width:560px){summary{grid-template-columns:48px 1fr auto 12px;padding:9px;gap:8px}.bar strong{width:100%}summary strong{font-size:.95rem}}
</style><main>
<header><small>MEME DUEL · ${queue.active} LÁ ĐANG CHƠI</small><h1>Duyệt ảnh và nguồn meme</h1>
<p>Chọn một lá để xem ghi chú và tư liệu. Ưu tiên lá có mặt trong nhiều bộ mẫu, sau đó xét tổng số bản trong cả bộ chính và bộ phụ.</p>
<p class="muted">Ảnh in chỉ để đối chiếu. Mở liên kết nguồn cần Internet. Tải danh sách đã lọc để ghi nguồn mới vào proposedSource và nhận xét vào comment. Dữ liệu game giữ nguyên.</p></header>
<form id="filters" autocomplete="off">
<label>Tìm lá<input name="query" id="query" type="search" placeholder="Tên, mã lá, bộ bài hoặc số nhận ảnh…"></label>
<label>Việc cần làm<select name="group" id="group"><option value="">Tất cả công việc</option></select></label>
<label>Nguồn meme<select name="status" id="status"><option value="">Mọi trạng thái</option></select></label>
<label>Bộ mẫu<select name="deck" id="deck"><option value="">Cả ${queue.decks.length} bộ</option></select></label>
<label>Sắp xếp<select name="order"><option value="">Nhiều bộ nhất</option><option value="copies">Nhiều bản nhất</option><option value="sources">Ít nguồn nhất</option><option value="code">Mã lá</option></select></label>
</form><div class="bar"><strong id="count" role="status"></strong><button id="clear">Xóa lọc</button><button id="save">Tải danh sách JSON</button></div>
<noscript>Cần bật JavaScript để duyệt danh sách.</noscript>
<p id="empty" hidden>Không có lá nào khớp. Hãy xóa lọc hoặc thử từ khóa khác.</p><section id="list" aria-label="Lá cần duyệt"></section>
</main><script>${script}</script></html>\n`
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const output = resolve(process.argv[2] || 'arena/out/Duyet-meme.html')
  assert.match(output, /\.html$/i)
  const queue = buildQueue()
  mkdirSync(dirname(output), { recursive:true })
  writeFileSync(output, renderQueue(queue, output, process.argv.includes('--embed') ? 'embed' : !process.argv.includes('--no-thumbnails')))
  console.log(output, queue.items.length, '/', queue.active)
}
