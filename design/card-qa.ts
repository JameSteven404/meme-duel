import { mountNav, h } from './shared';
import { renderCard, textOverflows, whenCardsFit, type CardView, type CardSize } from '../src/ui/card';
import { ARROWS, CARD_H, CARD_W, FIELD, SPEC, type Box } from '../src/ui/card/spec';
import { frameCases, type FrameCase } from './frames.cases';

mountNav();

const SIZES: [number, CardSize][] = [[64, 'sm'], [120, 'md'], [300, 'lg'], [360, 'lg']];
const TOLERANCE = 0.5;
const cases = await frameCases(false);
const sandbox = document.getElementById('measure')!;
const preview = document.getElementById('preview')!;
const select = document.getElementById('pick') as HTMLSelectElement;
const grid = document.getElementById('grid') as HTMLInputElement;
const button = document.getElementById('rerun') as HTMLButtonElement;
const out = document.getElementById('result')!;
const orb: Box = [
  SPEC.orb.cx - SPEC.orb.d / 2, SPEC.orb.cy - SPEC.orb.d / 2,
  SPEC.orb.cx + SPEC.orb.d / 2, SPEC.orb.cy + SPEC.orb.d / 2,
];

interface Reading { frame: string; size: number; what: string; want: number; got: number | null; delta: number | null }
let checks = 0;
let maxDelta = 0;
let worst: Reading | undefined;
const widths: Record<number, number> = {};
const fails: Reading[] = [];

