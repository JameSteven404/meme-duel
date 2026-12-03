// Tự kiểm logic gacha (không đụng tests/ của engine). Chạy: npx tsx design/gacha/selftest.mjs
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { buildCatalog, systemNames } from '../../src/ui/gacha/catalog.ts';
import * as G from '../../src/ui/gacha/gacha.ts';
import { makeResolver } from '../../src/ui/gacha/images.ts';

const r = (f) => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
const FILES = [['v1', 'docs/card-list-v1.md'], ...readdirSync(new URL('../../docs/cards/', import.meta.url))
  .filter((f) => /^expansion-.+\.md$/.test(f)).sort().map((f) => [f.replace(/^expansion-(.+)\.md$/, 'exp-$1'), 'docs/cards/' + f])];
const cat = buildCatalog(FILES.map(([set, f]) => ({ set, md: r(f) })));
// kho đã đóng băng ~1340 lá (~1283 khi ẩn Tổng Tài, ACN); cho xê dịch vài lá khi phiên bài gộp/tách
assert.ok(cat.length > 1250, // trừ các hệ đang ẩn
   'đọc đủ toàn kho: ' + cat.length);
assert.equal(new Set(cat.map((c) => c.id)).size, cat.length, 'id không trùng');
const names = systemNames(FILES.map(([, f]) => r(f)));
const packs = G.packsFor(cat, names);
for (const p of packs) {
  const pool = cat.filter(p.filter);
  assert.ok(pool.some((c) => c.rarity === 'UR'), 'pack có UR: ' + p.id);
  assert.ok(!p.id.startsWith('he:') || names.has(p.id.slice(3)), 'hệ có tên: ' + p.id);
}
for (const c of cat) if (c.kind === 'monster') assert.ok(c.attribute, 'quái có thuộc tính: ' + c.code);

let seed = 42;
const rng = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);

for (const pack of G.PACKS) assert.ok(cat.some(pack.filter), 'pack có lá: ' + pack.id);

const s = G.fresh();
const N = 5000;
s.likes = N * G.PACK_PRICE;
const tally = { N: 0, R: 0, SR: 0, UR: 0 };
let maxNoUR = 0, run = 0, maxNoSR = 0, runSR = 0;
for (let i = 0; i < N; i++) {
  const pulls = G.openPack(s, G.PACKS[0], cat, rng);
  assert.equal(pulls.length, 8);
  assert.notEqual(pulls[7].card.rarity, 'N', 'ô 8 bảo đảm R+');
  for (const p of pulls) tally[p.card.rarity]++;
  run = pulls.some((p) => p.card.rarity === 'UR') ? 0 : run + 1; maxNoUR = Math.max(maxNoUR, run);
  runSR = pulls.some((p) => p.card.rarity === 'SR' || p.card.rarity === 'UR') ? 0 : runSR + 1; maxNoSR = Math.max(maxNoSR, runSR);
}
assert.ok(maxNoUR < G.PITY_UR, `pity UR: chuỗi dài nhất ${maxNoUR}`);
assert.ok(maxNoSR < G.PITY_SR, `pity SR: chuỗi dài nhất ${maxNoSR}`);
const ur = tally.UR / (N * 8);
assert.ok(ur > 0.02 && ur < 0.04, 'tỉ lệ UR ~2,5–3%: ' + ur);
assert.equal(G.openPack({ ...G.fresh(), likes: 50 }, G.PACKS[0], cat, rng), null, 'thiếu Like thì không mở');

// chế tạo / phá
const t = G.fresh();
const ur1 = cat.find((c) => c.rarity === 'UR');
assert.equal(G.craft(t, ur1, rng), null, 'thiếu bụi');
t.dust = 10000;
for (let i = 0; i < 4; i++) G.craft(t, ur1, rng);
assert.equal(G.copies(t, ur1.id), 3, 'tối đa 3 bản');
t.cards[ur1.id] = { base: 5, royal: 1 };
const got = G.dismantleExtras(t, cat);
assert.deepEqual(t.cards[ur1.id], { base: 2, royal: 1 }, 'giữ bản có finish');
assert.equal(got, 3 * G.DUST_FROM.UR);

