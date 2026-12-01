// Demo kinh tế: Ví / Nhiệm vụ / Duel Pass / Cửa hàng. Ví thật ở src/economy, mở pack dùng thẳng mã của phiên gacha.
import '../base.css';
import './economy.css';
import { buildCatalog, type GachaCard } from '../../src/ui/gacha/catalog';
import * as G from '../../src/ui/gacha/gacha';
import { playOpening, renderPack } from '../../src/ui/gacha/open';
import * as W from '../../src/economy/wallet';
import { withGachaSave } from '../../src/economy/gacha-bridge';
import {
  ACHIEVEMENTS, COSMETIC_KIND, DUEL, COSMETICS, CURRENCY, DAILY_POOL, PASS, WEEKLY_POOL, passReward,
  type Currency, type Reward,
} from '../../src/economy/content';
import v1 from '../../docs/card-list-v1.md?raw';
import e1 from '../../docs/cards/expansion-01.md?raw';
import e2 from '../../docs/cards/expansion-02.md?raw';
import e3 from '../../docs/cards/expansion-03.md?raw';
import e4 from '../../docs/cards/expansion-04.md?raw';
import s1 from '../../docs/balance/scores-v1.md?raw';
import s2 from '../../docs/balance/scores-expansion.md?raw';

const catalog = buildCatalog(
  [{ set: 'v1', md: v1 }, { set: 'exp-01', md: e1 }, { set: 'exp-02', md: e2 }, { set: 'exp-03', md: e3 }, { set: 'exp-04', md: e4 }],
  [s1, s2],
);

const store = (() => { try { return localStorage; } catch { return null; } })();
// Đồng hồ giả để thử reset ngày/tuần: "Qua ngày mới" cộng thêm 1 ngày.
let offsetDays = Number(sessionStorage.getItem('ec:offset') ?? 0);
const now = () => new Date(Date.now() + offsetDays * 864e5);

let s = W.load(store, now());
const gsave = G.load(store);
const persist = () => { W.save(store, s); G.save(store, gsave); };
W.roll(s, now());

const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
const fmtReward = (r: Reward) => [
  ...(['like', 'dust', 'flex'] as Currency[]).filter((c) => r[c]).map((c) => `${r[c]} ${CURRENCY[c].icon}`),
  r.xp ? `${r.xp} XP` : '',
  r.cosmetic ? '🎁 ' + (COSMETICS.find((c) => c.id === r.cosmetic)?.name ?? '') : '',
].filter(Boolean).join(' · ');

const root = document.getElementById('app')!;
root.innerHTML = `<main class="ec">
  <header class="ec-bar"><h1 class="meme-title">Ví Meme</h1><div class="ec-coins" aria-live="polite"></div></header>
  <div class="panel ec-sim"><span>Giả lập (chưa có engine):</span>
    <button class="btn btn--sm" data-sim="checkin">Điểm danh</button>
    <button class="btn btn--sm" data-sim="win-bot">Thắng bot</button>
    <button class="btn btn--sm" data-sim="win-friend">Thắng bạn</button>
    <button class="btn btn--sm" data-sim="loss">Thua</button>
    <button class="btn btn--sm" data-sim="day">Qua ngày mới ⏭</button>
    <button class="btn btn--sm btn--ghost" data-sim="reset">Xoá ví</button>
  </div>
  <nav class="ec-tabs" role="tablist"></nav>
  <section class="ec-body"></section>
</main>`;

const TABS = [['missions', 'Nhiệm vụ'], ['pass', 'Duel Pass'], ['shop', 'Cửa hàng'], ['wallet', 'Ví']] as const;
type Tab = (typeof TABS)[number][0];
let tab: Tab = (sessionStorage.getItem('ec:tab') as Tab) || 'missions';
const body = root.querySelector<HTMLElement>('.ec-body')!;

function toast(msg: string) {
  const t = document.createElement('div');
  t.className = 'panel ec-toast';
  t.setAttribute('role', 'status');
  t.textContent = msg;
  document.body.append(t);
  setTimeout(() => t.remove(), 2600);
}

