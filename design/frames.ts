import { mountNav, h } from './shared';
import { renderCard, whenCardsFit, type CardMode, type CardView } from '../src/ui/card';
import { frameCases, GROUPS, type FrameCase, type Group } from './frames.cases';

const root = document.getElementById('rows')!;
const params = new URLSearchParams(location.search);
const view = params.get('view');
const cases = await frameCases();
const frame = () => new Promise<number>(requestAnimationFrame);
mountNav();

const links = [
  ['', 'Mọi loại'], ['?view=scale', 'Cỡ và góc nghiêng'], ['?view=bench', 'Render 40 lá'],
  ['./card-qa.html', 'Đo khung'], ['./text-audit.html', 'Kiểm chữ toàn kho'],
];
for (const [query, label] of links) {
  const link = h<HTMLAnchorElement>('<a></a>');
  link.href = query.startsWith('./') ? query : './frames.html' + query;
  link.textContent = label;
  if (query === (view ? '?view=' + view : '')) link.setAttribute('aria-current', 'page');
  document.getElementById('views')!.append(link);
}

function galleryCard(test: FrameCase, sheet: boolean): HTMLElement {
  const item = h('<figure class="frame-case"><figcaption><small></small></figcaption><div class="sample-demo"></div></figure>');
  item.dataset.frame = test.key;
  item.querySelector('figcaption')!.prepend(test.label);
  item.querySelector('small')!.textContent = test.options?.faceDown ? 'Mặt sau' : test.card.name + (test.sample ? ' · Lá mẫu' : '');
  const demo = item.querySelector('.sample-demo')!;
  const modes: [CardMode, string][] = sheet && test.group !== 'state' ? [['detail', 'Chi tiết']]
    : sheet ? [['field', 'Sân'], ['hand', 'Tay bài']]
    : [['field', 'Sân'], ['hand', 'Tay bài'], ['detail', 'Chi tiết']];
  for (const [mode, label] of modes) {
    const slot = h('<div><span class="caption"></span></div>');
    slot.className = mode;
    slot.querySelector('.caption')!.textContent = label;
    const card = renderCard(test.card, { mode, ...test.options });
    if (sheet) {
      const img = card.querySelector('img');
      if (img) img.loading = 'eager';
    }
    slot.prepend(card);
    demo.append(slot);
  }
  return item;
}

function gallery(sheet: boolean): void {
  const group = params.get('group');
  if (sheet) root.id = 'sheet';
  for (const [key, label] of Object.entries(GROUPS)) {
    if (sheet && key !== (group ?? 'monster')) continue;
    const section = h('<section class="frame-group"><h2></h2><div class="samples"></div></section>');
    section.querySelector('h2')!.textContent = label;
    section.querySelector('.samples')!.append(...cases.filter((test) => test.group === key).map((test) => galleryCard(test, sheet)));
    root.append(section);
  }
}

async function variantsFor(card: CardView): Promise<CardView> {
  if (!card.image) return card;
  const source = new Image();
  source.src = card.image;
  await source.decode();
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return card;
  const imageSources = [];
  for (const width of [96, 192, 384, 576].filter((w) => w < source.naturalWidth)) {
    const height = Math.round(width * source.naturalHeight / source.naturalWidth);
    canvas.width = width;
    canvas.height = height;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(source, 0, 0, width, height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', 0.88));
    if (blob) imageSources.push({ src: URL.createObjectURL(blob) + '#' + width + 'w', width, height });
  }
  const original = await fetch(card.image).then((r) => r.blob());
  imageSources.push({
    src: URL.createObjectURL(original) + '#' + source.naturalWidth + 'w',
    width: source.naturalWidth, height: source.naturalHeight,
  });
  return { ...card, imageSources };
}

async function scales(): Promise<void> {
  const test = cases.find((c) => c.key === 'link')!;
  const responsive = params.get('variants') === '1';
  const cardView = responsive ? await variantsFor(test.card) : test.card;
  const stages: [CardMode, string, string][] = [
    ['field', 'field', 'Sân · 64 px'], ['hand', 'hand', 'Tay bài · 120 px'],
    ['detail', 'tilt', 'Nghiêng 3D · 300 px'], ['detail', 'full', 'Toàn màn hình · tối đa 360 px'],
  ];
  root.id = 'scales';
  for (const [mode, id, label] of stages) {
    const el = h('<figure><figcaption></figcaption></figure>');
    el.className = id;
    el.querySelector('figcaption')!.textContent = label;
    const card = renderCard(cardView, { mode });
    const img = card.querySelector('img');
    if (img && !responsive) img.loading = 'eager';
    el.prepend(card);
    root.append(el);
  }
}

function benchmark(): void {
  const button = h<HTMLButtonElement>('<button type="button" class="btn" id="bench-run">Đo 40 lá</button>');
  const out = h<HTMLOutputElement>('<output id="bench-result" aria-live="polite">20 lá trên tay và 20 lá trên sân.</output>');
  root.id = 'bench';
  root.before(button, out);
  button.onclick = async () => {
    button.disabled = true;
    out.textContent = 'Đang đo…';
    await document.fonts.ready;
    const startFrame = await frame();
    const start = performance.now();
    const cards = Array.from({ length: 40 }, (_, i) => renderCard(cases[i % 23]!.card, { mode: i < 20 ? 'hand' : 'field' }));
    root.replaceChildren(...cards);
    const dom = performance.now() - start;
    const elapsed: number[] = [];
    let last = startFrame;
    for (let i = 0; i < 30; i++) {
      const now = await frame();
      elapsed.push(now - last);
      last = now;
    }
    const ordered = [...elapsed].sort((a, b) => a - b);
    const result = { dom, first: elapsed[0]!, p95: ordered[28]!, max: ordered[29]!, longFrames: elapsed.filter((ms) => ms >= 50).length };
    Object.assign(window, { __cardBench: result });
    out.textContent = 'DOM ' + dom.toFixed(1) + ' ms · khung đầu ' + result.first.toFixed(1)
      + ' ms · P95 ' + result.p95.toFixed(1) + ' ms · chậm nhất ' + result.max.toFixed(1) + ' ms';
    button.disabled = false;
  };
}

if (view === 'scale') await scales();
else if (view === 'bench') benchmark();
else gallery(view === 'sheet');

await whenCardsFit(root);
if (view === 'sheet' || view === 'scale') {
  await Promise.all([...root.querySelectorAll('img')].map((img) => img.decode().catch(() => {})));
}
await frame();
await frame();
Object.assign(window, { __framesReady: true });
