/// <reference types="vite/client" />
// Bảng khung lá: mỗi loại khung chọn một lá thật (ưu tiên lá có ảnh), vẽ ở 3 cỡ. Thêm vài lá "khó" (tên/chữ dài).
import { mountNav, h } from './shared';
import { renderCard, type CardView } from '../src/ui/card';
import { parseCatalog, type CatCard } from './data/catalog-md';
import { loadCardImages, withImage } from './data/card-images';

mountNav();

const mdFiles = import.meta.glob<string>(['../docs/card-list-v1.md', '../docs/cards/expansion-*.md'], { query: '?raw', import: 'default', eager: true });
const { cards } = parseCatalog(Object.entries(mdFiles).map(([p, md]) => ({ file: p.replace('../', ''), md })).sort((a, b) => a.file.localeCompare(b.file, 'en', { numeric: true })));
const images = await loadCardImages();
const all = cards.map((c) => withImage(c, images));

type Pick = [label: string, test: (c: CatCard) => boolean, note?: string];
const PICKS: Pick[] = [
  ['Quái thường', (c) => c.monsterType === 'normal'],
  ['Quái hiệu ứng', (c) => c.monsterType === 'effect' && !c.pendulum && !c.tuner],
  ['Tuner', (c) => !!c.tuner && !c.pendulum],
  ['Fusion', (c) => c.monsterType === 'fusion'],
  ['Ritual', (c) => c.monsterType === 'ritual'],
  ['Synchro', (c) => c.monsterType === 'synchro'],
  ['Xyz', (c) => c.monsterType === 'xyz'],
  ['Link', (c) => c.monsterType === 'link' && (c.linkRating ?? 0) >= 3],
  ['Pendulum', (c) => !!c.pendulum && !!c.pendulumText],
  ['Phép', (c) => c.kind === 'spell' && c.subtype === 'quickplay'],
  ['Phép Sân', (c) => c.kind === 'spell' && c.subtype === 'field'],
  ['Bẫy', (c) => c.kind === 'trap' && c.subtype === 'counter'],
  ['Tên dài nhất', () => true, 'kiểm tra co tên'],
  ['Chữ dài nhất', () => true, 'kiểm tra co chữ hiệu ứng'],
  ['Chưa có ảnh', (c) => !c.image, 'ô ảnh tạm'],
];

const textLen = (c: CardView) => (c.text?.length ?? 0) + (c.pendulumText?.length ?? 0);
const rows = document.getElementById('rows')!;
for (const [label, test, note] of PICKS) {
  let pool = all.filter(test);
  if (label === 'Tên dài nhất') pool = [...all].sort((a, b) => b.name.length - a.name.length);
  else if (label === 'Chữ dài nhất') pool = [...all].sort((a, b) => textLen(b) - textLen(a));
  else pool = [...pool.filter((c) => c.image), ...pool.filter((c) => !c.image)]; // ưu tiên lá có ảnh
  const c = pool[0];
  if (!c) continue;
  const row = h(`<section class="frame-row"><h3></h3><div class="sm"></div><div class="md"></div><div class="lg"></div></section>`);
  row.querySelector('h3')!.innerHTML = `${label}<small></small>`;
  row.querySelector('h3 small')!.textContent = `${c.name}${note ? ` · ${note}` : ''}`;
  row.querySelector('.sm')!.append(renderCard(c, { size: 'sm' }));
  row.querySelector('.md')!.append(renderCard(c, { size: 'md' }));
  row.querySelector('.lg')!.append(renderCard(c, { size: 'lg' }));
  rows.append(row);
}
const back = h(`<section class="frame-row"><h3>Mặt sau / úp<small>úp thế thủ, xoay ngang</small></h3><div class="sm"></div><div class="md"></div><div class="lg"></div></section>`);
back.querySelector('.sm')!.append(renderCard(all[0]!, { size: 'sm', faceDown: true, position: 'def' }));
back.querySelector('.md')!.append(renderCard(all[0]!, { size: 'md', faceDown: true }));
back.querySelector('.lg')!.append(renderCard(all[0]!, { size: 'lg', faceDown: true }));
rows.append(back);
