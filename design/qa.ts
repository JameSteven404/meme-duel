// Tự kiểm tra khung lá trên dữ liệu thật. Mỗi lá: vẽ cỡ lg/md/sm, đo DOM, ghi lỗi (fail) hoặc cảnh báo (warn).
// Chạy: mở /design/qa.html. Kết quả: window.__qa = { total, fail, warn, cases: [{ id, name, issues }] }.
import { mountNav, h } from './shared';
import { renderCard, fromCardDef, textOverflows, type CardView, type CardDefLike } from '../src/ui/card';
import { SPEC } from '../src/ui/card/spec';
import rawCards from '../docs/balance/effects-v1.json';
import { describeCard } from '../src/cards/describe';
import type { CardDef } from '../src/cards/schema';
import { CARD_TEXT, nameKey } from './data/card-text';

mountNav();

type Level = 'fail' | 'warn';
interface Issue { level: Level; msg: string }
interface Case { id: string; name: string; issues: Issue[] }

const raw = rawCards as unknown as (CardDefLike & { pendulumEffects?: unknown[] })[];
const hasPendEffect = new Set(raw.filter((d) => d.pendulumEffects?.length).map((d) => d.id));
const nameById = new Map(raw.map((d) => [d.id, d.name]));
// chữ hiệu ứng sinh từ dữ liệu (luôn khớp effects); markdown chỉ còn dùng cho câu đùa của quái thường
const cards: CardView[] = raw.map((d) =>
  fromCardDef(d, {
    ...describeCard(d as unknown as CardDef, (id) => nameById.get(id)),
    flavor: CARD_TEXT.get(nameKey(d.name))?.flavor,
  }),
);

/** Đo 1 lá đã gắn vào DOM. */
function check(c: CardView, lg: HTMLElement): Issue[] {
  const out: Issue[] = [];
  const fail = (msg: string) => out.push({ level: 'fail', msg });
  const warn = (msg: string) => out.push({ level: 'warn', msg });
  const q = (sel: string) => lg.querySelector<HTMLElement>(sel);

  if (c.kind === 'monster') {
    if (q('.mc-attr')?.textContent === '?') fail(`thuộc tính không nhận ra: "${c.attribute}"`);
    if (c.monsterType === 'link') {
      const lit = lg.querySelectorAll('.mc-arr.is-on').length;
      if (lit !== c.linkRating) fail(`mũi tên sáng ${lit} ≠ LINK-${c.linkRating}`);
      if (lit !== (c.linkArrows?.length ?? 0)) fail(`mũi tên sáng ${lit} ≠ linkArrows ${c.linkArrows?.length}`);
    } else {
      const want = c.monsterType === 'xyz' ? c.rank ?? c.level : c.level;
      const stars = lg.querySelectorAll('.mc-star').length;
      if (stars !== want) fail(`số sao ${stars} ≠ ${want}`);
    }
    const line = q('.mc-line');
    if (line && line.scrollWidth > line.clientWidth + 1) fail('hàng sao tràn ngang');
  } else {
    const st = q('.mc-line--st')?.textContent ?? '';
    if (/\[(Phép|Bẫy) \]/u.test(st)) fail(`dòng loại trống (subtype "${c.subtype}")`);
  }

  // tên: đo bề rộng thật sau khi fitCard ép ngang; ép quá hẹp thì khó đọc
  const name = q('.mc-name');
  const span = name?.firstElementChild as HTMLElement | null;
  if (name && span) {
    const avail = ((SPEC.nameText.right - SPEC.nameText.left) * lg.getBoundingClientRect().width) / 59;
    if (span.getBoundingClientRect().width > avail + 1) fail(`tên tràn thanh tên (${c.name.length} ký tự)`);
    const sx = parseFloat(span.style.getPropertyValue('--sx') || '1');
    if (sx < 0.55) warn(`tên bị ép còn ${Math.round(sx * 100)}% bề ngang`);
  }
  // chữ: khung không cuộn, nên còn tràn sau khi co = bị cắt mất chữ
  const mm = lg.getBoundingClientRect().width / 59;
  for (const [sel, label] of [['.mc-eff', 'chữ hiệu ứng'], ['.mc-pend p', 'chữ Pendulum']] as const) {
    const p = q(sel);
    if (!p) continue;
    if (textOverflows(p)) fail(`${label} tràn ô (bị cắt)`);
    const size = parseFloat(getComputedStyle(p).fontSize) / mm;
    if (size < 1.38) warn(`${label} nhỏ ${size.toFixed(2)} mm`);
  }
  // chỉ cảnh báo khi dữ liệu có hiệu ứng Pendulum mà không tìm ra chữ (lá Pendulum không có hiệu ứng ô thì bỏ qua)
  if (hasPendEffect.has(c.id) && !c.pendulumText) warn('thiếu chữ hiệu ứng Pendulum');
  if (!c.text && !c.flavor && !c.pendulumText) warn('thiếu chữ hiệu ứng (không tìm thấy trong card-list)');
  // khung không được phình: tỉ lệ 59:86 giữ nguyên
  const r = lg.getBoundingClientRect();
  if (Math.abs(r.height / r.width - 86 / 59) > 0.02) fail('khung lá sai tỉ lệ');
  return out;
}