function measure(el: HTMLElement, sample: FrameCase, size: number): void {
  const card = el.getBoundingClientRect();
  const def = sample.options?.position === 'def';
  const relative = (node: Element | null): Box | undefined => {
    if (!node) return undefined;
    const r = node.getBoundingClientRect();
    return def ? [card.bottom - r.bottom, r.left - card.left, card.bottom - r.top, r.right - card.left]
      : [r.left - card.left, r.top - card.top, r.right - card.left, r.bottom - card.top];
  };
  const unit = size / CARD_W;
  function compare(what: string, want: number, got?: number, tolerance = TOLERANCE): void {
    checks++;
    const delta = got === undefined ? null : Math.abs(got - want);
    if (delta !== null && tolerance === TOLERANCE) {
      widths[size] = Math.max(widths[size] ?? 0, delta);
      if (delta > maxDelta) {
        maxDelta = delta;
        worst = { frame: sample.key, size, what, want, got: got!, delta };
      }
    }
    if (delta === null || delta >= tolerance) fails.push({ frame: sample.key, size, what, want, got: got ?? null, delta });
  }
  const within = (what: string, ok: boolean): void => compare(what, 1, Number(ok), 0.1);
  const q = (selector: string) => el.querySelector<HTMLElement>(selector);
  function point(what: string, expected: number, actual?: number): void {
    compare(what, expected * unit, actual);
  }
  function box(selector: string, expected: Box): void {
    const r = relative(q(selector));
    ['x1', 'y1', 'x2', 'y2'].forEach((side, i) => point(selector + ' ' + side, expected[i]!, r?.[i]));
  }

  compare('rộng lá', size, def ? card.height : card.width);
  point('cao lá', CARD_H, def ? card.width : card.height);
  point('bo góc', SPEC.radius, parseFloat(getComputedStyle(el).borderTopLeftRadius));
  const o = sample.options;
  within('thế thủ', el.classList.contains('mc--def') === !!def);
  within('nguyên liệu Xyz', !!q('.mc-badge:not(.mc-badge--ctr)') === !!o?.materials);
  within('counter', !!q('.mc-badge--ctr') === !!o?.counters);
  within('vô hiệu', !!q('.mc-negated') === (!!o?.negated && !o.faceDown));
  within('đang chọn', el.classList.contains('is-selected') === !!o?.selected);
  within('mục tiêu', el.classList.contains('is-targetable') === !!o?.targetable);
  if (o?.faceDown) {
    box('.mc-back', [0.5, 0.5, 58.5, 85.5]);
    within('mặt úp', !q('.mc-face') && el.title === 'Lá úp');
    return;
  }

  const face = q('.mc-face')!;
  const rim = getComputedStyle(face).boxShadow.split('inset')[0]!.match(/-?[\d.]+px/g);
  point('viền ngoài', size === 64 ? FIELD.rim : SPEC.border, rim ? parseFloat(rim[3]!) : undefined);
  if (size === 64) {
    box('.mc-art', FIELD.art);
    box('.mc-attr', FIELD.attr);
    box('.mc-mini', FIELD.mini);
    within('ẩn ô chữ trên sân', q('.mc-text')?.getClientRects().length === 0);
    within('tên trên sân', el.title === sample.card.name);
    if (sample.card.pendulum) within('scale trên sân', q('.mc-field-scale')?.textContent === 'P' + (sample.card.pendulumScale ?? 0));
    if (sample.card.monsterType === 'link') within('mũi tên sáng trên sân', el.querySelectorAll('.mc-arr.is-on').length === sample.card.linkArrows?.length);
    return;
  }

  const c = sample.card;
  box('.mc-name', SPEC.name);
  box('.mc-attr', orb);
  box('.mc-art-frame', c.pendulum ? SPEC.pendArtOuter : SPEC.artOuter);
  box('.mc-art', c.pendulum ? SPEC.pendArt : SPEC.art);
  box('.mc-text', SPEC.text);

  const name = relative(q('.mc-name span'));
  point('tên · trái', SPEC.nameText.left, name?.[0]);
  point('tên · baseline', SPEC.nameText.baseline, name?.[3]);
  within('tên nằm trong thanh', !!name && name[2] <= SPEC.nameText.right * unit + 0.1 && name[1] >= SPEC.name[1] * unit - 0.1);

  const isLink = c.monsterType === 'link';
  if (isLink) {
    for (const [arrow, expected] of Object.entries(ARROWS)) box('.mc-arr[data-pos="' + arrow + '"]', expected);
    const lit = [...el.querySelectorAll<HTMLElement>('.mc-arr.is-on')].map((a) => a.dataset.pos);
    within('hướng Link', lit.length === c.linkArrows?.length && lit.every((a) => c.linkArrows?.some((b) => a === b)));
    within('Link Rating', q('.mc-link-rating')?.textContent === 'LINK–' + (c.linkRating ?? 0));
    within('Link bỏ DEF và sao', !q('.mc-stats')?.textContent?.includes('DEF/') && !q('.mc-star'));
  } else if (c.kind === 'monster') {
    const rank = c.monsterType === 'xyz';
    const stars = [...el.querySelectorAll('.mc-star')];
    const n = rank ? c.rank ?? c.level ?? 0 : c.level ?? 0;
    const span = SPEC.artOuter[2] - SPEC.artOuter[0];
    const d = Math.min(SPEC.stars.d, span / Math.max(1, n));
    const gap = Math.max(0, Math.min((rank ? SPEC.rank.pitch : SPEC.stars.pitch) - d, (span - d * n) / Math.max(1, n - 1)));
    const left = rank ? SPEC.rank.left : SPEC.stars.right - (n * d + Math.max(0, n - 1) * gap);
    within('số sao/hạng', n === stars.length);
    for (const [i, star] of stars.entries()) {
      const rect = relative(star);
      point('sao ' + (i + 1) + ' · trái', left + i * (d + gap), rect?.[0]);
      point('sao ' + (i + 1) + ' · tâm Y', SPEC.stars.cy, rect && (rect[1] + rect[3]) / 2);
      point('sao ' + (i + 1) + ' · đường kính', d, rect && rect[2] - rect[0]);
    }
  } else {
    const sub = relative(q('.mc-line--st span'));
    point('loại Phép/Bẫy · phải', SPEC.stLine.right, sub?.[2]);
    point('loại Phép/Bẫy · đỉnh', SPEC.stLine.capTop, sub?.[1]);
    point('loại Phép/Bẫy · baseline', SPEC.stLine.baseline, sub?.[3]);
  }

  if (c.pendulum) {
    box('.mc-pend', SPEC.pend);
    box('.mc-scale--l', [SPEC.pend[0], SPEC.pend[1], SPEC.pend[0] + SPEC.pendScaleW, SPEC.pend[3]]);
    box('.mc-scale--r', [SPEC.pend[2] - SPEC.pendScaleW, SPEC.pend[1], SPEC.pend[2], SPEC.pend[3]]);
    for (const side of ['l', 'r']) within('giá trị scale ' + side, q('.mc-scale--' + side + ' b')?.textContent === String(c.pendulumScale ?? 0));
    const pend = q('.mc-copy--pend p');
    const view = relative(pend);
    point('chữ Pendulum · trái', SPEC.pendEffect.left, view?.[0]);
    point('chữ Pendulum · phải', SPEC.pendEffect.right, view?.[2]);
    point('chữ Pendulum · đỉnh', SPEC.pendEffect.capTop, view?.[1]);
    within('chữ Pendulum vừa', !!pend && !textOverflows(pend));
  }

  const effect = q('.mc-eff');
  const effRect = relative(effect);
  point('hiệu ứng · trái', SPEC.textIn.left, effRect?.[0]);
  point('hiệu ứng · phải', SPEC.textIn.right, effRect?.[2]);
  point('hiệu ứng · đỉnh', c.kind === 'monster' ? SPEC.eff.capTop : SPEC.effSpell.capTop, effRect?.[1]);
  within('hiệu ứng vừa', !!effect && !textOverflows(effect));

  if (c.kind === 'monster') {
    const type = relative(q('.mc-type'));
    point('tộc/loại · trái', SPEC.textIn.left, type?.[0]);
    point('tộc/loại · đỉnh', SPEC.type.capTop, type?.[1]);
    point('tộc/loại · baseline', SPEC.type.baseline, type?.[3]);
    box('.mc-rule', [SPEC.rule.x1, SPEC.rule.y, SPEC.rule.x2, SPEC.rule.y + SPEC.rule.h]);
    for (const [i, stat] of [...el.querySelectorAll('.mc-stats > span')].entries()) {
      const r = relative(stat);
      point('chỉ số ' + (i + 1) + ' · đỉnh', SPEC.stats.capTop, r?.[1]);
      point('chỉ số ' + (i + 1) + ' · baseline', SPEC.stats.baseline, r?.[3]);
    }
    point('chỉ số · phải', SPEC.stats.right, relative(q('.mc-stats'))?.[2]);
  }

  const footer = relative(q('.mc-foot'));
  point('chân lá · trái', SPEC.foot.left, footer?.[0]);
  point('chân lá · phải', SPEC.foot.right, footer?.[2]);
  point('chân lá · đỉnh', SPEC.foot.capTop, footer?.[1]);
  within('mã ở chân lá', q('.mc-id')?.textContent === (c.code || c.id).toUpperCase());
  if (!isLink && !c.pendulum) {
    const num = relative(q('.mc-setno span'));
    point('mã dưới ảnh · phải', SPEC.setno.right, num?.[2]);
    point('mã dưới ảnh · đỉnh', SPEC.setno.capTop, num?.[1]);
  }
}

