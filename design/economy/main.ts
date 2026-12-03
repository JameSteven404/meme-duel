// Demo kinh tế: Ví / Nhiệm vụ / Duel Pass / Cửa hàng. Ví thật ở src/economy, mở pack dùng thẳng mã của phiên gacha.
import '../base.css';
import './economy.css';
import { buildCatalog, systemNames, type GachaCard } from '../../src/ui/gacha/catalog';
import * as G from '../../src/ui/gacha/gacha';
import { playOpening, renderPack } from '../../src/ui/gacha/open';
import * as W from '../../src/economy/wallet';
import { withGachaSave } from '../../src/economy/gacha-bridge';
import { settleMatch, settlementText } from '../../src/economy/match-hook';
import { CARD_W, CARD_H, SPEC } from '../../src/ui/card/spec';
import {
  ACHIEVEMENTS, COSMETIC_KIND, DUEL, DUST_TO_FLEX, COSMETICS, CURRENCY, DAILY_POOL, PASS, WEEKLY_POOL, passReward,
  type CosmeticDef, type Currency, type Reward,
} from '../../src/economy/content';
import v1 from '../../docs/card-list-v1.md?raw';
import s1 from '../../docs/balance/scores-v1.md?raw';
import s2 from '../../docs/balance/scores-expansion.md?raw';

// Cả kho, đọc giống design/gacha/main.ts; pack lấy từ G.packsFor (Gói Tổng Hợp + mọi hệ ≥12 lá).
const exp = import.meta.glob<string>('../../docs/cards/expansion-*.md', { query: '?raw', import: 'default', eager: true });
const files = [{ set: 'v1', md: v1 }, ...Object.keys(exp).sort().map((p) => ({ set: p.replace(/.*expansion-(.+)\.md$/, 'exp-$1'), md: exp[p]! }))];
const catalog = buildCatalog(files, [s1, s2]);
const PACKS = G.packsFor(catalog, systemNames(files.map((f) => f.md)));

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
// Sleeve vẽ đúng tỉ lệ và bo góc của khung lá mới (src/ui/card/spec.ts).
root.style.setProperty('--card-ratio', `${CARD_W} / ${CARD_H}`);
root.style.setProperty('--card-radius', `${(SPEC.radius / CARD_W) * 100}% / ${(SPEC.radius / CARD_H) * 100}%`);

/** Mẫu cosmetic theo loại: sleeve là mặt sau lá, sân là khung ngang, avatar tròn, khung là vòng quanh avatar. */
const cosLook = (c: CosmeticDef) => c.kind === 'sleeve'
  ? `<span class="look look--sleeve" style="--look:${c.look}"><i>MEME<br>DUEL</i></span>`
  : c.kind === 'frame' ? `<span class="look look--frame" style="--look:${c.look}"><i>🙂</i></span>`
  : c.kind === 'field' ? `<span class="look look--field" style="--look:${c.look}"><i></i><i></i></span>`
  : `<span class="look look--avatar" style="--look:${c.look}"></span>`;
root.innerHTML = `<main class="ec md-frame">
  <header class="ec-bar"><h1 class="meme-title">Ví Meme</h1><a class="ec-back md-tab" href="../">Trang chủ</a><div class="ec-coins" aria-live="polite"></div></header>
  <div class="panel ec-sim"><span>Giả lập kết quả trận (qua hook thật, ván 6 lượt):</span>
    <button class="btn btn--sm" data-sim="checkin">Điểm danh</button>
    <button class="btn btn--sm" data-sim="win-bot">Thắng bot</button>
    <button class="btn btn--sm" data-sim="win-friend">Thắng bạn</button>
    <button class="btn btn--sm" data-sim="loss">Thua</button>
    <button class="btn btn--sm" data-sim="short">Bạn bỏ ở lượt 1</button>
    <button class="btn btn--sm" data-sim="day">Qua ngày mới ⏭</button>
    <button class="btn btn--sm btn--ghost" data-sim="reset">Xoá ví</button>
  </div>
  <nav class="ec-tabs" aria-label="Các mục trong ví"></nav>
  <section class="ec-body"></section>
</main>`;

const TABS = [['missions', 'Nhiệm vụ'], ['pass', 'Duel Pass'], ['shop', 'Cửa hàng'], ['wallet', 'Ví']] as const;
type Tab = (typeof TABS)[number][0];
let tab: Tab = (sessionStorage.getItem('ec:tab') as Tab) || 'missions';
const body = root.querySelector<HTMLElement>('.ec-body')!;