// tiền
const e = G.fresh();
assert.equal(G.earnDuel(e, true), G.EARN.win + G.EARN.firstWin);
for (let i = 0; i < 20; i++) G.earnDuel(e, true);
assert.equal(e.day.duelLikes, G.EARN.duelCapPerDay, 'trần Like/ngày từ trận');
for (let i = 0; i < 5; i++) G.earnMission(e);
assert.equal(e.day.missions, 3);

// bộ khởi đầu: đủ 40 lá Main, không UR, nhận 1 lần
for (const tag of ['ai-hoi', 'lat-keo', 'ca-khia', 'toang', 'hoi-ae', 'brainrot', 'meo', 'sinh-vien']) { // tong-tai đang ẩn (src/cards/hidden.ts)
  const d = G.starterDeck(cat, tag);
  const byId = new Map(cat.map((c) => [c.id, c]));
  const ex = (c) => ['fusion', 'synchro', 'xyz', 'link'].includes(c.monsterType ?? '');
  const main = [...d].filter(([id]) => !ex(byId.get(id))).reduce((a, [, n]) => a + n, 0);
  assert.equal(main, G.STARTER_MAIN, 'bộ khởi đầu đủ 40: ' + tag);
  assert.ok([...d.keys()].every((id) => byId.get(id).rarity !== 'UR'), 'không UR: ' + tag);
  assert.ok([...d.keys()].filter((id) => ex(byId.get(id)) && byId.get(id).rarity === 'SR').length <= G.STARTER_EXTRA_SR, 'Extra SR tối đa 2: ' + tag);
}
const st = G.fresh();
assert.ok(G.claimStarter(st, cat, 'toang'));
assert.ok(!G.claimStarter(st, cat, 'ai-hoi'), 'chỉ nhận 1 lần');

// tra ảnh: theo id chỉ khi tên khớp; tên rút gọn trùng thì không lấy ảnh ("Thì? :)" không ăn ảnh "Thì?")
{
  const res = makeResolver({ thi: { name: 'Thì?', file: 'a' }, 'thi-mat-cuoi': { name: 'Thì? :)', file: 'b' }, x: { name: 'Lá X', file: 'c', code: 'Q1' } });
  assert.equal(res({ id: 'thi-2', name: 'Thì? :)' }), null);
  assert.equal(res({ id: 'thi', name: 'Thì?' }), 'thi', 'id có trong index và tên khớp');
  assert.equal(res({ id: 'zz', name: 'Khác', code: 'Q1' }), 'x', 'theo mã lá');
}

// tra ảnh trên index thật: lá khớp theo mã phải cùng tên (bỏ dấu câu), để mã lệch không gắn nhầm ảnh lá khác
{
  const idx = JSON.parse(r('public/cards/_candidates/index.json'));
  const res = makeResolver(idx);
  const key = (x) => (x ?? '').normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9]/g, '');
  const wrong = cat.filter((c) => { const id = res(c); return id && key(idx[id].name) !== key(c.name); });
  assert.equal(wrong.length, 0, 'ảnh gắn nhầm: ' + wrong.map((c) => c.code + ' ' + c.name).join(', '));
}

// bản lưu cũ: id "" (ゴゴゴゴ) và "thi-2" chuyển sang id mới, cộng dồn nếu đã có
{
  const old = { ...G.fresh(), cards: { '': { base: 1 }, 'thi-2': { glossy: 1 }, 'thi-mat-cuoi': { glossy: 1 } } };
  const m = G.parseSave(JSON.stringify(old));
  assert.deepEqual(m.cards, { gogogogo: { base: 1 }, 'thi-mat-cuoi': { glossy: 2 } });
}

// xuất / nhập
assert.deepEqual(G.parseSave(JSON.stringify(t)).cards, t.cards);
assert.throws(() => G.parseSave('{"v":1,"likes":-5,"dust":0,"cards":{}}'));
assert.throws(() => G.parseSave('{"v":1,"likes":5,"dust":0,"cards":{"x":{"hack":9}}}'));

console.log('ok', { tally, maxNoUR, maxNoSR, urRate: ur.toFixed(4) });
