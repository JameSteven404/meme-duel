// Trang duyệt ảnh ứng viên cho lá bài.
// Lưới dùng public/cards/_candidates/review-index.json (gọn, ~60KB gzip, do scripts/images/build-index.mjs sinh) và vẽ
// ô xem gọn, 40 ô mỗi lần khi cuộn. Khung lá đầy đủ + nguồn ảnh chỉ tải khi bấm xem (manifest của đúng lá đó).
import { mountNav, h } from './shared';
import type { CardView } from '../src/ui/card';

/** [file, cờ (l=low-res, u=chưa ai xem, r=audit-reject), id lá trùng ảnh] */
type C = [string, string?, string?];
interface R { id: string; code: string; name: string; sys: string; src: string; m: string; skip?: string; c: C[] }
type Status = 'pending' | 'approved' | 'rejected';
type Crop = 'center' | 'top' | 'bottom' | 'left' | 'right' | 'contain';
interface Choice { status: Status; pick: number; crop?: Crop }

const CROPS: [Crop, string][] = [['center', 'Cắt giữa'], ['top', 'Giữ phần trên'], ['bottom', 'Giữ phần dưới'], ['left', 'Giữ bên trái'], ['right', 'Giữ bên phải'], ['contain', 'Vừa khung']];
const POS: Record<Crop, string> = { center: 'center', top: 'center top', bottom: 'center bottom', left: 'left center', right: 'right center', contain: 'center' };
const BASE = import.meta.env.BASE_URL;
const IMG = `${BASE}cards/_candidates/`;
const KEY = 'meme-duel.images-review.v2';
const PAGE = 40;

const esc = (s: string) => s.replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
const safeUrl = (u?: string | null) => (u && /^https?:\/\//i.test(u) ? u : null);
function load(): Record<string, Choice> { try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {}; } catch { return {}; } }
function save(): void { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* bộ nhớ bị chặn: vẫn dùng được, chỉ không nhớ */ } }

mountNav();
const state = load();
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const grid = $('grid'), stats = $('stats'), loading = $('loading'), sentinel = $('sentinel');
const fGroup = $<HTMLSelectElement>('f-group'), fStatus = $<HTMLSelectElement>('f-status'), fQ = $<HTMLInputElement>('f-q');

let entries: R[] = [];
try {
  const r = await fetch(`${IMG}review-index.json`);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  entries = await r.json();
} catch (err) {
  loading.textContent = `Không tải được dữ liệu ảnh (${err}). Thử tải lại trang.`;
  throw err;
}

/** Ứng viên mặc định: ứng viên đầu tiên không bị audit-reject. */
const defPick = (e: R) => Math.max(0, e.c.findIndex((c) => !(c[1] ?? '').includes('r')));
const choice = (e: R): Choice => state[e.id] ?? { status: 'pending', pick: defPick(e) };
const cur = (e: R) => e.c[choice(e).pick] as C | undefined;
const statusOf = (e: R) => (e.c.length ? choice(e).status : 'noimg');
const risky = (e: R) => { const c = cur(e); return !c || !!c[2] || /[ur]/.test(c[1] ?? ''); };

// Bộ lọc: các hệ theo thứ tự file bài, rồi các file.
const sysOrder = [...new Map(entries.map((e) => [e.sys, e.src])).entries()].sort((a, b) => a[1].localeCompare(b[1], 'vi', { numeric: true }) || a[0].localeCompare(b[0], 'vi'));
const files = [...new Set(entries.map((e) => e.src))].sort((a, b) => a.localeCompare(b, 'vi', { numeric: true }));
fGroup.innerHTML = '<option value="">Mọi hệ (chậm hơn)</option>' +
  sysOrder.map(([s]) => `<option value="sys:${esc(s)}">Hệ ${esc(s || '(chưa ghi)')} (${entries.filter((e) => e.sys === s).length})</option>`).join('') +
  files.map((f) => `<option value="file:${esc(f)}">File ${esc(f)}</option>`).join('');
fGroup.value = sysOrder.length ? `sys:${sysOrder[0][0]}` : '';

