import './card.css';
import type { CardView, RenderOpts } from './types';
import { ATTRIBUTES, MONSTER_TYPES, SPELL_SUB, TRAP_SUB, TAGS, frameOf } from './labels';

const esc = (s: string) =>
  s.replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]!);

/** Màu ô ảnh tạm, cố định theo id để lá không đổi màu mỗi lần vẽ. */
function hue(id: string): number {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) % 360;
  return h;
}

/** Bậc độ dài chữ → class co chữ. Lá thật cũng ép chữ khi tên/hiệu ứng dài. */
const lenClass = (s: string, long: number, xlong: number, xxlong = Infinity) =>
  s.length > xxlong ? ' is-xxlong' : s.length > xlong ? ' is-xlong' : s.length > long ? ' is-long' : '';

function head(c: CardView): string {
  let badge: string;
  if (c.kind === 'monster') {
    const a = ATTRIBUTES[c.attribute ?? ''] ?? { label: '?', color: '#666' };
    badge = `<span class="mc-attr" style="--attr:${a.color}" title="Thuộc tính ${a.label}">${a.label}</span>`;
  } else {
    badge = `<span class="mc-attr mc-attr--${c.kind}">${c.kind === 'spell' ? 'Phép' : 'Bẫy'}</span>`;
  }
  return `<div class="mc-head"><span class="mc-name${lenClass(c.name, 14, 20, 26)}" title="${esc(c.name)}">${esc(c.name)}</span>${badge}</div>`;
}

const stars = (n: number) => '<i class="mc-star"></i>'.repeat(n);

function line(c: CardView): string {
  if (c.kind !== 'monster') {
    const sub = (c.kind === 'spell' ? SPELL_SUB : TRAP_SUB)[c.subtype ?? 'normal'] ?? '';
    // "Nhanh ⚡" → chữ + biểu tượng tách riêng để vẽ biểu tượng trong đĩa tròn
    const m = /^(.*?)\s*([^\p{L}\s]*)$/u.exec(sub)!;
    const ico = m[2] ? `<b class="mc-st-ico">${m[2]}</b>` : '';
    return `<div class="mc-line mc-line--st"><span>[${c.kind === 'spell' ? 'Phép' : 'Bẫy'} ${m[1]}${ico}]</span></div>`;
  }
  if (c.monsterType === 'link') return `<div class="mc-line"></div>`;
  if (c.monsterType === 'xyz') {
    const r = c.rank ?? c.level ?? 0;
    return `<div class="mc-line mc-line--rank" style="--n:${r}" title="Hạng ${r}">${stars(r)}</div>`;
  }
  const l = c.level ?? 0;
  return `<div class="mc-line" style="--n:${l}" title="${l} sao">${stars(l)}</div>`;
}

const ARROWS = ['tl', 't', 'tr', 'l', 'r', 'bl', 'b', 'br'] as const;

function art(c: CardView): string {
  const img = c.image
    ? `<img src="${esc(c.image)}" alt="${esc(c.name)}" loading="lazy" draggable="false">`
    : `<div class="mc-ph" style="--hue:${hue(c.id)}"><b>${esc(c.name)}</b><small>ảnh meme</small></div>`;
  const lit = new Set<string>(c.linkArrows ?? []);
  const arrows =
    c.monsterType === 'link'
      ? ARROWS.map((p) => `<i class="mc-arr${lit.has(p) ? ' is-on' : ''}" data-pos="${p}"></i>`).join('')
      : '';
  const tags = c.tags
    .filter((t) => TAGS[t])
    .map((t) => `<span class="mc-tag" style="--tag:${TAGS[t]!.color}">${TAGS[t]!.label}</span>`)
    .join('');
  return `<div class="mc-art">${img}${tags ? `<div class="mc-tags">${tags}</div>` : ''}${arrows}</div>`;
}

