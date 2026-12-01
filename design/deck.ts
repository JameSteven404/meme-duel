import { mountNav, h } from './shared';
import './screens.css';
import { renderCard, TAGS, isExtraDeck, frameOf, kindLabel, type CardView } from '../src/ui/card';
import { CARDS } from './data/sample-cards';
import { attachImages } from './data/card-images';

mountNav();

const MAX_COPIES = 3;
const MAIN = { min: 40, max: 60 };
const EXTRA_MAX = 15;

// bộ mẫu: mỗi lá Main 2 bản, mỗi lá Extra 1 bản
const deck = new Map<string, number>(CARDS.map((c) => [c.id, isExtraDeck(c) ? 1 : 2]));
const filter = { q: '', tags: new Set<string>(), kind: '', summon: '' };

const KINDS: [string, string][] = [['monster', 'Quái'], ['spell', 'Phép'], ['trap', 'Bẫy'], ['extra', 'Extra Deck']];
const FRAME_COLOR: Record<string, string> = {
  normal: '#d9b65e', effect: '#cf6f2e', fusion: '#9563b4', ritual: '#5d86cc', synchro: '#f1f1f1',
  xyz: '#3a3a40', link: '#2d63ad', spell: '#1f9a86', trap: '#b4508c',
};
const $ = (id: string) => document.getElementById(id)!;

function matches(c: CardView): boolean {
  if (filter.q && !c.name.toLowerCase().includes(filter.q.toLowerCase())) return false;
  if (filter.tags.size && !c.tags.some((t) => filter.tags.has(t))) return false;
  if (filter.kind === 'extra' ? !isExtraDeck(c) : filter.kind && c.kind !== filter.kind) return false;
  if (filter.summon === 'pendulum') return !!c.pendulum;
  if (filter.summon === 'tuner') return !!c.tuner;
  if (filter.summon && c.monsterType !== filter.summon) return false;
  return true;
}

const total = (extra: boolean) => CARDS.filter((c) => isExtraDeck(c) === extra).reduce((n, c) => n + (deck.get(c.id) ?? 0), 0);

function add(c: CardView, d: number): void {
  const cur = deck.get(c.id) ?? 0;
  // nói rõ vì sao không thêm được, thay vì im lặng
  if (d > 0 && cur >= MAX_COPIES) return note(`"${c.name}" đã đủ ${MAX_COPIES} bản.`, true);
  if (d > 0 && isExtraDeck(c) && total(true) >= EXTRA_MAX) return note(`Extra Deck đã đủ ${EXTRA_MAX} lá.`, true);
  if (d > 0 && !isExtraDeck(c) && total(false) >= MAIN.max) return note(`Bộ chính đã đủ ${MAIN.max} lá.`, true);
  if (d < 0 && cur === 0) return;
  deck.set(c.id, cur + d);
  render();
  // giữ focus ở lá vừa bấm sau khi vẽ lại (cho người dùng bàn phím)
  document.querySelector<HTMLElement>(`.lib-item[data-id="${c.id}"]`)?.focus({ preventScroll: true });
}

let noteOverride = false;
function note(msg: string, bad = false): void {
  noteOverride = true;
  const el = $('deck-msg');
  el.textContent = msg;
  el.className = `deck-msg ${bad ? 'is-bad' : 'is-ok'}`;
}

function deckStatus(): void {
  if (noteOverride) return void (noteOverride = false);
  const m = total(false);
  const x = total(true);
  const el = $('deck-msg');
  const [text, bad] =
    m < MAIN.min ? [`Bộ chính còn thiếu ${MAIN.min - m} lá (tối thiểu ${MAIN.min}).`, true]
    : m > MAIN.max || x > EXTRA_MAX ? ['Bộ vượt giới hạn.', true]
    : [`Bộ hợp lệ ✓ ${m} lá chính, ${x} lá Extra.`, false];
  el.textContent = text;
  el.className = `deck-msg ${bad ? 'is-bad' : 'is-ok'}`;
}

function preview(c: CardView): void {
  const box = $('preview');
  if (box.dataset.id === c.id) return;
  box.dataset.id = c.id;
  const info = h(`<div class="preview-info"><b></b><small>${kindLabel(c)}</small><p></p></div>`);
  info.querySelector('b')!.textContent = c.name;
  info.querySelector('p')!.textContent = c.text ?? c.flavor ?? '';
  box.replaceChildren(renderCard(c, { size: 'lg' }), info);
}

function meter(el: HTMLElement, label: string, n: number, min: number, max: number): void {
  const ok = n >= min && n <= max;
  el.innerHTML = `
    <div class="meter-top"><span>${label}</span><b class="${ok ? 'is-ok' : 'is-bad'}">${n} / ${min ? `${min}–` : '0–'}${max}</b></div>
    <div class="meter-bar"><i class="${ok ? '' : 'is-bad'}" style="width:${(n / max) * 100}%"></i>${min ? `<em style="left:${(min / max) * 100}%"></em>` : ''}</div>`;
}