const tiles = new Map<string, HTMLElement>();
function tile(e: R): HTMLElement {
  const ch = choice(e), c = cur(e), crop = ch.crop ?? 'center';
  const el = h(`<div class="tile" data-status="${statusOf(e)}"></div>`);
  tiles.set(e.id, el);
  const thumb = h<HTMLButtonElement>(`<button class="thumb" title="Xem lá đầy đủ"></button>`);
  if (c) {
    const img = document.createElement('img');
    img.loading = 'lazy'; img.decoding = 'async'; img.alt = e.name; img.src = IMG + c[0];
    img.style.objectFit = crop === 'contain' ? 'contain' : 'cover';
    img.style.objectPosition = POS[crop];
    thumb.append(img);
  } else thumb.append(h(`<span class="none">Không có ảnh<br>${esc(e.skip ?? '')}</span>`));
  thumb.onclick = () => void openDetail(e);
  el.append(thumb, h(`<div><div class="nm">${esc(e.code)} · ${esc(e.name)}</div><div class="sub">${esc(e.sys)}${e.c.length > 1 ? ` · ứng viên ${ch.pick + 1}/${e.c.length}` : ''}</div></div>`));
  const flags = c?.[1] ?? '';
  const b: string[] = [];
  if (flags.includes('l')) b.push('<span class="badge">low-res</span>');
  if (flags.includes('u')) b.push('<span class="badge">chưa ai xem</span>');
  if (flags.includes('r')) b.push('<span class="badge bad">audit: sai</span>');
  if (c?.[2]) b.push(`<span class="badge bad">trùng ${esc(c[2])}</span>`);
  if (b.length) el.append(h(`<div class="badges">${b.join('')}</div>`));
  if (!c) return el;
  const acts = h('<div class="acts"></div>');
  const btn = (label: string, cls: string, fn: () => void) => {
    const x = h<HTMLButtonElement>(`<button class="btn ${cls}">${label}</button>`);
    x.onclick = () => { fn(); save(); el.replaceWith(tile(e)); updateStats(); };
    acts.append(x);
  };
  btn(ch.status === 'approved' ? 'Đã duyệt ✓' : 'Duyệt', 'btn--primary', () => { state[e.id] = { ...ch, status: 'approved' }; });
  if (e.c.length > 1) btn('Đổi', '', () => { state[e.id] = { status: 'pending', pick: (ch.pick + 1) % e.c.length, crop: ch.crop }; });
  btn(ch.status === 'rejected' ? 'Đã loại' : 'Loại', 'btn--danger', () => { state[e.id] = { ...ch, status: 'rejected' }; });
  const sel = h<HTMLSelectElement>(`<select aria-label="Kiểu cắt ảnh">${CROPS.map(([v, l]) => `<option value="${v}"${v === crop ? ' selected' : ''}>${l}</option>`).join('')}</select>`);
  sel.onchange = () => { state[e.id] = { ...ch, crop: sel.value as Crop }; save(); el.replaceWith(tile(e)); };
  el.append(acts, sel);
  return el;
}

// ---- lưới phân trang theo cuộn ----
let shown: R[] = [], drawn = 0;
function filtered(): R[] {
  const g = fGroup.value, s = fStatus.value, q = fQ.value.trim().toLowerCase();
  return entries.filter((e) =>
    (!g || (g.startsWith('sys:') ? `sys:${e.sys}` === g : `file:${e.src}` === g)) &&
    (!s || (s === 'flag' ? e.c.length > 0 && risky(e) : statusOf(e) === s)) &&
    (!q || e.name.toLowerCase().includes(q) || e.code.toLowerCase().includes(q)));
}
function drawMore(): void {
  const next = shown.slice(drawn, drawn + PAGE);
  if (next.length) grid.append(...next.map(tile));
  drawn += next.length;
  loading.textContent = drawn < shown.length ? 'Cuộn để xem thêm…' : shown.length ? '' : 'Không có lá nào khớp bộ lọc.';
}
function render(): void {
  shown = filtered(); drawn = 0;
  grid.replaceChildren();
  drawMore();
  updateStats();
}
function updateStats(): void {
  const n = (st: string) => entries.filter((e) => statusOf(e) === st).length;
  stats.textContent = `${entries.length} lá · ${n('approved')} duyệt · ${n('rejected')} loại · ${n('pending')} chưa duyệt · ${n('noimg')} không ảnh · đang lọc ${shown.length}`;
}
new IntersectionObserver((xs) => { if (xs.some((x) => x.isIntersecting) && drawn < shown.length) drawMore(); }, { rootMargin: '800px' }).observe(sentinel);
let qTimer = 0;
fGroup.onchange = fStatus.onchange = render;
fQ.oninput = () => { clearTimeout(qTimer); qTimer = window.setTimeout(render, 200); };
render();

