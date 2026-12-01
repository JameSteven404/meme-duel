// Trang duyệt ảnh ứng viên cho lá bài. Dữ liệu: public/cards/_candidates/manifest.json (scripts/images/fetch.mjs sinh ra).
import { mountNav, h } from './shared';
import { renderCard } from '../src/ui/card';
import type { CardView } from '../src/ui/card';

interface Candidate { file: string; url: string; page: string | null; license: string | null; note: string; width?: number; height?: number; lowRes?: boolean; seen?: boolean; dupOf?: string | null; context?: string | null }
interface Entry { origin?: string | null; id: string; code: string; name: string; meme: string | null; system: string; file: string; view: CardView; candidates: Candidate[]; skip: string | null }
type Status = 'pending' | 'approved' | 'rejected';
type Crop = 'center' | 'top' | 'bottom' | 'left' | 'right' | 'contain';
interface Choice { status: Status; pick: number; crop?: Crop }
/** Kiểu cắt ảnh vào ô vuông. Áp bằng object-fit/position khi xem; khi gắn chính thức thì ffmpeg cắt theo đúng kiểu này. */
const CROPS: [Crop, string][] = [['center', 'Cắt giữa'], ['top', 'Giữ phần trên'], ['bottom', 'Giữ phần dưới'], ['left', 'Giữ bên trái'], ['right', 'Giữ bên phải'], ['contain', 'Vừa khung (không cắt)']];

const BASE = import.meta.env.BASE_URL;
const KEY = 'meme-duel.images-review.v2';