const grid = document.getElementById('grid')!;
const cases: Case[] = [];

await document.fonts.ready; // đo sau khi phông đã nạp, nếu không chiều rộng chữ sai
// vẽ hết trước, đợi fitCard (chạy ở khung hình kế tiếp) xong rồi mới đo
const built: { c: CardView; box: HTMLElement; lg: HTMLElement | null; err?: string }[] = [];
for (const c of cards) {
  const box = h(`<div class="case panel"><small>${c.id}</small><div class="sizes"></div><ul></ul></div>`);
  grid.append(box);
  try {
    const lg = renderCard(c, { size: 'lg' });
    box.querySelector('.sizes')!.append(lg, renderCard(c, { size: 'md' }), renderCard(c, { size: 'sm' }));
    built.push({ c, box, lg });
  } catch (e) {
    built.push({ c, box, lg: null, err: (e as Error).message });
  }
}
for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
for (const { c, box, lg, err } of built) {
  const issues: Issue[] = lg ? check(c, lg) : [{ level: 'fail', msg: `lỗi khi vẽ: ${err}` }];
  cases.push({ id: c.id, name: c.name, issues });
  const worst = issues.some((i) => i.level === 'fail') ? 'fail' : issues.length ? 'warn' : '';
  if (worst) box.classList.add(`is-${worst}`);
  box.dataset.ok = String(!worst);
  box.querySelector('ul')!.innerHTML = issues.map((i) => `<li class="${i.level}">${i.msg}</li>`).join('');
}

const fail = cases.filter((c) => c.issues.some((i) => i.level === 'fail')).length;
const warn = cases.filter((c) => c.issues.length && !c.issues.some((i) => i.level === 'fail')).length;
document.getElementById('summary')!.innerHTML = `
  <div class="stat panel"><b>${cases.length}</b>lá đã vẽ</div>
  <div class="stat panel ${fail ? 'is-bad' : 'is-ok'}"><b>${fail}</b>lá lỗi</div>
  <div class="stat panel"><b>${warn}</b>lá chỉ cảnh báo</div>
  <div class="stat panel is-ok"><b>${cases.length - fail - warn}</b>lá sạch</div>`;

const only = document.getElementById('only-issues') as HTMLInputElement;
const applyFilter = () => grid.querySelectorAll<HTMLElement>('.case').forEach((b) => (b.hidden = only.checked && b.dataset.ok === 'true'));
only.onchange = applyFilter;
applyFilter();

Object.assign(window, { __qa: { total: cases.length, fail, warn, cases: cases.filter((c) => c.issues.length) } });