function libItem(c: CardView): HTMLElement {
  const n = deck.get(c.id) ?? 0;
  const item = h(`<div class="lib-item" tabindex="0" role="button" data-id="${c.id}">
      <div class="lib-ctrl">
        <button type="button" class="lib-btn" data-d="-1" aria-label="Bớt 1" ${n === 0 ? 'disabled' : ''}>−</button>
        <span class="lib-count ${n === MAX_COPIES ? 'is-full' : ''}">${n}/${MAX_COPIES}</span>
        <button type="button" class="lib-btn" data-d="1" aria-label="Thêm 1" ${n === MAX_COPIES ? 'disabled' : ''}>+</button>
      </div>
    </div>`);
  item.setAttribute('aria-label', `${c.name}: ${n}/${MAX_COPIES} bản trong bộ. Enter để thêm, Delete để bớt.`);
  item.prepend(renderCard(c, { size: 'md' }));
  item.onclick = (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('.lib-btn');
    add(c, btn ? Number(btn.dataset.d) : 1);
  };
  item.oncontextmenu = (e) => (e.preventDefault(), add(c, -1));
  item.onkeydown = (e) => {
    if (e.target !== item) return;
    if (e.key === 'Enter' || e.key === '+') (e.preventDefault(), add(c, 1));
    if (e.key === 'Delete' || e.key === 'Backspace' || e.key === '-') (e.preventDefault(), add(c, -1));
  };
  item.onmouseenter = item.onfocus = () => preview(c);
  return item;
}

function resetFilters(): void {
  filter.q = '';
  filter.tags.clear();
  filter.kind = '';
  filter.summon = '';
  ($('q') as HTMLInputElement).value = '';
  ($('f-summon') as HTMLSelectElement).value = '';
  document.querySelectorAll('.filters .chip').forEach((x) => x.classList.remove('is-on'));
  render();
}

function render(): void {
  const shown = CARDS.filter(matches);
  const empty = h(`<p class="lib-empty">Không có lá nào khớp bộ lọc. <button type="button" class="btn btn--sm">Bỏ lọc</button></p>`);
  empty.querySelector('button')!.onclick = resetFilters;
  $('lib').replaceChildren(...(shown.length ? shown.map(libItem) : [empty]));

  meter($('m-main'), 'Bộ chính', total(false), MAIN.min, MAIN.max);
  meter($('m-extra'), 'Extra Deck', total(true), 0, EXTRA_MAX);
  deckStatus();

  const list = $('list');
  list.replaceChildren();
  for (const [title, extra] of [['Bộ chính', false], ['Extra Deck', true]] as const) {
    list.append(h(`<h4>${title}</h4>`));
    for (const c of CARDS.filter((x) => isExtraDeck(x) === extra && (deck.get(x.id) ?? 0) > 0)) {
      const li = h(`<li><i style="background:${FRAME_COLOR[frameOf(c)]}"></i><span tabindex="0"></span><b>×${deck.get(c.id)}</b>
        <button type="button" class="row-btn">−</button><button type="button" class="row-btn">+</button></li>`);
      const name = li.querySelector('span')!;
      name.textContent = c.name;
      name.onmouseenter = name.onfocus = () => preview(c);
      const [minus, plus] = li.querySelectorAll('button');
      minus!.setAttribute('aria-label', `Bớt 1 ${c.name}`);
      plus!.setAttribute('aria-label', `Thêm 1 ${c.name}`);
      minus!.onclick = () => add(c, -1);
      plus!.onclick = () => add(c, 1);
      list.append(li);
    }
  }
}

// ---- bộ lọc ----
const fTag = $('f-tag');
for (const [t, { label, color }] of Object.entries(TAGS)) {
  const chip = h<HTMLButtonElement>(`<button class="chip" style="--chip:${color}" aria-pressed="false">${label}</button>`);
  chip.onclick = () => {
    filter.tags.has(t) ? filter.tags.delete(t) : filter.tags.add(t);
    chip.classList.toggle('is-on');
    chip.setAttribute('aria-pressed', String(filter.tags.has(t)));
    render();
  };
  fTag.append(chip);
}
const fKind = $('f-kind');
for (const [k, label] of KINDS) {
  const chip = h<HTMLButtonElement>(`<button class="chip" aria-pressed="false">${label}</button>`);
  chip.onclick = () => {
    filter.kind = filter.kind === k ? '' : k;
    fKind.querySelectorAll('.chip').forEach((x) => {
      const on = x === chip && filter.kind === k;
      x.classList.toggle('is-on', on);
      x.setAttribute('aria-pressed', String(on));
    });
    render();
  };
  fKind.append(chip);
}
($('q') as HTMLInputElement).oninput = (e) => ((filter.q = (e.target as HTMLInputElement).value), render());
($('f-summon') as HTMLSelectElement).onchange = (e) => ((filter.summon = (e.target as HTMLSelectElement).value), render());
$('clear').onclick = () => {
  if (confirm('Xoá hết lá trong bộ này?')) (deck.clear(), render());
};
$('save').onclick = () =>
  total(false) >= MAIN.min ? note('Đã lưu bộ (mockup).') : note(`Chưa lưu được: bộ chính chưa đủ ${MAIN.min} lá.`, true);

render();
attachImages(CARDS, render);