function render() {
  W.roll(s, now());
  root.querySelector('.ec-coins')!.innerHTML = (['like', 'dust', 'flex'] as Currency[])
    .map((c) => `<span class="ec-coin" title="${CURRENCY[c].name}">${CURRENCY[c].icon} ${s.bal[c].toLocaleString('vi')} <small>${CURRENCY[c].name}</small></span>`).join('');
  root.querySelector('.ec-tabs')!.innerHTML = TABS
    .map(([id, name]) => `<button role="tab" aria-selected="${id === tab}" class="${id === tab ? 'is-on' : ''}" data-tab="${id}">${name}</button>`).join('');
  body.innerHTML = { missions: missionsView, pass: passView, shop: shopView, wallet: walletView }[tab]();
  persist();
}

function missionCard(slot: W.MissionSlot) {
  const def = [...DAILY_POOL, ...WEEKLY_POOL].find((m) => m.id === slot.id)!;
  const done = slot.n >= def.goal;
  return `<div class="panel ec-mission ${done ? 'is-done' : ''} ${slot.claimed ? 'is-claimed' : ''}">
    <b>${esc(def.text)}</b>
    <div class="ec-bar-p" style="--p:${(slot.n / def.goal) * 100}%" role="progressbar" aria-valuenow="${slot.n}" aria-valuemax="${def.goal}"></div>
    <div class="ec-row"><span>${slot.n}/${def.goal} · <span class="ec-reward">${fmtReward(def.reward)}</span></span>
    ${slot.claimed ? '<span>Đã nhận ✓</span>' : `<button class="btn btn--sm ${done ? 'btn--primary' : ''}" data-claim="${slot.id}" ${done ? '' : 'disabled'}>Nhận</button>`}</div>
  </div>`;
}

function missionsView() {
  const d = now();
  const nextMonday = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7 - ((d.getDay() + 6) % 7));
  return `<h2>Nhiệm vụ ngày</h2><p class="ec-note">Đổi lúc 0h. Điểm danh: ${s.login.last === W.dayKey(d) ? `đã nhận (chuỗi ${s.login.streak} ngày)` : 'chưa nhận'}. Like từ trận hôm nay: ${s.day.duelLike}/${DUEL.likeCapPerDay}.</p>
    <div class="ec-grid">${s.daily.slots.map(missionCard).join('')}</div>
    <h2>Nhiệm vụ tuần</h2><p class="ec-note">Đổi vào thứ Hai (${W.dayKey(nextMonday)}).</p>
    <div class="ec-grid">${s.weekly.slots.map(missionCard).join('')}</div>
    <h2>Thành tựu</h2><div class="ec-grid">${ACHIEVEMENTS.map((a) => {
      const n = Math.min(a.goal, s.stats[a.event] ?? 0), got = s.achievements.includes(a.id);
      return `<div class="panel ec-mission ${got ? 'is-claimed' : ''}"><b>${esc(a.text)}</b>
        <div class="ec-bar-p" style="--p:${(n / a.goal) * 100}%"></div>
        <div class="ec-row"><span>${n}/${a.goal}</span><span class="ec-reward">${got ? 'Đã nhận ✓' : fmtReward(a.reward)}</span></div></div>`;
    }).join('')}</div>`;
}

function passView() {
  const lv = W.passLevel(s);
  const into = s.pass.xp - lv * PASS.xpPerLevel;
  const ends = W.dayKey(new Date(Date.UTC(2026, 10, 30) + (s.pass.season + 1) * PASS.seasonDays * 864e5));
  const levels = Array.from({ length: PASS.levels }, (_, i) => i + 1).map((l) => {
    const r = passReward(l), cos = r.cosmetic && COSMETICS.find((c) => c.id === r.cosmetic);
    const claimed = s.pass.claimed.includes(l), open = l <= lv && !claimed;
    return `<div class="panel ec-lv ${open ? 'is-open' : ''} ${claimed ? 'is-claimed' : ''} ${cos ? 'is-big' : ''}">
      <span class="n">${l}</span>${cos ? `<span class="ec-swatch" style="background:${cos.look}"></span>` : ''}
      <span>${fmtReward(r)}</span>
      ${open ? `<button class="btn btn--sm btn--primary" data-pass="${l}">Nhận</button>` : claimed ? '✓' : ''}</div>`;
  }).join('');
  return `<div class="panel ec-pass-head"><div class="ec-row"><b class="meme-title" style="font-size:22px">Mùa ${s.pass.season + 1} · Cấp ${lv}/${PASS.levels}</b>
    <span>Hết mùa: ${ends}</span></div>
    <div class="ec-bar-p" style="--p:${lv >= PASS.levels ? 100 : (into / PASS.xpPerLevel) * 100}%"></div>
    <p class="ec-note" style="margin:0">${lv >= PASS.levels ? 'Đã max cấp, đỉnh nóc!' : `${into}/${PASS.xpPerLevel} XP tới cấp ${lv + 1}`}. XP: thắng 40, thua 20, nhiệm vụ ngày 50, tuần 150. Miễn phí hoàn toàn, chỉ một nhánh.</p>
    ${s.pass.claimed.length < lv ? `<button class="btn btn--primary btn--sm" data-pass="all" style="justify-self:start">Nhận hết (${lv - s.pass.claimed.length})</button>` : ''}
  </div><div class="ec-track">${levels}</div>`;
}

