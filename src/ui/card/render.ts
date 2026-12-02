import './card.css';
import type { CardView, RenderOpts } from './types';
import { ATTRIBUTES, MONSTER_TYPES, SPELL_SUB, TRAP_SUB, TAGS, frameOf } from './labels';
import { EFF_STEPS, SPEC } from './spec';

const esc = (s: string) =>
  s.replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]!);

/** Màu cố định theo chuỗi (id/tag), để hệ chưa khai báo màu vẫn có màu riêng, ổn định giữa các lần vẽ. */
function hue(s: string): number {
  let h = 0;
  for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) % 360;
  return h;
}
const sysColor = (c: CardView) => {
  const t = c.tags[0];
  return (t && TAGS[t]?.color) || `hsl(${hue(t ?? c.id)} 45% 42%)`;
};

/** Bậc độ dài → class co chữ sẵn bằng CSS (fitCard tinh chỉnh thêm khi lá đã gắn vào trang). */
const lenClass = (s: string, ...steps: number[]) => {
  const names = ['is-long', 'is-xlong', 'is-xxlong'];
  let cls = '';
  steps.forEach((n, i) => { if (s.length > n) cls = names[i]!; });
  return cls ? ` ${cls}` : '';
};

function attrBadge(c: CardView): string {
  if (c.kind !== 'monster') return `<span class="mc-attr mc-attr--${c.kind}"><b>${c.kind === 'spell' ? 'Phép' : 'Bẫy'}</b></span>`;
  const a = ATTRIBUTES[c.attribute ?? ''] ?? { label: '?', color: '#666' };
  return `<span class="mc-attr" style="--attr:${a.color}" title="Thuộc tính ${a.label}"><b>${a.label}</b></span>`;
}

/** Bậc cỡ chữ khởi đầu theo độ dài (đoán trước khi đo); fitCards() đẩy tiếp từng bậc tới khi vừa. */
const startStep = (len: number, ...limits: number[]) => limits.filter((n) => len > n).length;

const stars = (n: number) => '<i class="mc-star"></i>'.repeat(n);

function line(c: CardView): string {
  if (c.kind !== 'monster') {
    const sub = (c.kind === 'spell' ? SPELL_SUB : TRAP_SUB)[c.subtype ?? 'normal'] ?? '';
    // "Nhanh ⚡" → chữ + biểu tượng trong đĩa tròn
    const m = /^(.*?)\s*([^\p{L}\s]*)$/u.exec(sub)!;
    const ico = m[2] ? `<b class="mc-st-ico">${m[2]}</b>` : '';
    return `<div class="mc-line mc-line--st"><span>[${c.kind === 'spell' ? 'Phép' : 'Bẫy'} ${m[1]}${ico}]</span></div>`;
  }
  if (c.monsterType === 'link') return '';
  if (c.monsterType === 'xyz') {
    const r = c.rank ?? c.level ?? 0;
    return `<div class="mc-line mc-line--rank" style="--n:${r}" title="Hạng ${r}">${stars(r)}</div>`;
  }
  const l = c.level ?? 0;
  return `<div class="mc-line" style="--n:${l}" title="${l} sao">${stars(l)}</div>`;
}

const ARROWS = ['tl', 't', 'tr', 'l', 'r', 'bl', 'b', 'br'] as const;

