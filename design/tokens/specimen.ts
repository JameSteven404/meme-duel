/// <reference types="vite/client" />

import tokenSource from './tokens.css?raw';

const root = document.documentElement;
const groups = [
  { label: 'Lưới và khoảng cách', prefixes: ['breakpoint', 'grid', 'space'] },
  { label: 'Thang chữ', prefixes: ['font', 'track'] },
  { label: 'Màu ngữ nghĩa', prefixes: ['color'] },
  { label: 'Bo góc, viền và focus', prefixes: ['radius', 'corner', 'stroke', 'focus'] },
  { label: 'Bóng và thứ tự lớp', prefixes: ['shadow', 'layer'] },
  { label: 'Icon và vùng chạm', prefixes: ['icon', 'hit'] },
  { label: 'Kích thước lá', prefixes: ['card'] },
  { label: 'Chuyển động', prefixes: ['time', 'ease'] },
];

const names = [...new Set(Array.from(tokenSource.matchAll(/^\s*(--md-[\w-]+)\s*:/gm), match => match[1]))];
const values = new Map<string, HTMLElement>();
const inventory = document.querySelector<HTMLDivElement>('#token-groups')!;

for (const group of groups) {
  const section = document.createElement('details');
  section.className = 'token-group';
  section.open = group.prefixes.includes('color');
  const heading = document.createElement('summary');
  heading.textContent = group.label;
  const list = document.createElement('dl');
  for (const name of names.filter(name => group.prefixes.some(prefix => name.startsWith(`--md-${prefix}-`)))) {
    const item = document.createElement('div');
    item.className = 'token-item';
    const term = document.createElement('dt');
    const code = document.createElement('code');
    code.textContent = name;
    term.append(code);
    const value = document.createElement('dd');
    item.append(term, value);
    if (name.startsWith('--md-color-')) {
      const swatch = document.createElement('span');
      swatch.className = 'token-swatch';
      swatch.dataset.token = name;
      swatch.setAttribute('aria-hidden', 'true');
      value.append(swatch);
    }
    const text = document.createElement('span');
    value.append(text);
    values.set(name, text);
    list.append(item);
  }
  section.append(heading, list);
  inventory.append(section);
}

const grid = document.querySelector<HTMLDivElement>('#grid-preview')!;
const columns = document.querySelector<HTMLElement>('#grid-columns')!;
const gap = document.querySelector<HTMLElement>('#grid-gap')!;
const margin = document.querySelector<HTMLElement>('#grid-margin')!;

function refreshTokens() {
  const computed = getComputedStyle(root);
  const read = (name: string) => computed.getPropertyValue(name).trim();
  for (const [name, value] of values) value.textContent = read(name);

  const count = Number(read('--md-grid-columns'));
  if (grid.childElementCount !== count) {
    grid.replaceChildren(...Array.from({ length: count }, () => document.createElement('i')));
  }
  columns.textContent = String(count);
  const rootSize = Number.parseFloat(computed.fontSize);
  const pixels = (name: string) => `${Number.parseFloat(read(name)) * rootSize} px`;
  gap.textContent = pixels('--md-grid-gap');
  margin.textContent = pixels('--md-grid-margin');
}

refreshTokens();
window.addEventListener('resize', refreshTokens);
matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', refreshTokens);

const filter = document.querySelector<HTMLSelectElement>('#review-filter')!;
const search = document.querySelector<HTMLInputElement>('#review-search')!;
const openReview = document.querySelector<HTMLButtonElement>('#review-open')!;
const dialog = document.querySelector<HTMLDialogElement>('#review-dialog')!;
const status = document.querySelector<HTMLElement>('#review-status')!;
let approved = false;

function refreshReview() {
  const query = search.value.trim().toLocaleLowerCase('vi');
  const matches = (filter.value === 'approved') === approved && 'ai hỏi? v1-01'.includes(query);
  openReview.disabled = !matches || approved;
  status.textContent = matches ? (approved ? 'Đã duyệt ảnh cho lá “Ai hỏi?”.' : '1 lá cần duyệt') : 'Không có lá khớp bộ lọc.';
}

filter.addEventListener('change', refreshReview);
search.addEventListener('input', refreshReview);
openReview.addEventListener('click', () => {
  dialog.returnValue = '';
  dialog.showModal();
});
dialog.addEventListener('close', () => {
  if (dialog.returnValue !== 'approve') return;
  approved = true;
  filter.value = 'approved';
  refreshReview();
  filter.focus();
});
