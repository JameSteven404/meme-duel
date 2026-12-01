import { mountNav, h } from './shared';
import { renderCard, kindLabel } from '../src/ui/card';
import { CARDS, byId } from './data/sample-cards';
import { attachImages } from './data/card-images';

mountNav();

const sheet = document.getElementById('sheet')!;
const sheetMd = document.getElementById('sheet-md')!;
const states = document.getElementById('states')!;

function draw(): void {
  sheet.replaceChildren();
  sheetMd.replaceChildren();
  states.replaceChildren();
  for (const c of CARDS) {
    const cell = h(`<div class="cell"><span>${kindLabel(c)}</span></div>`);
    cell.prepend(renderCard(c, { size: 'lg' }));
    sheet.append(cell);
    sheetMd.append(renderCard(c, { size: 'md' }));
  }

  const demo: [string, HTMLElement][] = [
    ['sm · thế công', renderCard(byId('thi'), { size: 'sm', atk: 3000 })],
    ['sm · thế thủ', renderCard(byId('toang-roi'), { size: 'sm', position: 'def' })],
    ['sm · úp thế thủ', renderCard(byId('cheems'), { size: 'sm', faceDown: true, position: 'def' })],
    ['sm · phép úp', renderCard(byId('block'), { size: 'sm', faceDown: true })],
    ['sm · Xyz 2 nguyên liệu', renderCard(byId('dong-nhu-kien'), { size: 'sm', materials: 2, atk: 2800 })],
    ['sm · Link', renderCard(byId('khong-ai-hoi'), { size: 'sm' })],
    ['sm · Pendulum ở ô Scale', renderCard(byId('quay-xe'), { size: 'sm' })],
    ['sm · đang chọn', renderCard(byId('gigachad'), { size: 'sm', selected: true })],
    ['sm · mục tiêu hợp lệ', renderCard(byId('chan-luon'), { size: 'sm', targetable: true })],
    ['sm · bị vô hiệu, -ATK', renderCard(byId('ai-hoi-q'), { size: 'sm', negated: true, atk: 1200 })],
    ['sm · counter', renderCard(byId('cuoi-trong-dau-kho'), { size: 'sm', counters: 3 })],
  ];
  for (const [label, el] of demo) {
    const cell = h(`<div class="cell"><div class="slot"></div><span>${label}</span></div>`);
    cell.querySelector('.slot')!.append(el);
    states.append(cell);
  }
  const sizes = h(`<div class="sizes"></div>`);
  sizes.append(
    renderCard(byId('thi-cuoi'), { size: 'sm' }),
    renderCard(byId('thi-cuoi'), { size: 'md' }),
    renderCard(byId('thi-cuoi'), { size: 'lg', atk: 3500 }),
    renderCard(byId('thi-cuoi'), { size: 'md', faceDown: true }),
  );
  states.append(sizes);
}

draw();
attachImages(CARDS, draw);
