/// <reference types="vite/client" />
// Kiểm tra máy cho khung lá: vẽ 10 loại khung × 3 cỡ × zoom 100/125/150 %, đo từng phần bằng getBoundingClientRect
// rồi so với src/ui/card/spec.ts. Lệch quá 0,5 px là hỏng. Kết quả cũng để ở window.__cardQa cho script đọc.
import { mountNav, h } from './shared';
import { renderCard, textOverflows } from '../src/ui/card';
import { SPEC, type Box } from '../src/ui/card/spec';
import { parseCatalog, type CatCard } from './data/catalog-md';

mountNav();

const mdFiles = import.meta.glob<string>(['../docs/card-list-v1.md', '../docs/cards/expansion-*.md'], { query: '?raw', import: 'default', eager: true });
const { cards } = parseCatalog(Object.entries(mdFiles).map(([p, md]) => ({ file: p.replace('../', ''), md })).sort((a, b) => a.file.localeCompare(b.file, 'en', { numeric: true })));

const FRAMES: [string, (c: CatCard) => boolean][] = [
  ['normal', (c) => c.monsterType === 'normal' && !c.pendulum],
  ['effect', (c) => c.monsterType === 'effect' && !c.pendulum],
  ['fusion', (c) => c.monsterType === 'fusion'],
  ['ritual', (c) => c.monsterType === 'ritual'],
  ['synchro', (c) => c.monsterType === 'synchro'],
  ['xyz', (c) => c.monsterType === 'xyz'],
  ['link', (c) => c.monsterType === 'link'],
  ['pendulum', (c) => !!c.pendulum && !!c.pendulumText],
  ['spell', (c) => c.kind === 'spell'],
  ['trap', (c) => c.kind === 'trap'],
];
const SIZES = [64, 120, 300] as const;
const ZOOMS = [1, 1.25, 1.5] as const;
const TOL = 0.5;

// chế độ field (cỡ sm), bảng "Chế độ field" trong CARD-SPEC.md
const SM = { art: [3, 3, 56, 56] as Box, attr: [42, 3, 56, 17] as Box, mini: [3, 58, 56, 83] as Box };

type Fail = { frame: string; size: number; zoom: number; what: string; want: number; got: number };
const fails: Fail[] = [];
let checks = 0;

const board = document.getElementById('board')!;
const grid = (document.getElementById('grid') as HTMLInputElement);

const placed: { el: HTMLElement; frame: string; size: number; zoom: number }[] = [];
for (const zoom of ZOOMS) {
  const sec = h(`<section class="zoom"><h2>Zoom ${zoom * 100}%</h2><div class="row"></div></section>`);
  const row = sec.querySelector<HTMLElement>('.row')!;
  row.style.zoom = String(zoom);
  for (const [frame, test] of FRAMES) {
    const c = cards.find(test);
    if (!c) continue;
    for (const size of SIZES) {
      const wrap = h(`<div class="cell"></div>`);
      const el = renderCard(c, { size: size === 64 ? 'sm' : size === 120 ? 'md' : 'lg' });
      el.style.setProperty('--w', `${size}px`);
      wrap.append(el);
      row.append(wrap);
      placed.push({ el, frame, size, zoom });
    }
  }
  board.append(sec);
}

/** Lưới chồng: vẽ đúng các hộp/đường trong bảng số đo lên lá (để nhìn bằng mắt). */
function overlay(el: HTMLElement, sm: boolean): void {
  const boxes: Box[] = sm ? [SM.art, SM.attr, SM.mini] : [SPEC.name, SPEC.text, SPEC.artOuter, SPEC.art];
  if (!sm && el.classList.contains('mc--pend')) boxes.push(SPEC.pendArt, SPEC.pend);
  const lines = sm ? [] : [SPEC.nameText.baseline, SPEC.type.capTop, SPEC.type.baseline, SPEC.eff.capTop, SPEC.rule.y, SPEC.stats.baseline, SPEC.stats.capTop];
  const svg = `<svg class="qa-grid" viewBox="0 0 59 86" preserveAspectRatio="none">${boxes
    .map(([a, b, c, d]) => `<rect x="${a}" y="${b}" width="${c - a}" height="${d - b}"/>`)
    .join('')}${lines.map((y) => `<line x1="0" x2="59" y1="${y}" y2="${y}"/>`).join('')}<line class="mid" x1="29.5" x2="29.5" y1="0" y2="86"/></svg>`;
  el.insertAdjacentHTML('beforeend', svg);
}

