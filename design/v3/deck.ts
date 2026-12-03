import { isExtraDeck, type CardView } from '../../src/ui/card';
import { readingTile, sample } from './cards';

const pool = [
  'cheems', 'hoi-gi-noi-nay', 'vo-tri', 'thi', 'toang-roi', 'mat-cuoi', 'quay-xe',
  'block', 'phong-chat-khoa', 'tuyet-doi-dien-anh', 'tat-thong-bao', 'ai-hoi-trap',
  'khong-ai-hoi', 'gigachad', 'toang-toan-tap',
].map(sample);
const initial = new Map([
  ['cheems', 2], ['hoi-gi-noi-nay', 3], ['thi', 2], ['mat-cuoi', 1], ['block', 2],
  ['phong-chat-khoa', 1], ['tuyet-doi-dien-anh', 3], ['ai-hoi-trap', 2],
  ['khong-ai-hoi', 2], ['gigachad', 1], ['toang-toan-tap', 1],
]);
const limits = { main: 60, extra: 15 };

const dialog = document.querySelector<HTMLDialogElement>('#card-dialog')!;
const query = document.querySelector<HTMLInputElement>('#deck-query')!;
const filter = document.querySelector<HTMLSelectElement>('#deck-filter')!;
const library = document.querySelector('#library')!;
const mainDeck = document.querySelector('#main-deck')!;
const extraDeck = document.querySelector('#extra-deck')!;
const reset = document.querySelector<HTMLButtonElement>('#reset-deck')!;
const status = document.querySelector('#deck-status')!;
const empty = document.querySelector<HTMLElement>('#deck-empty')!;
const clear = document.querySelector<HTMLButtonElement>('#clear-filters')!;
const libraryCount = document.querySelector('#library-count')!;
const countNodes = {
  main: document.querySelector('#main-count')!,
  extra: document.querySelector('#extra-count')!,
};
const count = new Map(initial);
const counts = { main: 0, extra: 0 };
const labels = { main: 'Main Deck', extra: 'Extra Deck' };
const targetPile = (card: CardView) => isExtraDeck(card) ? 'extra' : 'main';
const fold = (name: string) => name.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd');

function cardTile(card: CardView, amount?: number) {
  const item = document.createElement('li');
  item.className = 'wall-tile';
  const { preview, button } = readingTile(card, dialog);
  const badge = document.createElement('span');
  badge.className = 'wall-quantity number';
  badge.setAttribute('aria-hidden', 'true');
  preview.append(badge);
  item.append(preview);

  const change = document.createElement('button');
  change.type = 'button';
  change.className = 'ritual-button wall-change';
  const adding = amount === undefined;
  change.textContent = adding ? '+ Thêm' : '− Bớt';
  change.setAttribute('aria-label', (adding ? 'Thêm ' : 'Bớt ') + card.name);
  if (!adding) {
    badge.textContent = '×' + amount;
    button.setAttribute('aria-description', amount + ' bản trong bộ');
    change.dataset.remove = card.id;
  }
  change.addEventListener('click', () => modify(card, adding ? 1 : -1));
  item.append(change);
  return { item, change, button, badge };
}

const entries = pool.map(card => ({ card, matchName: fold(card.name), ...cardTile(card) }));
library.append(...entries.map(entry => entry.item));

function canAdd(card: CardView): boolean {
  const pile = targetPile(card);
  return (count.get(card.id) ?? 0) < 3 && counts[pile] < limits[pile];
}

function renderDeck(): void {
  counts.main = counts.extra = 0;
  const main: HTMLElement[] = [];
  const extra: HTMLElement[] = [];
  for (const card of pool) {
    const amount = count.get(card.id);
    if (!amount) continue;
    const pile = targetPile(card);
    counts[pile] += amount;
    (pile === 'main' ? main : extra).push(cardTile(card, amount).item);
  }
  mainDeck.replaceChildren(...main);
  extraDeck.replaceChildren(...extra);
  for (const pile of ['main', 'extra'] as const) {
    countNodes[pile].textContent = counts[pile] + ' / ' + limits[pile];
    const list = pile === 'main' ? mainDeck : extraDeck;
    if (!counts[pile]) {
      const message = document.createElement('li');
      message.className = 'empty-pile';
      message.textContent = labels[pile] + ' đang trống.';
      list.append(message);
    }
  }
  entries.forEach(({ card, change, button, badge }) => {
    const amount = count.get(card.id) ?? 0;
    badge.hidden = amount === 0;
    badge.textContent = '×' + amount;
    button.setAttribute('aria-description', amount + ' bản trong bộ');
    const full = !canAdd(card);
    const label = amount >= 3 ? 'Đủ 3 bản' : full ? 'Bộ đã đầy' : 'Thêm';
    change.setAttribute('aria-disabled', String(full));
    change.setAttribute('aria-label', label + ' · ' + card.name);
    change.textContent = full ? label : '+ Thêm';
  });
  const unchanged = count.size === initial.size && [...initial].every(([id, amount]) => count.get(id) === amount);
  reset.setAttribute('aria-disabled', String(unchanged));
}

function modify(card: CardView, delta: 1 | -1): void {
  if (delta === 1 && !canAdd(card)) return;
  const next = (count.get(card.id) ?? 0) + delta;
  if (next > 0) count.set(card.id, next);
  else count.delete(card.id);
  renderDeck();
  status.textContent = (delta === 1 ? 'Đã thêm ' : 'Đã bớt ') + card.name + ' · ' + labels[targetPile(card)] + '.';
  if (delta === -1) {
    (document.querySelector<HTMLButtonElement>('[data-remove="' + card.id + '"]') ??
      entries.find(entry => entry.card.id === card.id && !entry.item.hidden)?.change ?? reset).focus();
  }
}

function filterLibrary(): void {
  const needle = fold(query.value.trim());
  let shown = 0;
  for (const { card, item, matchName } of entries) {
    const valid = !filter.value || (filter.value === 'extra' ? isExtraDeck(card) : card.kind === filter.value);
    item.hidden = !valid || !matchName.includes(needle);
    if (!item.hidden) shown++;
  }
  empty.hidden = shown > 0;
  libraryCount.textContent = shown + ' lá';
}

query.addEventListener('input', filterLibrary);
filter.addEventListener('change', filterLibrary);
clear.addEventListener('click', () => {
  query.value = '';
  filter.value = '';
  filterLibrary();
  query.focus();
});
reset.addEventListener('click', () => {
  if (reset.getAttribute('aria-disabled') === 'true') return;
  count.clear();
  initial.forEach((amount, id) => count.set(id, amount));
  renderDeck();
  status.textContent = 'Đã đưa bộ về tình huống mẫu.';
});
renderDeck();
filterLibrary();