function overlay(c: CardView, size: CardSize): string {
  const boxes = size === 'sm' ? [FIELD.art, FIELD.attr, FIELD.mini] : [
    SPEC.name, orb, SPEC.text, c.pendulum ? SPEC.pendArtOuter : SPEC.artOuter, c.pendulum ? SPEC.pendArt : SPEC.art,
  ];
  if (size !== 'sm' && c.pendulum) boxes.push(SPEC.pend);
  if (size !== 'sm' && c.monsterType === 'link') boxes.push(...Object.values(ARROWS));
  const marks = size === 'sm' ? [] : [SPEC.nameText.baseline, SPEC.type.baseline, SPEC.rule.y, SPEC.stats.baseline];
  return '<svg class="qa-grid" viewBox="0 0 59 86" aria-hidden="true">' + boxes.map(([a, b, c, d]) =>
    '<rect x="' + a + '" y="' + b + '" width="' + (c - a) + '" height="' + (d - b) + '"/>').join('')
    + marks.map((y) => '<line x1="2" x2="57" y1="' + y + '" y2="' + y + '"/>').join('') + '</svg>';
}

function show(caseItem: FrameCase): void {
  preview.replaceChildren();
  for (const [width, size] of SIZES.slice(0, 3)) {
    const card = renderCard(caseItem.card, { size, ...caseItem.options });
    if (!caseItem.options?.faceDown) card.insertAdjacentHTML('beforeend', overlay(caseItem.card, size));
    const wrap = h('<figure><figcaption></figcaption></figure>');
    wrap.querySelector('figcaption')!.textContent = width + ' px';
    wrap.prepend(card);
    preview.append(wrap);
  }
}

async function run(): Promise<void> {
  button.disabled = true;
  out.textContent = 'Đang đo…';
  const samples = cases.flatMap((test) => SIZES.map(([width, size]) => {
    const el = renderCard(test.card, { size, ...test.options });
    el.style.setProperty('--w', width + 'px');
    return { el, test, width };
  }));
  sandbox.replaceChildren(...samples.map((s) => s.el));
  await whenCardsFit(sandbox);
  checks = 0;
  maxDelta = 0;
  worst = undefined;
  Object.keys(widths).forEach((width) => delete widths[Number(width)]);
  fails.length = 0;
  samples.forEach(({ el, test, width }) => measure(el, test, width));
  sandbox.replaceChildren();
  out.className = fails.length ? 'bad' : 'good';
  out.textContent = (fails.length ? 'Chưa đạt · ' + fails.length + ' lỗi / ' : 'Đạt · ')
    + checks.toLocaleString('vi') + ' phép đo · lệch lớn nhất ' + maxDelta.toFixed(3) + ' px';
  document.getElementById('env')!.textContent = cases.length + ' mẫu · DPR ' + devicePixelRatio
    + ' · ' + (CSS.supports('text-box', 'trim-both cap alphabetic') ? 'Căn theo chân chữ' : 'Trình duyệt dùng căn chữ dự phòng');
  const body = document.querySelector('tbody')!;
  body.replaceChildren(...fails.map(({ frame, size, what, want, got, delta }) => {
    const tr = document.createElement('tr');
    for (const value of [frame, size, what, want.toFixed(3), got?.toFixed(3) ?? '—', delta?.toFixed(3) ?? '—']) {
      tr.insertCell().textContent = String(value);
    }
    return tr;
  }));
  document.getElementById('table')!.hidden = fails.length === 0;
  Object.assign(window, { __cardQa: { checks, fails: [...fails], maxDelta, worst, widths: { ...widths }, dpr: devicePixelRatio, specimens: samples.length } });
  button.disabled = false;
}

select.replaceChildren(...cases.map((test) => new Option(test.label, test.key)));
select.value = 'link';
select.onchange = () => show(cases.find((test) => test.key === select.value)!);
grid.onchange = () => preview.classList.toggle('show-grid', grid.checked);
button.onclick = run;
select.onchange(new Event('change'));
await run();