function art(c: CardView): string {
  // nền chờ luôn có; ảnh nằm đè lên, ảnh lỗi thì tự gỡ để lộ nền chờ.
  // "Meme gốc" kiểu "—" / "— (không ghi…)" thì dùng tên lá; bỏ ngoặc kép bao ngoài.
  // bỏ link nguồn trong "Meme gốc" (vd. "Luffy Gear 5 cười: https://…"); chỉ còn link thì dùng tên lá
  const memeText = (c.meme ?? '').replace(/\(?https?:\/\/\S+\)?/g, '').replace(/[\s:–—-]+$/u, '').trim();
  const meme = memeText && !/^\s*[—–-]/.test(memeText) && /\p{L}/u.test(memeText) ? memeText.replace(/^["“]+|["”]+$/g, '') : c.name;
  const ph = `<div class="mc-ph"><b>${esc(meme)}</b><small>${c.image ? 'đang tải ảnh' : 'chưa có ảnh'}</small></div>`;
  const img = c.image
    ? `<img src="${esc(c.image)}" alt="${esc(c.name)}" loading="lazy" decoding="async" draggable="false" onerror="this.remove()">`
    : '';
  const lit = new Set<string>(c.linkArrows ?? []);
  const arrows =
    c.monsterType === 'link'
      ? ARROWS.map((p) => `<i class="mc-arr${lit.has(p) ? ' is-on' : ''}" data-pos="${p}"></i>`).join('')
      : '';
  return `<div class="mc-art" style="--sys:${sysColor(c)}">${ph}${img}${arrows}</div>`;
}

function pend(c: CardView): string {
  const s = c.pendulumScale ?? 0;
  const t = c.pendulumText ?? '';
  return `<div class="mc-pend"><span class="mc-scale mc-scale--l" title="Scale trái"><i>◀</i><b>${s}</b></span><p style="--fs:${EFF_STEPS[2 + startStep(t.length, 90, 140)]}">${esc(t)}</p><span class="mc-scale mc-scale--r" title="Scale phải"><i>▶</i><b>${s}</b></span></div>`;
}

function stat(base: number | undefined, cur: number | undefined): string {
  const b = base ?? 0;
  if (cur === undefined || cur === b) return String(base ?? '?');
  return `<span class="${cur > b ? 'is-up' : 'is-down'}">${cur}</span>`;
}

function typeLine(c: CardView): string {
  const mt = c.monsterType ?? 'effect';
  const parts = [c.race ?? '?'];
  if (mt !== 'normal' && mt !== 'effect') parts.push(MONSTER_TYPES[mt]);
  if (c.pendulum) parts.push('Pendulum');
  if (c.tuner) parts.push('Tuner');
  parts.push(mt === 'normal' ? 'Thường' : 'Hiệu ứng');
  return parts.join(' / ');
}

function textBox(c: CardView, o: RenderOpts): string {
  const body = c.text
    ? `<p class="mc-eff" style="--fs:${EFF_STEPS[startStep(c.text.length, 130, 200, 280)]}">${esc(c.text)}</p>`
    : `<p class="mc-eff is-flavor">${esc(c.flavor ?? '')}</p>`;
  if (c.kind !== 'monster') return `<div class="mc-text">${body}</div>`;
  const stats =
    c.monsterType === 'link'
      ? `<span><small>ATK/</small>${stat(c.atk, o.atk)}</span><span><small>LINK–</small>${c.linkRating ?? 0}</span>`
      : `<span><small>ATK/</small>${stat(c.atk, o.atk)}</span><span><small>DEF/</small>${stat(c.def, o.def)}</span>`;
  return `<div class="mc-text mc-text--mon"><div class="mc-type">[${esc(typeLine(c))}]</div>${body}<div class="mc-stats">${stats}</div></div>`;
}

/** Dải dưới ảnh ở chế độ field (cỡ sm): ATK/DEF chữ to (Link: ATK + LINK-n), Phép/Bẫy: loại; sao/hạng ở góc ảnh. */
function mini(c: CardView, o: RenderOpts): string {
  if (c.kind !== 'monster') {
    const sub = (c.kind === 'spell' ? SPELL_SUB : TRAP_SUB)[c.subtype ?? 'normal'] ?? '';
    return `<div class="mc-mini mc-mini--st"><span>${c.kind === 'spell' ? 'PHÉP' : 'BẪY'}</span><small>${esc(sub)}</small></div>`;
  }
  const lv =
    c.monsterType === 'link'
      ? ''
      : `<b class="mc-lv${c.monsterType === 'xyz' ? ' mc-lv--rank' : ''}">★${c.monsterType === 'xyz' ? c.rank ?? c.level ?? 0 : c.level ?? 0}</b>`;
  const right = c.monsterType === 'link' ? `<small>LINK-</small>${c.linkRating ?? 0}` : stat(c.def, o.def);
  return `${lv}<div class="mc-mini"><span class="mc-mini-atk">${stat(c.atk, o.atk)}</span><span class="mc-mini-def">${right}</span></div>`;
}