const featured = (p: G.PackDef) => catalog.filter(p.filter).sort((a, b) => 'NRSRUR'.indexOf(b.rarity) - 'NRSRUR'.indexOf(a.rarity) || (b.atk ?? 0) - (a.atk ?? 0))[0];
const packMount = new Map<string, GachaCard | undefined>();

function shopView() {
  const pity = gsave.pity;
  const packs = G.PACKS.map((p) => `<div class="panel ec-pack" data-packslot="${p.id}"><b>${esc(p.name)}</b><p>${esc(p.blurb)}</p>
    <button class="btn btn--primary btn--sm" data-buy="${p.id}" ${s.bal.like < G.PACK_PRICE ? 'disabled' : ''}>Mở · ${G.PACK_PRICE} 👍</button></div>`).join('');
  const cos = COSMETICS.map((c) => {
    const own = s.owned.includes(c.id), on = s.equipped[c.kind] === c.id;
    const action = own
      ? (on ? '<span>Đang dùng ✓</span>' : `<button class="btn btn--sm" data-equip="${c.id}">Dùng</button>`)
      : c.price === null ? '<span class="ec-note" style="margin:0">Chỉ có ở Duel Pass</span>'
        : `<button class="btn btn--sm btn--primary" data-cos="${c.id}" ${s.bal.flex < c.price ? 'disabled' : ''}>${c.price} 💅</button>`;
    return `<div class="panel ec-cos k-${c.kind}"><span class="look" style="background:${c.look}"></span>
      <div class="info"><b>${esc(c.name)}</b><span class="ec-note" style="margin:0">${COSMETIC_KIND[c.kind]}</span>${action}</div></div>`;
  }).join('');
  queueMicrotask(() => {
    for (const p of G.PACKS) {
      if (!packMount.has(p.id)) packMount.set(p.id, featured(p));
      body.querySelector(`[data-packslot="${p.id}"]`)?.prepend(renderPack(p, packMount.get(p.id)));
    }
  });
  return `<h2>Pack</h2><p class="ec-note">Mở bằng màn của phiên gacha; Like trừ qua ví. Bảo hiểm: SR chắc chắn sau ${Math.max(0, G.PITY_SR - pity.sinceSR)} pack, UR sau ${Math.max(0, G.PITY_UR - pity.sinceUR)} pack. Chế lá bằng Bụi ở <a href="../gacha/" style="color:var(--gold-hi)">màn Bộ sưu tập</a>.</p>
    <div class="ec-packs">${packs}</div>
    <h2>Đồ trang trí</h2><p class="ec-note">Chỉ mua bằng Điểm Flex 💅. Không ảnh hưởng sức mạnh bộ bài.</p>
    <div class="ec-grid">${cos}</div>`;
}

