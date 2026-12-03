import { mountNav } from './shared';
import { MIN_SCALE_X, renderCard, textOverflows, whenCardsFit } from '../src/ui/card';
import { CARD_W, EFF_STEPS, SPEC } from '../src/ui/card/spec';
import { catalog, longest } from './frames.cases';

mountNav();

const WIDTH = 300;
const UNIT = WIDTH / CARD_W;
const TOL = 0.5;
const { cards, problems } = catalog;
const board = document.getElementById('board')!;
const summary = document.getElementById('sum')!;
const sample = document.getElementById('worst')!;
const ctx = document.createElement('canvas').getContext('2d')!;

interface Row { name: string; code: string; file: string; part: string; detail: string; chars: number }
const fitted: Row[] = [];
const hidden: Row[] = [];
const min = { nameScale: 1, effectMm: 1.83, pendMm: 1.5, titleFont: 1 };
const runs = new Map<string, number>();

/** Đo phần mực vượt đỉnh chữ hoa theo chính phông của đoạn văn. */
function ascenderOverhang(el: HTMLElement): number {
  const css = getComputedStyle(el);
  ctx.font = css.fontStyle + ' ' + css.fontWeight + ' ' + css.fontSize + ' ' + css.fontFamily;
  const prefix = ctx.font + '|';
  const key = prefix + el.textContent;
  const cached = runs.get(key);
  if (cached !== undefined) return cached;
  const cap = ctx.measureText('H').actualBoundingBoxAscent;
  const asc = ctx.measureText(el.textContent!.replace(/\n/g, ' ')).actualBoundingBoxAscent;
  const value = Math.max(0, asc - cap);
  runs.set(key, value);
  return value;
}

function inspect(c: typeof cards[number], card: HTMLElement): void {
  const base = { name: c.name, code: c.code, file: c.file };
  const q = (sel: string) => card.querySelector<HTMLElement>(sel);
  const rect = card.getBoundingClientRect();
  const check = (bad: boolean, part: string, detail: string, chars: number): void => {
    if (bad) hidden.push({ ...base, part, detail, chars });
  };

  const title = q('.mc-name span')!;
  const name = title.getBoundingClientRect();
  const sx = Number(title.style.getPropertyValue('--sx') || '1');
  const font = Number(title.style.getPropertyValue('--font-k') || '1');
  const two = title.classList.contains('is-2line');
  min.nameScale = Math.min(min.nameScale, sx);
  min.titleFont = Math.min(min.titleFont, font);
  if (two || sx < 0.9 || font < 1) fitted.push({
    ...base, part: 'Tên', detail: (two ? 'Hai dòng · ' : '') + 'rộng ' + Math.round(sx * 100)
      + '% · cỡ ' + Math.round(font * 100) + '%', chars: c.name.length,
  });
  check(sx < MIN_SCALE_X, 'Tên', 'Ép ngang dưới ngưỡng', c.name.length);
  check(name.right > rect.left + SPEC.nameText.right * UNIT + TOL
    || name.top - ascenderOverhang(title) < rect.top + SPEC.name[1] * UNIT - TOL
    || name.bottom > rect.top + SPEC.name[3] * UNIT + TOL, 'Tên', 'Vượt thanh tên hoặc chạm ô thuộc tính', c.name.length);

  const lengths: [string, string, string][] = [
    ['.mc-eff', 'Hiệu ứng', c.text ?? c.flavor ?? ''],
    ['.mc-copy--pend p', 'Hiệu ứng Pendulum', c.pendulumText ?? ''],
  ];
  for (const [sel, part, content] of lengths) {
    const el = q(sel);
    if (!el || !content) continue;
    const size = parseFloat(getComputedStyle(el).fontSize) / UNIT;
    if (sel === '.mc-eff') min.effectMm = Math.min(min.effectMm, size);
    else min.pendMm = Math.min(min.pendMm, size);
    if (el.dataset.fit || size < EFF_STEPS[EFF_STEPS.length - 2]! - 0.01) fitted.push({
      ...base, part, detail: size.toFixed(2) + ' mm' + (el.dataset.fit === 'condensed' ? ' · mặt chữ hẹp' : ''),
      chars: content.length,
    });
    check(textOverflows(el), part, 'Vượt vùng xuống dòng', content.length);
    check(ascenderOverhang(el) > SPEC.effectHeadroom * UNIT + TOL, part, 'Dấu vượt lề trên', content.length);
  }
  for (const [sel, part, left, right] of [
    ['.mc-type', 'Dòng tộc/loại', SPEC.textIn.left, SPEC.textIn.right],
    ['.mc-stats', 'ATK/DEF/LINK', SPEC.textIn.left, SPEC.stats.right],
    ['.mc-setno span', 'Mã dưới ảnh', SPEC.setno.left, SPEC.setno.right],
    ['.mc-id', 'Mã ở chân lá', SPEC.foot.left, SPEC.foot.idLimit],
  ] as const) {
    const el = q(sel);
    if (!el?.getClientRects().length) continue;
    const r = el.getBoundingClientRect();
    check(r.left < rect.left + left * UNIT - TOL || r.right > rect.left + right * UNIT + TOL,
      part, 'Vượt lề ngang', el.textContent!.length);
  }
}

for (let start = 0; start < cards.length; start += 96) {
  const batch = cards.slice(start, start + 96).map((c) => ({ c, el: renderCard(c, { mode: 'detail' }) }));
  board.replaceChildren(...batch.map(({ el }) => el));
  await whenCardsFit(board);
  for (const { c, el } of batch) inspect(c, el);
}
board.replaceChildren();

const items = ([
  ['Tên dài nhất', 'name'], ['Hiệu ứng dài nhất', 'text'], ['Hiệu ứng Pendulum dài nhất', 'pendulumText'],
] as const).map(([label, prop]) => {
  const card = longest(cards, prop);
  return { label, name: card.name, code: card.code, chars: card[prop]?.length ?? 0 };
});
for (const { label, name, code, chars } of items) {
  const li = document.createElement('li');
  li.textContent = label + ' · ' + name + ' (' + code + '), ' + chars + ' ký tự';
  sample.append(li);
}
fitted.sort((a, b) => b.chars - a.chars);
summary.textContent = cards.length.toLocaleString('vi') + ' lá · ' + hidden.length + ' mục tràn · cỡ nhỏ nhất '
  + min.effectMm.toFixed(2) + ' mm (hiệu ứng) / ' + min.pendMm.toFixed(2) + ' mm (Pendulum)';
const tbody = document.querySelector('tbody')!;
for (const row of [...hidden, ...fitted]) {
  const tr = tbody.insertRow();
  for (const value of [row.name, row.code, row.part, row.detail]) tr.insertCell().textContent = value;
}
const report = document.getElementById('report') as HTMLDetailsElement;
report.hidden = !tbody.rows.length;
report.open = hidden.length > 0;
Object.assign(window, {
  __textAudit: { total: cards.length, width: WIDTH, hidden, fitted, min, longest: items, problems, dpr: devicePixelRatio },
});