function setNo(c: CardView): string {
  const t = c.tags[0];
  const sys = t ? TAGS[t]?.label ?? t.replace(/-/g, ' ') : '';
  return `<span class="mc-setno"><span>${esc([sys, c.code ?? ''].filter(Boolean).join(' · '))}</span></span>`;
}

function badges(o: RenderOpts): string {
  let s = '';
  if (o.materials) s += `<span class="mc-badge" title="${o.materials} nguyên liệu Xyz">◎${o.materials}</span>`;
  if (o.counters) s += `<span class="mc-badge mc-badge--ctr" title="${o.counters} counter">●${o.counters}</span>`;
  return s;
}

const MODE_SIZE = { field: 'sm', hand: 'md', detail: 'lg' } as const;

/**
 * Vẽ 1 lá thành phần tử DOM. Không giữ state: dữ liệu đổi thì gọi lại.
 * Phần tử có `data-id` = id lá. Sau khi gắn vào trang, tên và chữ hiệu ứng tự co cho vừa.
 */
export function renderCard(c: CardView, o: RenderOpts = {}): HTMLElement {
  const el = document.createElement('div');
  const size = o.size ?? MODE_SIZE[o.mode ?? 'hand'];
  const cls = ['mc', `mc--${size}`];
  if (o.position === 'def') cls.push('mc--def');
  if (o.selected) cls.push('is-selected');
  if (o.targetable) cls.push('is-targetable');
  if (o.negated) cls.push('is-negated');
  el.dataset.id = c.id;

  if (o.faceDown) {
    cls.push('mc--back');
    el.className = cls.join(' ');
    el.innerHTML = `<div class="mc-back"><span>MEME<br>DUEL</span></div>${badges(o)}`;
    el.title = 'Lá úp';
    return el;
  }

  cls.push(`mc--${frameOf(c)}`);
  if (size === 'sm') el.title = c.name; // trên sân không có tên: rê chuột / chạm mở chi tiết để xem đủ
  if (c.pendulum) cls.push('mc--pend');
  el.className = cls.join(' ');
  el.innerHTML =
    `<div class="mc-face">` +
    `<div class="mc-name${lenClass(c.name, 18, 28)}"><span title="${esc(c.name)}">${esc(c.name)}</span></div>` +
    attrBadge(c) +
    line(c) +
    art(c) +
    (c.pendulum ? pend(c) : '') +
    setNo(c) +
    textBox(c, o) +
    mini(c, o) +
    `<span class="mc-foot"><span>${esc(c.id.toUpperCase())}</span><span>Meme Duel</span></span>` +
    `</div>` +
    badges(o);
  scheduleFit(el);
  return el;
}

// ─────────────────────────── tự co chữ ───────────────────────────
// Gom mọi lá vừa vẽ, đợi 1 khung hình (lúc đó trang gọi đã gắn lá vào DOM), đọc kích thước hết rồi mới ghi.
// Lá chưa gắn / chưa có kích thước (vd. trong dialog chưa mở) thì thử lại tối đa 30 khung hình rồi bỏ:
// vẫn còn bậc co bằng CSS làm phương án dự phòng.

/** Bề rộng (px) vẽ mặt lá ở chế độ hand trước khi thu nhỏ; = cỡ lg mặc định. */
export const HAND_BASE = 300;

const pending = new Map<HTMLElement, number>();
let frame = 0;

function scheduleFit(el: HTMLElement): void {
  pending.set(el, 0);
  frame ||= requestAnimationFrame(flushFit);
}