function toast(msg: string) {
  document.querySelectorAll('.ec-toast').forEach((x) => x.remove());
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
    .map(([id, name]) => `<button type="button" aria-pressed="${id === tab}" class="md-tab" data-tab="${id}">${name}</button>`).join('');
  body.innerHTML = { missions: missionsView, pass: passView, shop: shopView, wallet: walletView }[tab]();
  persist();
}

function missionCard(slot: W.MissionSlot) {
  const def = [...DAILY_POOL, ...WEEKLY_POOL].find((m) => m.id === slot.id)!;
  const done = slot.n >= def.goal;
  return `<div class="panel ec-mission ${done ? 'is-done' : ''} ${slot.claimed ? 'is-claimed' : ''}">
    <b>${esc(def.text)}</b>
    <div class="ec-bar-p" style="--p:${(slot.n / def.goal) * 100}%" role="progressbar" aria-label="${esc(def.text)}" aria-valuenow="${Math.min(slot.n, def.goal)}" aria-valuemax="${def.goal}"></div>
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
      <span class="n">${l}</span>${cos ? cosLook(cos) : ''}
      <span>${fmtReward(r)}</span>
      ${open ? `<button class="btn btn--sm btn--primary" data-pass="${l}">Nhận</button>` : claimed ? '✓' : ''}</div>`;
  }).join('');
  return `<div class="panel ec-pass-head"><div class="ec-row"><b class="meme-title" style="font-size:var(--md-font-size-title)">Mùa ${s.pass.season + 1} · Cấp ${lv}/${PASS.levels}</b>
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
  const packs = PACKS.map((p) => `<div class="panel ec-pack" data-packslot="${p.id}"><b>${esc(p.name)}</b><p>${esc(p.blurb)}</p>
    <button class="btn btn--primary btn--sm" data-buy="${p.id}" ${s.bal.like < G.PACK_PRICE ? 'disabled' : ''}>Mở · ${G.PACK_PRICE} 👍</button></div>`).join('');
  const cos = COSMETICS.map((c) => {
    const own = s.owned.includes(c.id), on = s.equipped[c.kind] === c.id;
    const action = own
      ? (on ? '<span>Đang dùng ✓</span>' : `<button class="btn btn--sm" data-equip="${c.id}">Dùng</button>`)
      : c.price === null ? '<span class="ec-note" style="margin:0">Chỉ có ở Duel Pass</span>'
        : `<button class="btn btn--sm btn--primary" data-cos="${c.id}" ${s.bal.flex < c.price ? 'disabled' : ''}>${c.price} 💅</button>`;
    return `<div class="panel ec-cos k-${c.kind} ${own ? 'is-own' : ''}">${cosLook(c)}
      <div class="info"><b>${esc(c.name)}</b><span class="ec-note" style="margin:0">${COSMETIC_KIND[c.kind]}</span>${action}</div></div>`;
  }).join('');
  queueMicrotask(() => {
    for (const p of PACKS) {
      if (!packMount.has(p.id)) packMount.set(p.id, featured(p));
      body.querySelector(`[data-packslot="${p.id}"]`)?.prepend(renderPack(p, packMount.get(p.id)));
    }
  });
  return `<h2>Pack</h2><p class="ec-note">Mở bằng màn của phiên gacha; Like trừ qua ví. Bảo hiểm: SR chắc chắn sau ${Math.max(0, G.PITY_SR - pity.sinceSR)} pack, UR sau ${Math.max(0, G.PITY_UR - pity.sinceUR)} pack. Chế lá bằng Bụi ở <a href="../gacha/" style="color:var(--md-color-accent)">màn Bộ sưu tập</a>.</p>
    <div class="ec-packs">${packs}</div>
    <h2>Đồ trang trí</h2><p class="ec-note">Chỉ mua bằng Điểm Flex 💅. Không ảnh hưởng sức mạnh bộ bài.</p>
    <div class="ec-grid">${cos}</div>`;
}

function walletView() {
  const rows = [...s.ledger].reverse().map((t) => `<tr><td>${new Date(t.at).toLocaleString('vi', { dateStyle: 'short', timeStyle: 'short' })}</td>
    <td>${esc(t.reason)}</td><td class="num ${t.delta > 0 ? 'plus' : 'minus'}">${t.delta > 0 ? '+' : ''}${t.delta} ${CURRENCY[t.cur].icon}</td><td class="num">${t.bal}</td></tr>`).join('');
  const maxEx = Math.floor(s.bal.dust / (DUST_TO_FLEX.rate * DUST_TO_FLEX.step)) * DUST_TO_FLEX.step;
  const sum = (cur: Currency, sign: 1 | -1) => s.ledger.filter((x) => x.cur === cur && Math.sign(x.delta) === sign).reduce((a, x) => a + Math.abs(x.delta), 0);
  const stat = (cur: Currency) => `<div class="panel ec-stat"><span class="ec-stat-ic">${CURRENCY[cur].icon}</span><b>${s.bal[cur].toLocaleString('vi')}</b>
    <small>${CURRENCY[cur].name}</small><span class="ec-note" style="margin:0">+${sum(cur, 1).toLocaleString('vi')} / −${sum(cur, -1).toLocaleString('vi')} trong sổ</span></div>`;
  return `<div class="ec-stats">${(['like', 'dust', 'flex'] as Currency[]).map(stat).join('')}</div>
    <div class="panel ec-exch"><div><b>Đổi Bụi dư sang Điểm Flex</b>
      <p class="ec-note" style="margin:var(--md-space-4) 0 0">${DUST_TO_FLEX.rate} ✨ = 1 💅, mỗi lô ${DUST_TO_FLEX.step} 💅. Chỉ đổi một chiều. Nên để dành Bụi chế lá cho tới khi đủ bộ.</p></div>
      <div class="ec-io"><button class="btn btn--sm" data-ex="${DUST_TO_FLEX.step}" ${maxEx < DUST_TO_FLEX.step ? 'disabled' : ''}>Đổi ${DUST_TO_FLEX.step} 💅 · ${DUST_TO_FLEX.step * DUST_TO_FLEX.rate} ✨</button>
      <button class="btn btn--sm btn--ghost" data-ex="${maxEx}" ${maxEx < DUST_TO_FLEX.step * 2 ? 'disabled' : ''}>Đổi hết (${maxEx} 💅)</button></div></div>
    <h2>Lịch sử giao dịch</h2><p class="ec-note">Giữ ${s.ledger.length} dòng gần nhất (tối đa 300). Dữ liệu nằm trong trình duyệt này; tự sửa được nên đây là luật danh dự.</p>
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
  else if (d.sim?.startsWith('win') || d.sim === 'loss' || d.sim === 'short') {
    const r = settleMatch(s, {
      matchId: `demo-${Date.now()}`, me: 0, winner: d.sim === 'loss' ? 1 : 0,
      vs: d.sim === 'win-bot' || d.sim === 'loss' ? 'bot' : 'friend', turns: d.sim === 'short' ? 1 : 6,
      resignedBy: d.sim === 'short' ? 1 : undefined,
    }, t);
    toast(`${r.won ? 'Thắng' : 'Thua'}: ${settlementText(r)}`);
  }
  else if (d.ex) toast(W.exchangeDust(s, +d.ex, t) ? `Đã đổi ${d.ex} 💅 Điểm Flex` : 'Không đủ Bụi.'); else if (d.sim === 'day') { offsetDays++; sessionStorage.setItem('ec:offset', String(offsetDays)); toast('Đã sang ' + W.dayKey(now())); }
  else if (d.sim === 'reset') { if (confirm('Xoá ví và làm lại từ đầu? (bộ sưu tập lá giữ nguyên)')) s = W.fresh(t); }
  else if (d.claim) { const r = W.claimMission(s, d.claim, t); if (r) toast('Nhận ' + fmtReward(r)); }
  else if (d.pass) {
    const lv = d.pass === 'all' ? Array.from({ length: W.passLevel(s) }, (_, i) => i + 1) : [+d.pass];
    for (const l of lv) W.claimPass(s, l, t);
    toast('Đã nhận thưởng Duel Pass');
  } else if (d.cos) toast(W.buyCosmetic(s, d.cos, t) ? 'Đã mua, đi flex thôi!' : 'Không đủ Điểm Flex.');
  else if (d.equip) W.equip(s, d.equip);
  else if (d.buy) {
    const p = PACKS.find((x) => x.id === d.buy)!;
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
    render();
    const next = root.querySelector<HTMLButtonElement>(`[data-buy="${CSS.escape(p.id)}"]:enabled`)
      ?? root.querySelector<HTMLButtonElement>('[data-tab="shop"]');
    next?.focus();
    return;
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
