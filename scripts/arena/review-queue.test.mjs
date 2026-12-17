import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { resolve } from 'node:path'
import { Script } from 'node:vm'
import { reviews } from './review.mjs'
import { buildQueue, renderQueue, selectItems } from './review-queue.mjs'

test('the worklist contains each unresolved active print exactly once, including missing images without sources', () => {
  const queue = buildQueue()
  const live = Object.entries(reviews).filter(([,r]) => r.status !== 'held')
  assert.equal(queue.active, live.length)
  const expected = live.filter(([,r]) => r.status !== 'confirmed' || r.art !== 'match')
  assert.deepEqual(queue.items.map(i => i.code).sort(), expected.map(([code]) => code).sort())
  const groups = Object.keys(queue.groups).map(group => selectItems(queue.items, {group}))
  assert.equal(groups.flat().length, expected.length)
  assert.equal(groups[0].length, live.filter(([,r]) => r.art === 'pending').length)
  assert.equal(groups[1].length, live.filter(([,r]) => r.art === 'unclear').length)
  assert.equal(groups[2].length, live.filter(([,r]) => r.art === 'match' && r.status !== 'confirmed').length)
  assert.ok(groups[0].every(i => !i.image))
})

const cards = [{id:'first',code:'A1'}, {id:'second',code:'B1'}, {id:'other',code:'C1'}, {id:'hidden',code:'D',held:true}]
const decks = [
  { id:'a', name:'Mèo', main:['first','first','second'], extra:['first','other'] },
  { id:'b', name:'Chó', main:[], extra:['second'] }
]
const entry = {status:'partial', art:'pending', sources:[], meme:'', name:'Đầu đàn'}
test('portable queue includes only verified current thumbnails, with no disk dependency', () => {
  const queue = buildQueue()
  const html = renderQueue(queue, resolve('arena/out/offline.html'), 'embed')
  const images = [...html.matchAll(/data:image\/webp;base64,([a-zA-Z0-9+/=]+)/g)]
  const visible = queue.items.filter(item => item.image)
  assert.equal(images.length, visible.length)
  for (const [i, match] of images.entries()) {
    const hash = createHash('sha256').update(Buffer.from(match[1], 'base64')).digest('hex')
    assert.equal(hash, reviews[visible[i].code].sha256)
  }
  assert.match(html, /img-src data:/)
})
const rows = { A1:entry, B1:{...entry, name:'Trời ơi', status:'unresolved'}, C1:{...entry, status:'confirmed',art:'match'}, D:{...entry,status:'held'} }
test('distinct deck reach precedes copies, including duplicates in the extra deck', () => {
  const {items} = buildQueue(cards, decks, rows)
  assert.deepEqual(selectItems(items).map(i => [i.code,i.copies]), [['B1',2],['A1',3]])
  assert.equal(selectItems(items, {order:'copies'})[0].code, 'A1')
  assert.equal(selectItems(items, {query:'meo dau dan'})[0].code, 'A1')
  assert.equal(selectItems(items, {query:'TROI', deck:'b', status:'unresolved', group:'pending'}).length, 1)
  assert.equal(selectItems(items, {deck:'b', status:'partial'}).length, 0)
  assert.throws(() => buildQueue(cards, [{...decks[0], main:['hidden']}], rows), /đã rút/)
  assert.throws(() => buildQueue(cards, [decks[0], decks[0]], rows), /Trùng mã bộ/)
})

test('the offline page pins its script and never embeds private image paths or raw HTML from notes', () => {
  const queue = buildQueue(cards, decks, rows)
  const output = resolve('arena/out/work list/review.html')
  queue.items[0].note = '</script><img src=https://example.org/>'
  queue.items[0].image = 'first'
  const page = renderQueue(queue, output)
  const opening = '<script>'
  const start = page.indexOf(opening)
  const end = page.indexOf('</script>')
  assert.ok(start >= 0 && end > start + opening.length)
  assert.equal(page.lastIndexOf(opening), start)
  assert.equal(page.lastIndexOf('</script>'), end)
  const script = page.slice(start + opening.length, end)
  assert.doesNotThrow(() => new Script(script))
  assert.ok(page.includes('sha256-' + createHash('sha256').update(script.replace(/\r\n?/g,'\n')).digest('base64')))
  assert.ok(page.includes('../../../public/cards/first.webp'))
  assert.ok(!page.includes(queue.items[0].note))
  assert.ok(!renderQueue(queue, output, false).includes('.webp'))
  queue.items[0].image = '../private'
  assert.throws(() => renderQueue(queue, output))
})