function walletView() {
  const rows = [...s.ledger].reverse().map((t) => `<tr><td>${new Date(t.at).toLocaleString('vi', { dateStyle: 'short', timeStyle: 'short' })}</td>
    <td>${esc(t.reason)}</td><td class="num ${t.delta > 0 ? 'plus' : 'minus'}">${t.delta > 0 ? '+' : ''}${t.delta} ${CURRENCY[t.cur].icon}</td><td class="num">${t.bal}</td></tr>`).join('');
  return `<h2>Lịch sử giao dịch</h2><p class="ec-note">Giữ ${s.ledger.length} dòng gần nhất (tối đa 300). Dữ liệu nằm trong trình duyệt này; tự sửa được nên đây là luật danh dự.</p>
    <div class="ec-io"><button class="btn btn--sm" data-io="export">Xuất file</button>
    <label class="btn btn--sm">Nhập file<input type="file" accept=".json,application/json" data-io="import" hidden></label></div>
    <div class="ec-table-wrap"><table class="ec-ledger"><thead><tr><th>Lúc</th><th>Lý do</th><th class="num">Thay đổi</th><th class="num">Số dư</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

root.addEventListener('click', async (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>('button');
  if (!b) return;
  const t = now(), d = b.dataset;
  if (d.tab) { tab = d.tab as Tab; sessionStorage.setItem('ec:tab', tab); }
  else if (d.sim === 'checkin') { const r = W.checkIn(s, t); toast(r ? `Điểm danh ngày ${r.streak}: ${fmtReward(r.reward)}` : 'Hôm nay điểm danh rồi.'); }
  else if (d.sim?.startsWith('win') || d.sim === 'loss') {
    const r = W.recordDuel(s, { won: d.sim !== 'loss', vs: d.sim === 'win-friend' ? 'friend' : 'bot' }, t);
    toast(`${d.sim === 'loss' ? 'Thua' : 'Thắng'}: +${r.like} 👍, +${r.xp} XP${r.like === 0 ? ' (chạm trần hôm nay)' : ''}`);
  } else if (d.sim === 'day') { offsetDays++; sessionStorage.setItem('ec:offset', String(offsetDays)); toast('Đã sang ' + W.dayKey(now())); }
  else if (d.sim === 'reset') { if (confirm('Xoá ví và làm lại từ đầu? (bộ sưu tập lá giữ nguyên)')) s = W.fresh(t); }
  else if (d.claim) { const r = W.claimMission(s, d.claim, t); if (r) toast('Nhận ' + fmtReward(r)); }
  else if (d.pass) {
    const lv = d.pass === 'all' ? Array.from({ length: W.passLevel(s) }, (_, i) => i + 1) : [+d.pass];
    for (const l of lv) W.claimPass(s, l, t);
    toast('Đã nhận thưởng Duel Pass');
  } else if (d.cos) toast(W.buyCosmetic(s, d.cos, t) ? 'Đã mua, đi flex thôi!' : 'Không đủ Điểm Flex.');
  else if (d.equip) W.equip(s, d.equip);
  else if (d.buy) {
    const p = G.PACKS.find((x) => x.id === d.buy)!;
    const pulls = withGachaSave(s, gsave, 'Mở ' + p.name, t, () => G.openPack(gsave, p, catalog), 'pack');
    if (!pulls) { toast('Không đủ Like. Đấu thêm vài trận nhé!'); return; }
    persist(); render();
    let again = await playOpening(p, featured(p), pulls, () => s.bal.like >= G.PACK_PRICE);
    while (again === 'again') {
      const more = withGachaSave(s, gsave, 'Mở ' + p.name, now(), () => G.openPack(gsave, p, catalog), 'pack');
      if (!more) break;
      persist();
      again = await playOpening(p, featured(p), more, () => s.bal.like >= G.PACK_PRICE);
    }
  } else if (d.io === 'export') {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([W.exportSave(s)], { type: 'application/json' }));
    a.download = `meme-duel-vi-${W.dayKey(t)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    return;
  } else return;
  render();
});

root.addEventListener('change', async (e) => {
  const input = e.target as HTMLInputElement;
  if (input.dataset.io !== 'import' || !input.files?.[0]) return;
  try {
    const next = W.importSave(await input.files[0].text());
    if (confirm(`Thay ví hiện tại bằng ví trong file (${next.bal.like} 👍, ${next.bal.dust} ✨, ${next.bal.flex} 💅)?`)) { s = next; render(); toast('Đã nhập ví.'); }
  } catch (err) { toast((err as Error).message); }
  input.value = '';
});

render();
