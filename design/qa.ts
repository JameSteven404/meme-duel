// Tự kiểm tra khung lá trên dữ liệu thật. Mỗi lá: vẽ cỡ lg/md/sm, đo DOM, ghi lỗi (fail) hoặc cảnh báo (warn).
// Chạy: mở /design/qa.html. Kết quả: window.__qa = { total, fail, warn, cases: [{ id, name, issues }] }.
import { mountNav, h } from './shared';
import { renderCard, fromCardDef, type CardView, type CardDefLike } from '../src/ui/card';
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

  const name = q('.mc-name');
  if (name && name.scrollWidth > name.clientWidth + 1) fail(`tên bị cắt (${c.name.length} ký tự)`);
  const eff = q('.mc-eff');
  if (eff && eff.scrollHeight > eff.clientHeight + 2) warn('chữ hiệu ứng dài hơn ô, phải cuộn');
  const pend = q('.mc-pend p');
  if (pend && pend.scrollHeight > pend.clientHeight + 2) warn('chữ Pendulum dài hơn ô, phải cuộn');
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
for (const c of cards) {
  const box = h(`<div class="case panel"><small>${c.id}</small><div class="sizes"></div><ul></ul></div>`);
  grid.append(box);
  let issues: Issue[];
  try {
    const lg = renderCard(c, { size: 'lg' });
    box.querySelector('.sizes')!.append(lg, renderCard(c, { size: 'md' }), renderCard(c, { size: 'sm' }));
    issues = check(c, lg);
  } catch (e) {
    issues = [{ level: 'fail', msg: `lỗi khi vẽ: ${(e as Error).message}` }];
  }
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