function measure(): void {
  fails.length = 0;
  checks = 0;
  for (const { el, frame, size, zoom } of placed) {
    const card = el.getBoundingClientRect();
    const k = card.width / 59; // px đo được cho 1 mm (đã gồm zoom)
    const rel = (q: string) => {
      const n = el.querySelector(q);
      if (!n) return null;
      const r = n.getBoundingClientRect();
      return { l: (r.left - card.left) / k, t: (r.top - card.top) / k, r: (r.right - card.left) / k, b: (r.bottom - card.top) / k };
    };
    const eq = (what: string, want: number, got: number | undefined) => {
      checks++;
      if (got === undefined || Math.abs(want - got) * k > TOL * zoom) fails.push({ frame, size, zoom, what, want, got: got ?? NaN });
    };
    const box = (what: string, q: string, b: Box) => {
      const r = rel(q);
      eq(`${what}.x1`, b[0], r?.l); eq(`${what}.y1`, b[1], r?.t); eq(`${what}.x2`, b[2], r?.r); eq(`${what}.y2`, b[3], r?.b);
    };
    const pend = el.classList.contains('mc--pend');
    if (size === 64) {
      box('field.art', '.mc-art', SM.art);
      box('field.attr', '.mc-attr', SM.attr);
      box('field.mini', '.mc-mini', SM.mini);
      continue;
    }
    box('name', '.mc-name', SPEC.name);
    box('text', '.mc-text', SPEC.text);
    box('art', '.mc-art', pend ? SPEC.pendArt : SPEC.art);
    if (pend) box('pend', '.mc-pend', SPEC.pend);
    // tên: mép trái + chân chữ (hộp chữ đã cắt theo chữ hoa/chân chữ)
    const nm = rel('.mc-name span');
    eq('nameText.left', SPEC.nameText.left, nm?.l);
    eq('nameText.baseline', SPEC.nameText.baseline, nm?.b);
    const orb = rel('.mc-attr');
    if (orb) {
      eq('orb.cx', SPEC.orb.cx, (orb.l + orb.r) / 2);
      eq('orb.cy', SPEC.orb.cy, (orb.t + orb.b) / 2);
      eq('orb.d', SPEC.orb.d, orb.r - orb.l);
    }
    const stars = [...el.querySelectorAll('.mc-star')].map((s) => {
      const r = s.getBoundingClientRect();
      return { l: (r.left - card.left) / k, r: (r.right - card.left) / k, cy: ((r.top + r.bottom) / 2 - card.top) / k };
    });
    if (stars.length) {
      const rank = el.querySelector('.mc-line--rank');
      const sp = rank ? SPEC.rank : SPEC.stars;
      stars.forEach((s, i) => {
        eq(`star${i + 1}.cy`, sp.cy, s.cy);
        eq(`star${i + 1}.d`, sp.d, s.r - s.l);
        // vị trí từng sao suy từ bước: Xyz tính từ trái, sao thường tính từ phải
        const want = rank ? SPEC.rank.left + i * SPEC.rank.pitch : SPEC.stars.right - (stars.length - i) * SPEC.stars.pitch;
        eq(`star${i + 1}.x1`, want, s.l);
      });
    }
    const st = rel('.mc-line--st span');
    if (st) {
      eq('stLine.capTop', SPEC.stLine.capTop, st.t);
      eq('stLine.baseline', SPEC.stLine.baseline, st.b);
      eq('stLine.right', SPEC.stLine.right, st.r);
    }
    const ty = rel('.mc-type');
    if (ty) {
      eq('type.capTop', SPEC.type.capTop, ty.t);
      eq('type.baseline', SPEC.type.baseline, ty.b);
      eq('type.left', SPEC.textIn.left, ty.l);
    }
    const ef = rel('.mc-eff');
    const spellish = el.classList.contains('mc--spell') || el.classList.contains('mc--trap');
    eq('eff.capTop', spellish ? SPEC.effSpell.capTop : SPEC.eff.capTop, ef?.t);
    eq('eff.left', SPEC.textIn.left, ef?.l);
    eq('eff.right', SPEC.textIn.right, ef?.r);
    const effEl = el.querySelector<HTMLElement>('.mc-eff');
    checks++;
    if (effEl && textOverflows(effEl)) fails.push({ frame, size, zoom, what: 'eff.overflow', want: 0, got: 1 });
    if (el.querySelector('.mc-stats')) {
      const rule = getComputedStyle(el.querySelector('.mc-text')!, '::after');
      const text = rel('.mc-text')!;
      // giá trị computed là px bố cục của mặt lá (chế độ hand vẽ ở 300 px rồi scale), đổi ra mm theo bề rộng mặt lá
      const lk = parseFloat(getComputedStyle(el.querySelector('.mc-face')!).width) / 59;
      eq('rule.y', SPEC.rule.y, text.t + parseFloat(rule.top) / lk);
      eq('rule.x1', SPEC.rule.x1, text.l + parseFloat(rule.left) / lk);
      eq('rule.x2', SPEC.rule.x2, text.l + (parseFloat(rule.left) + parseFloat(rule.width)) / lk);
      const spans = [...el.querySelectorAll('.mc-stats > span')].map((s) => s.getBoundingClientRect());
      spans.forEach((r, i) => {
        eq(`stats${i + 1}.capTop`, SPEC.stats.capTop, (r.top - card.top) / k);
        eq(`stats${i + 1}.baseline`, SPEC.stats.baseline, (r.bottom - card.top) / k);
      });
      const last = spans.at(-1);
      eq('stats.right', SPEC.stats.right, last && (last.right - card.left) / k);
    }
    if (!pend && !el.classList.contains('mc--link')) {
      const sn = rel('.mc-setno span');
      eq('setno.right', SPEC.setno.right, sn?.r);
      eq('setno.capTop', SPEC.setno.capTop, sn?.t);
    }
  }
  const out = document.getElementById('result')!;
  out.className = fails.length ? 'bad' : 'ok';
  out.textContent = fails.length ? `HỎNG: ${fails.length} / ${checks} phép đo lệch > ${TOL} px` : `ĐẠT: ${checks} phép đo, tất cả lệch ≤ ${TOL} px`;
  const tbody = document.querySelector('#fails tbody')!;
  tbody.replaceChildren(
    ...fails.slice(0, 400).map((f) => {
      const tr = document.createElement('tr');
      const dPx = (f.got - f.want) * (f.size / 59) * f.zoom;
      tr.innerHTML = `<td>${f.frame}</td><td>${f.size}</td><td>${f.zoom * 100}%</td><td>${f.what}</td><td>${f.want.toFixed(2)}</td><td>${f.got.toFixed(2)}</td><td>${dPx.toFixed(2)}</td>`;
      return tr;
    }),
  );
  Object.assign(window, { __cardQa: { checks, fails: [...fails], dpr: devicePixelRatio, textBox: CSS.supports('text-box', 'trim-both cap alphabetic') } });
}