function load(): Record<string, Choice> {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {}; } catch { return {}; }
}
function save(): void {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* bộ nhớ bị chặn: vẫn dùng được, chỉ không nhớ */ }
}
const esc = (s: string) => s.replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
const safeUrl = (u: string | null) => (u && /^https?:\/\//i.test(u) ? u : null);

mountNav();
const state = load();
const grid = document.getElementById('grid')!;
const fGroup = document.getElementById('f-group') as HTMLSelectElement;
const fStatus = document.getElementById('f-status') as HTMLSelectElement;
const stats = document.getElementById('stats')!;

// Gộp mọi manifest*.json: manifest.json (đợt 1) + manifest-expansion-XX.json do các phiên mở rộng tự ghi.
// Danh sách file chốt lúc build; ảnh vẫn nạp từ public lúc chạy. Lá trùng id: manifest sau ghi đè.
// Không nhúng (eager): một manifest hỏng sẽ làm hỏng cả build Pages. Lúc build chỉ lấy tên file, lúc chạy mới tải;
// file hỏng/thiếu thì bỏ qua và báo trong console.
const MANIFESTS = Object.keys(import.meta.glob('../public/cards/_candidates/manifest*.json')).sort();
const lists = await Promise.all(MANIFESTS.map((p) =>
  fetch(BASE + p.replace(/^(\.\.\/)+public\//, ''))
    .then((r) => (r.ok ? (r.json() as Promise<{ cards?: Entry[] }>) : Promise.reject(new Error(`HTTP ${r.status}`))))
    .catch((err) => { console.warn(`Bỏ qua ${p}:`, err); return { cards: [] as Entry[] }; })));
const byId = new Map<string, Entry>();
for (const m of lists) for (const e of m.cards ?? []) byId.set(e.id, { ...e, candidates: e.candidates ?? [], view: e.view ?? { id: e.id, name: e.name, kind: 'monster', tags: [] } });
const entries: Entry[] = [...byId.values()];
// Ảnh trùng giữa các manifest khác nhau: script chỉ bắt được trùng trong một lần chạy, nên so URL gốc ở đây.
const firstByUrl = new Map<string, string>();
for (const e of entries) for (const c of e.candidates) {
  const owner = firstByUrl.get(c.url);
  if (owner && owner !== e.id) c.dupOf ??= owner; else if (!owner) firstByUrl.set(c.url, e.id);
}
if (!entries.length) grid.textContent = 'Chưa có manifest.json.';

const choice = (e: Entry): Choice => state[e.id] ?? { status: 'pending', pick: 0 };
const statusOf = (e: Entry) => (e.candidates.length ? choice(e).status : 'noimg');

const groups = [...new Set(entries.map((e) => `sys:${e.system}`)), ...new Set(entries.map((e) => `file:${e.file}`))];
fGroup.innerHTML = '<option value="">Mọi hệ / file</option>' +
  groups.map((g) => `<option value="${esc(g)}">${g.startsWith('sys:') ? 'Hệ ' : 'File '}${esc(g.slice(g.indexOf(':') + 1))}</option>`).join('');

function card(e: Entry): HTMLElement {
  const c = choice(e);
  const cand = e.candidates[c.pick];
  const el = h(`<div class="item panel" data-status="${statusOf(e)}"></div>`);
  const cardEl = renderCard({ ...e.view, image: cand ? `${BASE}cards/_candidates/${cand.file}` : undefined }, { size: 'lg' });
  if (cand) { cardEl.style.cursor = 'zoom-in'; cardEl.title = 'Mở ảnh đầy đủ'; cardEl.onclick = () => window.open(`${BASE}cards/_candidates/${cand.file}`, '_blank', 'noopener'); }
  const img = cardEl.querySelector<HTMLImageElement>('.mc-art img');
  const crop = c.crop ?? 'center';
  if (img) {
    img.style.objectFit = crop === 'contain' ? 'contain' : 'cover';
    img.style.objectPosition = { top: 'center top', bottom: 'center bottom', left: 'left center', right: 'right center' }[crop as string] ?? 'center';
    if (crop === 'contain') img.style.background = '#000';
  }
  el.append(cardEl);
  const src = cand ? safeUrl(cand.page) ?? safeUrl(cand.url) : null;
  el.append(h(`<div class="meta"><b>${esc(e.code)}</b> · ${esc(e.system)}<br>Meme gốc: ${esc(e.meme ?? '—')}` +
    (e.origin ? `<br>Nguồn gốc: ${esc(e.origin)}` : '') +
    (cand ? `<br>Ứng viên ${c.pick + 1}/${e.candidates.length}: ${esc(cand.note)}` +
      (src ? ` · <a href="${esc(src)}" target="_blank" rel="noopener noreferrer">nguồn</a>` : '') +
      (safeUrl(cand.context ?? null) ? ` · <a href="${esc(cand.context!)}" target="_blank" rel="noopener noreferrer">nguồn ngữ cảnh</a>` : '') +
      (safeUrl(cand.url) && cand.url !== src ? ` · <a href="${esc(cand.url)}" target="_blank" rel="noopener noreferrer">ảnh gốc</a>` : '') +
      (cand.license ? ` · ${esc(cand.license)}` : '') +
      (cand.width ? `<br>Gốc ${cand.width}×${cand.height}${cand.lowRes ? ' · <b style="color:#ffb3a1">low-res</b>' : ''}` : '') +
      (cand.dupOf ? `<br><b style="color:#ffb3a1">Trùng ảnh với ${esc(cand.dupOf)}</b>` : '') +
      (cand.seen === false ? `<br><b style="color:#ffd27a">Chưa ai xem tận mắt ảnh này</b>` : '') : '') + '</div>'));
  if (!cand) {
    el.append(h(`<div class="none">Không có ảnh: ${esc(e.skip ?? '')}</div>`));
    return el;
  }
  const acts = h('<div class="acts"></div>');
  const btn = (label: string, cls: string, fn: () => void) => {
    const b = h<HTMLButtonElement>(`<button class="btn btn--sm ${cls}">${label}</button>`);
    b.onclick = () => { fn(); save(); el.replaceWith(card(e)); updateStats(); };
    acts.append(b);
  };
  btn(c.status === 'approved' ? 'Đã duyệt ✓' : 'Duyệt', 'btn--primary', () => { state[e.id] = { ...c, status: 'approved' }; });
  if (e.candidates.length > 1) btn('Đổi ứng viên', '', () => { state[e.id] = { status: 'pending', pick: (c.pick + 1) % e.candidates.length, crop: c.crop }; });
  btn(c.status === 'rejected' ? 'Đã loại' : 'Loại', 'btn--danger', () => { state[e.id] = { ...c, status: 'rejected' }; });
  el.append(acts);
  const sel = h<HTMLSelectElement>(`<select aria-label="Kiểu cắt ảnh">${CROPS.map(([v, l]) => `<option value="${v}"${v === crop ? ' selected' : ''}>${l}</option>`).join('')}</select>`);
  sel.onchange = () => { state[e.id] = { ...c, crop: sel.value as Crop }; save(); el.replaceWith(card(e)); updateStats(); };
  el.append(sel);
  return el;
}

let shown: Entry[] = [];
function updateStats(): void {
  const n = (st: string) => entries.filter((e) => statusOf(e) === st).length;
  stats.textContent = `${entries.length} lá · ${n('approved')} duyệt · ${n('rejected')} loại · ${n('pending')} chưa duyệt · ${n('noimg')} không có ảnh · đang hiện ${shown.length}`;
}
function render(): void {
  const g = fGroup.value, s = fStatus.value;
  shown = entries.filter((e) =>
    (!g || (g.startsWith('sys:') ? `sys:${e.system}` === g : `file:${e.file}` === g)) && (!s || statusOf(e) === s));
  grid.replaceChildren(...shown.map(card));
  updateStats();
}
fGroup.onchange = fStatus.onchange = render;
render();

// Duyệt nhanh: duyệt ảnh đang chọn của mọi lá CHƯA DUYỆT đang hiện (theo bộ lọc). Lá đã loại / đã duyệt giữ nguyên.
// Ảnh nghi vấn (trùng, chưa ai xem) bị bỏ qua để người duyệt xem riêng.
document.getElementById('bulk')!.onclick = () => {
  const risky = (e: Entry) => { const c = e.candidates[choice(e).pick]; return !c || !!c.dupOf || c.seen === false || (c.note ?? '').startsWith('audit-reject'); };
  const todo = shown.filter((e) => statusOf(e) === 'pending' && !risky(e));
  const skipped = shown.filter((e) => statusOf(e) === 'pending' && risky(e)).length;
  if (!todo.length) { alert('Không còn lá chưa duyệt (an toàn) trong danh sách đang hiện.'); return; }
  if (!confirm(`Duyệt ảnh đang chọn cho ${todo.length} lá chưa duyệt đang hiện?` + (skipped ? `
(${skipped} lá có ảnh trùng hoặc chưa ai xem sẽ được bỏ qua để bạn xem riêng.)` : ''))) return;
  for (const e of todo) state[e.id] = { ...choice(e), status: 'approved' };
  save();
  render();
};

document.getElementById('export')!.onclick = () => {
  const approved = entries.filter((e) => statusOf(e) === 'approved').map((e) => {
    const cand = e.candidates[choice(e).pick];
    return { id: e.id, code: e.code, name: e.name, file: cand.file, crop: choice(e).crop ?? 'center', url: cand.url, page: cand.page, license: cand.license };
  });
  const rejected = entries.filter((e) => statusOf(e) === 'rejected').map((e) => e.id);
  const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), approved, rejected }, null, 1)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'approved.json';
  a.click();
  URL.revokeObjectURL(a.href);
};