// ---- xem chi tiết: khung lá đầy đủ + nguồn, tải manifest của đúng lá ----
interface MCand { file: string; url?: string; page?: string | null; context?: string | null; license?: string | null; note?: string; width?: number; height?: number }
interface MEntry { id: string; name: string; meme?: string | null; origin?: string | null; view?: CardView; candidates?: MCand[] }
const manCache = new Map<string, Promise<MEntry[]>>();
const loadManifest = (m: string) => {
  if (!manCache.has(m)) manCache.set(m, fetch(IMG + m).then((r) => (r.ok ? r.json() : { cards: [] })).then((j) => j.cards ?? []).catch(() => []));
  return manCache.get(m)!;
};
const dlg = $<HTMLDialogElement>('dlg'), dlgBody = $('dlg-body');
$('dlg-close').onclick = () => dlg.close();
dlg.onclose = () => { const e = entries.find((x) => x.id === dlg.dataset.id); if (e) { tiles.get(e.id)?.replaceWith(tile(e)); updateStats(); } };

async function openDetail(e: R): Promise<void> {
  dlg.dataset.id = e.id;
  dlgBody.textContent = 'Đang tải…';
  dlg.showModal();
  const [{ renderCard }, list] = await Promise.all([import('../src/ui/card'), loadManifest(e.m)]);
  if (dlg.dataset.id !== e.id) return;
  const me = list.find((x) => x.id === e.id);
  const ch = choice(e), c = cur(e), mc = me?.candidates?.find((x) => x.file === c?.[0]);
  const view: CardView = { ...(me?.view ?? { id: e.id, name: e.name, kind: 'monster', tags: [] }), image: c ? IMG + c[0] : undefined };
  const card = renderCard(view, { size: 'lg' });
  const img = card.querySelector<HTMLImageElement>('.mc-art img');
  if (img) { img.style.objectFit = ch.crop === 'contain' ? 'contain' : 'cover'; img.style.objectPosition = POS[ch.crop ?? 'center']; }
  const links = mc ? [['nguồn', mc.page], ['ngữ cảnh', mc.context], ['ảnh gốc', mc.url]].filter(([, u]) => safeUrl(u)).map(([t, u]) => `<a href="${esc(u!)}" target="_blank" rel="noopener noreferrer">${t}</a>`).join(' · ') : '';
  const info = h(`<div class="info"><b>${esc(e.code)} · ${esc(e.name)}</b> (${esc(e.sys)})<br>Meme gốc: ${esc(me?.meme ?? '—')}` +
    (me?.origin ? `<br>Nguồn gốc: ${esc(me.origin)}` : '') +
    (mc ? `<br><br>Ứng viên ${ch.pick + 1}/${e.c.length}: ${esc(mc.note ?? '')}${links ? `<br>${links}` : ''}${mc.license ? `<br>Giấy phép: ${esc(mc.license)}` : ''}${mc.width ? `<br>Gốc ${mc.width}×${mc.height}` : ''}` : '') +
    `</div>`);
  if (e.c.length > 1) {
    const cands = h('<div class="cands"></div>');
    e.c.forEach((x, i) => {
      const bt = h<HTMLButtonElement>(`<button aria-pressed="${i === ch.pick}" title="Ứng viên ${i + 1}"><img loading="lazy" src="${IMG}${esc(x[0])}" alt=""></button>`);
      bt.onclick = () => { state[e.id] = { status: 'pending', pick: i, crop: ch.crop }; save(); void openDetail(e); };
      cands.append(bt);
    });
    info.append(h('<div style="margin-top:10px">Bấm để chọn ứng viên khác:</div>'), cands);
  }
  dlgBody.replaceChildren(h('<div class="detail"></div>'));
  dlgBody.firstElementChild!.append(card, info);
}

// ---- duyệt hàng loạt + xuất ----
$('bulk').onclick = () => {
  const all = filtered();
  const todo = all.filter((e) => statusOf(e) === 'pending' && !risky(e));
  const skipped = all.filter((e) => statusOf(e) === 'pending' && risky(e)).length;
  if (!todo.length) { alert('Không còn lá chưa duyệt (an toàn) trong bộ lọc hiện tại.'); return; }
  if (!confirm(`Duyệt ảnh đang chọn cho ${todo.length} lá chưa duyệt trong bộ lọc?` + (skipped ? `\n(${skipped} lá có ảnh trùng, chưa ai xem hoặc audit sai sẽ được bỏ qua để bạn xem riêng.)` : ''))) return;
  for (const e of todo) state[e.id] = { ...choice(e), status: 'approved' };
  save();
  render();
};
$('export').onclick = () => {
  const approved = entries.filter((e) => statusOf(e) === 'approved').map((e) => ({ id: e.id, code: e.code, name: e.name, file: cur(e)![0], crop: choice(e).crop ?? 'center' }));
  const rejected = entries.filter((e) => statusOf(e) === 'rejected').map((e) => e.id);
  const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), approved, rejected }, null, 1)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'approved.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