// ?ref=<mã lá thật>&kind=effect|spell|xyz|pendulum : chồng lá của ta (rộng 813 px) lên ảnh lá thật 813 × 1185, mờ 50 %, và đặt cạnh nhau
const ref = new URLSearchParams(location.search).get('ref');
if (ref) {
  const kind = new URLSearchParams(location.search).get('kind') ?? 'effect';
  const test = FRAMES.find(([f]) => f === kind)?.[1] ?? FRAMES[1]![1];
  const c = cards.find((x) => test(x) && (kind !== 'effect' || x.level === 6)) ?? cards.find(test)!;
  const cmp = h(`<section class="cmp"><div class="ov"><img alt="lá thật"></div><div class="side"></div><div class="side"><img alt="lá thật"></div></section>`);
  cmp.querySelectorAll('img').forEach((i) => (i.src = `https://images.ygoprodeck.com/images/cards/${ref}.jpg`));
  const a = renderCard(c, { size: 'lg' });
  a.style.setProperty('--w', '813px');
  cmp.querySelector('.ov')!.append(a);
  const b = renderCard(c, { size: 'lg' });
  b.style.setProperty('--w', '813px');
  cmp.querySelector('.side')!.append(b);
  board.before(cmp);
}

grid.onchange =() => document.body.classList.toggle('show-grid', grid.checked);
for (const p of placed) overlay(p.el, p.size === 64);
// đo sau khi phông tải xong và fitCards đã chạy
await document.fonts.ready;
requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(measure)));
document.getElementById('rerun')!.onclick = measure;
document.getElementById('env')!.textContent = `devicePixelRatio ${devicePixelRatio} · text-box ${CSS.supports('text-box', 'trim-both cap alphabetic') ? 'có' : 'KHÔNG (số đo chữ sẽ lệch)'}`;