function flushFit(): void {
  frame = 0;
  const ready: HTMLElement[] = [];
  const widths = new Map<HTMLElement, number>();
  // Trong trận, trải việc đo chữ của tay mở đầu qua nhiều khung.
  const perFrame = document.body.classList.contains('duel-page') ? 2 : Infinity;
  for (const [el, tries] of [...pending]) {
    pending.delete(el);
    const width = el.isConnected ? el.offsetWidth : 0;
    if (width) {
      ready.push(el);
      widths.set(el, width);
      if (ready.length >= perFrame) break;
    }
    else if (tries < 30) pending.set(el, tries + 1);
  }
  // đọc tên + dòng [Tộc / Loại]: một dòng, ép ngang trước (tối thiểu 0,55), thiếu nữa mới giảm cỡ chữ. Không cắt chữ ở md/lg.
  // chế độ hand (md): vẽ mặt lá ở bề rộng gốc HAND_BASE rồi scale() xuống, để mọi khối và cách ngắt dòng giống hệt lá lớn
  for (const el of ready) {
    if (!el.classList.contains('mc--md')) continue;
    el.style.setProperty('--k', (widths.get(el)! / HAND_BASE).toFixed(5));
    el.classList.add('is-scaled');
  }
  const lines = ready.flatMap((el) => {
    const mm = (el.classList.contains('is-scaled') ? HAND_BASE : widths.get(el)!) / 59;
    const sm = el.classList.contains('mc--sm');
    const out: LineFit[] = [];
    const name = el.querySelector<HTMLElement>('.mc-name > span');
    // chỗ cho tên: từ mép trái chữ tới trước vòng thuộc tính (spec nameText); cỡ sm chiếm gần hết thanh (55 − 2 − 2 mm)
    if (name) out.push(measureLine(name, sm ? 51 * mm : (SPEC.nameText.right - SPEC.nameText.left) * mm, sm));
    const type = el.querySelector<HTMLElement>('.mc-type');
    if (type && !sm) out.push(measureLine(type, (SPEC.textIn.right - SPEC.textIn.left) * mm, false));
    return out;
  });
  for (const l of lines) writeLine(l);
  // tên quá dài ở md/lg (ép 0,55 vẫn phải giảm cỡ dưới 80 %): xuống 2 dòng ở cỡ 62 % cho dễ đọc trên điện thoại
  for (const l of lines) if (l.el.parentElement?.classList.contains('mc-name') && !l.clip && l.k < 0.8) twoLines(l);
  // chữ hiệu ứng: co theo bậc cố định EFF_STEPS tới khi vừa, rồi tới các bậc chặt (xem stepToFit)
  for (const el of ready) {
    if (el.classList.contains('mc--sm')) continue;
    for (const p of el.querySelectorAll<HTMLElement>('.mc-eff, .mc-pend p')) stepToFit(p);
  }
  if (pending.size) frame = requestAnimationFrame(flushFit);
}

// text-box cắt phần trên dòng đầu nên scrollHeight luôn lớn hơn clientHeight: đo đáy dòng chữ cuối thay vì scrollHeight
const range = document.createRange();
export function textOverflows(p: HTMLElement): boolean {
  range.selectNodeContents(p);
  return range.getBoundingClientRect().bottom > p.getBoundingClientRect().bottom + 0.5;
}

/** Tỉ lệ ép ngang thấp nhất trước khi phải giảm cỡ chữ (tên, dòng loại). */
export const MIN_SCALE_X = 0.55;

interface LineFit { el: HTMLElement; px: number; k: number; sx: number; clip: boolean; avail: number }