function pend(c: CardView): string {
  const s = c.pendulumScale ?? 0;
  const t = c.pendulumText ?? '';
  return `<div class="mc-pend"><b class="mc-scale mc-scale--l" title="Scale trái"><i>◀</i>${s}</b><p class="${lenClass(t, 90, 130).trim()}">${esc(t)}</p><b class="mc-scale mc-scale--r" title="Scale phải"><i>▶</i>${s}</b></div>`;
}

function stat(base: number | undefined, cur: number | undefined): string {
  const b = base ?? 0;
  if (cur === undefined || cur === b) return String(base ?? '?');
  return `<span class="${cur > b ? 'is-up' : 'is-down'}">${cur}</span>`;
}

function typeLine(c: CardView): string {
  const mt = c.monsterType ?? 'effect';
  const parts = [c.race ?? '?'];
  if (mt !== 'normal' && mt !== 'effect') parts.push(MONSTER_TYPES[mt]);
  if (c.pendulum) parts.push('Pendulum');
  if (c.tuner) parts.push('Tuner');
  parts.push(mt === 'normal' ? 'Thường' : 'Hiệu ứng');
  return parts.join(' / ');
}

function textBox(c: CardView, o: RenderOpts): string {
  const body = c.text
    ? `<p class="mc-eff${lenClass(c.text, 150, 210)}">${esc(c.text)}</p>`
    : `<p class="mc-eff is-flavor">${esc(c.flavor ?? '')}</p>`;
  if (c.kind !== 'monster') return `<div class="mc-text">${body}</div>`;
  const stats =
    c.monsterType === 'link'
      ? `<span><small>ATK/</small>${stat(c.atk, o.atk)}</span><span><small>LINK–</small>${c.linkRating ?? 0}</span>`
      : `<span><small>ATK/</small>${stat(c.atk, o.atk)}</span><span><small>DEF/</small>${stat(c.def, o.def)}</span>`;
  return `<div class="mc-text"><div class="mc-type">[${esc(typeLine(c))}]</div>${body}<div class="mc-stats">${stats}</div></div>`;
}

function mini(c: CardView, o: RenderOpts): string {
  if (c.kind !== 'monster') return '';
  const right = c.monsterType === 'link' ? `L${c.linkRating ?? 0}` : stat(c.def, o.def);
  return `<div class="mc-mini">${stat(c.atk, o.atk)}<i>/</i>${right}</div>`;
}

function badges(o: RenderOpts): string {
  let s = '';
  if (o.materials) s += `<span class="mc-badge" title="${o.materials} nguyên liệu Xyz">◎${o.materials}</span>`;
  if (o.counters) s += `<span class="mc-badge mc-badge--ctr" title="${o.counters} counter">●${o.counters}</span>`;
  return s;
}

/**
 * Vẽ 1 lá thành phần tử DOM. Không giữ state: dữ liệu đổi thì gọi lại.
 * Phần tử có `data-id` = id lá; trang gọi tự gắn sự kiện click/hover.
 */
export function renderCard(c: CardView, o: RenderOpts = {}): HTMLElement {
  const el = document.createElement('div');
  const cls = ['mc', `mc--${o.size ?? 'md'}`];
  if (o.position === 'def') cls.push('mc--def');
  if (o.selected) cls.push('is-selected');
  if (o.targetable) cls.push('is-targetable');
  if (o.negated) cls.push('is-negated');
  el.dataset.id = c.id;

  if (o.faceDown) {
    cls.push('mc--back');
    el.className = cls.join(' ');
    el.innerHTML = `<div class="mc-back"><span>MEME<br>DUEL</span></div>${badges(o)}`;
    el.title = 'Lá úp';
    return el;
  }

  cls.push(`mc--${frameOf(c)}`);
  if (c.pendulum) cls.push('mc--pend');
  el.className = cls.join(' ');
  el.innerHTML =
    `<div class="mc-body">${head(c)}${line(c)}${art(c)}${c.pendulum ? pend(c) : ''}${textBox(c, o)}${mini(c, o)}` +
    `<span class="mc-foot"><span>${esc(c.id.toUpperCase())}</span><span>Meme Duel</span></span></div>` +
    badges(o);
  return el;
}
