import { mountNav, h } from './shared';
import './screens.css';
import { renderCard, TAGS, isExtraDeck, frameOf, type CardView } from '../src/ui/card';
import { CARDS } from './data/sample-cards';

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
  const n = Math.max(0, Math.min(MAX_COPIES, (deck.get(c.id) ?? 0) + d));
  if (d > 0 && isExtraDeck(c) && total(true) >= EXTRA_MAX) return;
  if (d > 0 && !isExtraDeck(c) && total(false) >= MAIN.max) return;
  deck.set(c.id, n);
  render();
}

function meter(el: HTMLElement, label: string, n: number, min: number, max: number): void {
  const ok = n >= min && n <= max;
  el.innerHTML = `
    <div class="meter-top"><span>${label}</span><b class="${ok ? 'is-ok' : 'is-bad'}">${n} / ${min ? `${min}–` : '0–'}${max}</b></div>
    <div class="meter-bar"><i class="${ok ? '' : 'is-bad'}" style="width:${(n / max) * 100}%"></i>${min ? `<em style="left:${(min / max) * 100}%"></em>` : ''}</div>`;
}

function render(): void {
  const lib = document.getElementById('lib')!;
  const shown = CARDS.filter(matches);
  lib.replaceChildren(
    ...(shown.length
      ? shown.map((c) => {
          const n = deck.get(c.id) ?? 0;
          const item = h(`<div class="lib-item"><span class="lib-count ${n === MAX_COPIES ? 'is-full' : ''}">${n}/${MAX_COPIES}</span></div>`);
          item.prepend(renderCard(c, { size: 'md' }));
          item.onclick = () => add(c, 1);
          item.oncontextmenu = (e) => (e.preventDefault(), add(c, -1));
          return item;
        })
      : [h(`<p class="lib-empty">Không có lá nào khớp bộ lọc.</p>`)]),
  );

  meter(document.getElementById('m-main')!, 'Bộ chính', total(false), MAIN.min, MAIN.max);
  meter(document.getElementById('m-extra')!, 'Extra Deck', total(true), 0, EXTRA_MAX);

  const list = document.getElementById('list')!;
  list.replaceChildren();
  for (const [title, extra] of [['Bộ chính', false], ['Extra Deck', true]] as const) {
    list.append(h(`<h4>${title}</h4>`));
    for (const c of CARDS.filter((x) => isExtraDeck(x) === extra && (deck.get(x.id) ?? 0) > 0)) {
      const li = h(`<li title="Bấm để bớt 1"><i style="background:${FRAME_COLOR[frameOf(c)]}"></i><span>${c.name}</span><b>×${deck.get(c.id)}</b></li>`);
      li.onclick = () => add(c, -1);
      list.append(li);
    }
  }
}

// ---- bộ lọc ----
const fTag = document.getElementById('f-tag')!;
for (const [t, { label, color }] of Object.entries(TAGS)) {
  const chip = h<HTMLButtonElement>(`<button class="chip" style="--chip:${color}">${label}</button>`);
  chip.onclick = () => {
    filter.tags.has(t) ? filter.tags.delete(t) : filter.tags.add(t);
    chip.classList.toggle('is-on');
    render();
  };
  fTag.append(chip);
}
const fKind = document.getElementById('f-kind')!;
for (const [k, label] of KINDS) {
  const chip = h<HTMLButtonElement>(`<button class="chip">${label}</button>`);
  chip.onclick = () => {
    filter.kind = filter.kind === k ? '' : k;
    fKind.querySelectorAll('.chip').forEach((x) => x.classList.toggle('is-on', x === chip && filter.kind === k));
    render();
  };
  fKind.append(chip);
}
(document.getElementById('q') as HTMLInputElement).oninput = (e) => ((filter.q = (e.target as HTMLInputElement).value), render());
(document.getElementById('f-summon') as HTMLSelectElement).onchange = (e) => ((filter.summon = (e.target as HTMLSelectElement).value), render());
document.getElementById('clear')!.onclick = () => (deck.clear(), render());

render();