function measureLine(el: HTMLElement, avail: number, allowClip: boolean): LineFit {
  if (el.classList.contains('is-2line')) {
    // đo lại từ trạng thái 1 dòng
    el.classList.remove('is-2line');
    el.style.width = el.style.fontSize = '';
  }
  // tính từ cỡ chữ gốc (lưu ở data-base) để đo lại lần nữa không bị thu nhỏ chồng lên
  const cur = parseFloat(getComputedStyle(el).fontSize);
  const base = Number(el.dataset.base) || cur;
  el.dataset.base = String(base);
  const fit = avail / Math.max(1, el.offsetWidth * (base / cur));
  const sx = Math.min(1, Math.max(MIN_SCALE_X, fit));
  // cỡ sm: hết mức ép thì cắt "…" (tên đủ nằm ở title, xem lá phóng to); md/lg: giảm cỡ chữ cho vừa, không cắt
  const k = allowClip || fit >= MIN_SCALE_X ? 1 : fit / MIN_SCALE_X;
  return { el, px: base, k, sx, clip: allowClip && fit < MIN_SCALE_X, avail };
}

function writeLine(l: LineFit): void {
  l.el.classList.remove('is-2line');
  l.el.style.width = '';
  l.el.style.fontSize = l.k < 1 ? `${(l.px * l.k).toFixed(2)}px` : '';
  l.el.style.setProperty('--sx', l.sx.toFixed(3));
  l.el.style.maxWidth = l.clip ? `${(l.avail / l.sx).toFixed(1)}px` : '';
  l.el.classList.toggle('is-clip', l.clip);
}

function twoLines(l: LineFit): void {
  const el = l.el;
  el.classList.add('is-2line');
  const px = l.px * 0.62;
  el.style.fontSize = `${px.toFixed(2)}px`;
  for (const sx of [1, 0.9, 0.8, 0.7, 0.62, MIN_SCALE_X]) {
    el.style.width = `${(l.avail / sx).toFixed(1)}px`;
    el.style.setProperty('--sx', String(sx));
    if (el.offsetHeight <= px * 1.8) return; // hộp cắt theo chữ hoa: 2 dòng ≈ 1 em + 1 chữ hoa
  }
}

/** Các bậc chặt khi đã ở cỡ nhỏ nhất của EFF_STEPS: dòng sát hơn, rồi chữ hẹp hơn (trục wdth của Noto Serif). */
const TIGHT = [
  { lh: '1', st: '90%' },
  { lh: '0.97', st: '75%' },
  { lh: '0.95', st: '62.5%' },
] as const;

/**
 * Co chữ hiệu ứng tới khi dòng cuối nằm trong ô: bậc EFF_STEPS → bậc chặt TIGHT → giảm tiếp cỡ chữ 0,06 mm/bậc.
 * Không bao giờ để chữ bị che; `data-fit` ghi lại đã phải dùng tới đâu ("tight-1..3", "below-min") để trang kiểm tra liệt kê.
 */
function stepToFit(p: HTMLElement): void {
  let i = Math.max(0, EFF_STEPS.indexOf(Number(p.style.getPropertyValue('--fs')) as (typeof EFF_STEPS)[number]));
  while (textOverflows(p) && i < EFF_STEPS.length - 1) p.style.setProperty('--fs', String(EFF_STEPS[++i]));
  delete p.dataset.fit;
  for (let t = 0; t < TIGHT.length && textOverflows(p); t++) {
    p.style.setProperty('--lh', TIGHT[t]!.lh);
    p.style.setProperty('--st', TIGHT[t]!.st);
    p.dataset.fit = `tight-${t + 1}`;
  }
  let fs = EFF_STEPS.at(-1)!;
  while (textOverflows(p) && fs > 0.7) {
    fs = Math.round((fs - 0.06) * 100) / 100;
    p.style.setProperty('--fs', String(fs));
    p.dataset.fit = 'below-min';
  }
}

// phông tải xong (hoặc đổi) thì đo lại: đo bằng phông dự phòng hẹp hơn sẽ tưởng tên đã vừa
document.fonts?.addEventListener('loadingdone', () => fitCards());

/** Co lại tên/chữ cho các lá trong `root` (gọi khi lá được hiện ra sau: đổi kích thước, mở dialog…). */
export function fitCards(root: ParentNode = document): void {
  root.querySelectorAll<HTMLElement>('.mc:not(.mc--back)').forEach((el) => scheduleFit(el));
}
