// Hoạt ảnh trận đấu Meme Duel. Lấy cảm hứng nhịp từ Master Duel (xem design/fx/RESEARCH.md), tự vẽ hết.
// Mọi hàm play*Fx trả Promise xong khi phần chính diễn xong, để UI `await` rồi mới vẽ state kế tiếp.
import './fx.css';
import { burst, type BurstOpts } from './particles';
import { renderCard } from '../card';
import type { CardView, LinkArrow } from '../card';

// ---------------------------------------------------------------- cấu hình

export interface FxConfig {
  /** false = bỏ hết hoạt ảnh, Promise trả ngay */
  enabled: boolean;
  /** hệ số tốc độ: 2 = nhanh gấp đôi */
  speed: number;
  /** bản "meme hoá": rung mạnh, chữ to bay ra, deep-fry, kính râm */
  meme: boolean;
  /** 'auto' theo prefers-reduced-motion của máy */
  reducedMotion: 'auto' | 'always' | 'never';
  /** phần tử bị rung khi va chạm; mặc định <body> */
  shakeTarget: HTMLElement | null;
  /** tâm sân khấu mặc định cho Fusion/Synchro/Xyz/Link/Ritual/Pendulum (thường là khung sân); mặc định giữa màn */
  stage: HTMLElement | null;
}

const cfg: FxConfig = { enabled: true, speed: 1, meme: false, reducedMotion: 'auto', shakeTarget: null, stage: null };

export function setFxConfig(p: Partial<FxConfig>): void { Object.assign(cfg, p); }
export function getFxConfig(): Readonly<FxConfig> { return { ...cfg }; }

const reduced = () => cfg.reducedMotion === 'always' || (cfg.reducedMotion === 'auto' && matchMedia('(prefers-reduced-motion: reduce)').matches);
const T = (ms: number) => ms / Math.max(0.1, cfg.speed);
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, T(ms)));
const rnd = <X>(a: readonly X[]) => a[Math.floor(Math.random() * a.length)]!;

// ---------------------------------------------------------------- lớp phủ + tiện ích

let layerEl: HTMLElement | null = null;
/** Lớp phủ gắn vào <html> (không phải <body>) để rung <body> không kéo theo lớp hiệu ứng. */
function layer(): HTMLElement {
  if (!layerEl?.isConnected) {
    layerEl = document.createElement('div');
    layerEl.className = 'fx-layer';
    layerEl.setAttribute('aria-hidden', 'true');
    document.documentElement.append(layerEl);
  }
  return layerEl;
}

type Pt = { x: number; y: number };
const center = (el: Element): Pt => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
const unit = (el: Element) => { const r = el.getBoundingClientRect(); return Math.max(40, Math.min(r.width, r.height)); };
const stagePt = (stage?: HTMLElement): Pt => { const s = stage ?? cfg.stage; return s ? center(s) : { x: innerWidth / 2, y: innerHeight * 0.45 }; };

/** Anchor 0×0 tại điểm p; con đầu tiên căn giữa. Luôn animate anchor (translate/scale/rotate/opacity). */
function put(p: Pt, html: string, vars = ''): HTMLElement {
  const a = document.createElement('div');
  a.className = 'fx-a';
  a.style.cssText = `left:${p.x}px;top:${p.y}px;${vars}`;
  a.innerHTML = html;
  layer().append(a);
  return a;
}

function play(el: Element, kf: Keyframe[], ms: number, o: { delay?: number; easing?: string; fill?: FillMode; iterations?: number; whole?: boolean } = {}): Promise<void> {
  // whole: easing cho cả dòng thời gian (quỹ đạo nhiều điểm cần tăng tốc liền mạch)
  // easing áp cho TỪNG đoạn giữa hai keyframe (không phải cả dòng thời gian), để các nhịp "giữ" đứng yên đúng offset
  const ez = o.easing ?? 'cubic-bezier(.2,.8,.2,1)';
  const per = kf.length > 2 && !o.whole;
  const frames = per ? kf.map((k) => (k.easing ? k : { ...k, easing: ez })) : kf;
  const a = el.animate(frames, { duration: T(ms), delay: T(o.delay ?? 0), easing: per ? 'linear' : ez, fill: o.fill ?? 'both', iterations: o.iterations ?? 1 });
  return a.finished.then(() => undefined, () => undefined);
}
/** Diễn rồi xoá phần tử. */
const fling = (el: Element, kf: Keyframe[], ms: number, o?: Parameters<typeof play>[3]) => play(el, kf, ms, o).then(() => el.remove());

function particles(p: Pt, o: BurstOpts): void {
  if (!reduced()) burst(layer(), p.x, p.y, { timeScale: cfg.speed, ...o });
}

/** Bản sao tạm của một lá (để tan / vỡ / bay) mà không đụng DOM của trang. */
function ghost(el: HTMLElement): HTMLElement {
  const tf = getComputedStyle(el).transform;
  const a = put(center(el), '');
  const c = el.cloneNode(true) as HTMLElement;
  c.style.setProperty('--w', `${el.offsetWidth}px`);
  c.style.transform = `translate(-50%,-50%) ${tf === 'none' ? '' : tf}`;
  c.style.transition = 'none';
  a.append(c);
  return a;
}

function ring(p: Pt, s: number, c: string, ms = 520, delay = 0): void {
  void fling(put(p, '<div class="fx-ring"></div>', `--s:${s}px;--c:${c}`), [{ scale: 0.15, opacity: 1 }, { scale: 1, opacity: 0 }], ms, { delay, easing: 'cubic-bezier(.1,.7,.3,1)' });
}
function flash(p: Pt, s: number, c = '#fff', ms = 380, delay = 0): Promise<void> {
  return fling(put(p, '<div class="fx-flash"></div>', `--s:${s}px;--c:${c}`), [{ scale: 0.2, opacity: 0 }, { scale: 1, opacity: 1, offset: 0.3 }, { scale: 1.3, opacity: 0 }], ms, { delay });
}
function pillar(p: Pt, w: number, h: number, c: string, ms = 600): Promise<void> {
  return fling(put(p, '<div class="fx-pillar"></div>', `--w:${w}px;--h:${h}px;--c:${c}`),
    [{ scale: '0.2 0', opacity: 0, transformOrigin: '0 0' }, { scale: '1 1', opacity: 1, offset: 0.35 }, { scale: '0.1 1', opacity: 0 }], ms);
}
function whiteout(ms = 260): void {
  if (reduced()) return;
  const el = document.createElement('div');
  el.className = 'fx-whiteout';
  layer().append(el);
  void fling(el, [{ opacity: 0 }, { opacity: 0.6, offset: 0.25 }, { opacity: 0 }], ms);
}

export function shake(power = 1): void {
  if (reduced() || !cfg.enabled) return;
  const amp = power * (cfg.meme ? 9 : 4);
  const kf: Keyframe[] = [];
  for (let i = 0; i < 8; i++) { const k = 1 - i / 8; kf.push({ translate: `${(Math.random() - 0.5) * 2 * amp * k}px ${(Math.random() - 0.5) * 2 * amp * k}px` }); }
  kf.push({ translate: '0 0' });
  void play(cfg.shakeTarget ?? document.body, kf, 320 + power * 60, { easing: 'linear', fill: 'none' });
}

// ---------------------------------------------------------------- meme

const MEME = {
  summon: ['GÉT GÔ!', 'XUẤT HIỆN!', '+9999 AURA', 'ĐỈNH NÓC KỊCH TRẦN', 'BÙM!'],
  attack: ['ĂN NÀY!', 'BONK!', 'ỐI DỒI ÔI', 'CHỊU CHƯA?'],
  damage: ['EMOTIONAL DAMAGE', 'TOANG!', 'ĐAU QUÁ ĐI'],
  destroy: ['TOANG!', 'RIP', 'BAY MÀU', 'ĐÃ XEM'],
  activate: ['ỦA ALO?', 'BẤT NGỜ CHƯA', 'KÍCH HOẠT!'],
  chain: ['KHOAN ĐÃ!', 'QUAY XE!', 'ANH EM ƠI'],
  draw: ['CẦU TRỜI…', 'RÚT!'],
} as const;

function memeText(p: Pt, words: readonly string[], size = 44): void {
  if (!cfg.meme || reduced()) return;
  const r = (Math.random() - 0.5) * 24;
  const a = put({ x: p.x + (Math.random() - 0.5) * 80, y: p.y - 30 }, `<div class="fx-text">${rnd(words)}</div>`, `--fs:${size}px;--c:#000;rotate:${r}deg`);
  void fling(a, [
    { scale: 0, opacity: 0 }, { scale: 1.35, opacity: 1, offset: 0.15 }, { scale: 1, offset: 0.3 },
    { translate: '0 -30px', scale: 1, opacity: 1, offset: 0.8 }, { translate: '0 -50px', scale: 1.1, opacity: 0 },
  ], 1100);
}
function deepFry(): void {
  if (!cfg.meme || reduced()) return;
  void play(document.documentElement, [{ filter: 'none' }, { filter: 'saturate(3.2) contrast(1.7) hue-rotate(-12deg)', offset: 0.2 }, { filter: 'none' }], 380, { fill: 'none', easing: 'linear' });
}
function shades(p: Pt, s: number): void {
  if (!cfg.meme || reduced()) return;
  void fling(put(p, '<div class="fx-shades">😎</div>', `--s:${s}px`), [
    { translate: `0 ${-innerHeight * 0.4}px`, opacity: 1 }, { translate: '0 0', offset: 0.35, easing: 'cubic-bezier(.5,0,.8,1.4)' },
    { translate: '0 0', opacity: 1, offset: 0.85 }, { translate: '0 0', opacity: 0 },
  ], 1400);
}

// ---------------------------------------------------------------- triệu hồi

export type SummonKind = 'normal' | 'tribute' | 'special' | 'fusion' | 'ritual' | 'synchro' | 'xyz' | 'pendulum' | 'link';

export interface SummonFxOpts {
  /** Lá nguyên liệu / hiến tế còn trên sân (sẽ bị làm mờ; UI vẽ lại sau). Synchro: phần tử đầu là Tuner. */
  materials?: HTMLElement[];
  /** Dữ liệu lá để vẽ lá lớn / splash cho nét và đọc cấp, ATK/DEF, mũi tên Link. */
  card?: CardView;
  name?: string;
  level?: number;
  extraDeck?: boolean;
  /** Ép bật/tắt splash quái ace. Mặc định: cấp ≥ 7 hoặc quái Extra Deck. */
  cutIn?: boolean;
  /** Synchro: số vòng = cấp Tuner (mặc định 3) */
  tunerLevel?: number;
  /** Pendulum: hai lá ở ô Scale */
  scales?: [HTMLElement, HTMLElement];
  /** Pendulum: các lá khác được triệu hồi cùng lúc */
  targets?: HTMLElement[];
  linkArrows?: LinkArrow[];
  /** Phần tử lấy tâm làm sân khấu (thường là khung sân); mặc định giữa màn */
  stage?: HTMLElement;
}

const EXTRA_KINDS = new Set<SummonKind>(['fusion', 'synchro', 'xyz', 'link']);
const isExtraEl = (el: Element) => /\bmc--(fusion|synchro|xyz|link)\b/.test(el.className);
const levelOf = (el: Element) => el.querySelectorAll('.mc-line:not(.mc-line--rank) .mc-star').length;

function wantsCutIn(kind: SummonKind, el: HTMLElement, o: SummonFxOpts): boolean {
  if (o.cutIn != null) return o.cutIn;
  const lv = o.level ?? o.card?.level ?? levelOf(el);
  const extra = o.extraDeck ?? (o.card ? ['fusion', 'synchro', 'xyz', 'link'].includes(o.card.monsterType ?? '') : isExtraEl(el) || EXTRA_KINDS.has(kind));
  return lv >= 7 || extra;
}

const KIND_COLOR: Record<SummonKind, [string, string]> = {
  normal: ['#e8b84a', '#3a2206'], tribute: ['#ff8a3d', '#3d1406'], special: ['#9fd8ff', '#0e2a44'],
  fusion: ['#b06cff', '#1e0a3c'], ritual: ['#5fb4ff', '#0a1f44'], synchro: ['#c8f4ff', '#14364a'],
  xyz: ['#ffd24a', '#160b26'], pendulum: ['#4ff0d0', '#0b2f33'], link: ['#3d9bff', '#061a3a'],
};
const KIND_LABEL: Record<SummonKind, string> = {
  normal: 'THƯỜNG', tribute: 'HIẾN TẾ', special: 'ĐẶC BIỆT', fusion: 'FUSION', ritual: 'RITUAL',
  synchro: 'SYNCHRO', xyz: 'XYZ', pendulum: 'PENDULUM', link: 'LINK',
};
/** Cạnh ngắn màn hình: hiệu ứng lớn tính theo số này, không theo cỡ lá trên sân. */
const BIG = () => Math.min(innerWidth, innerHeight);

/** Sân tối lại + vạch tốc độ toả từ S (như camera Master Duel đẩy vào). Trả hàm tắt. */
function cinema(S: Pt): () => Promise<void> {
  const el = document.createElement('div');
  el.className = 'fx-cinema';
  el.style.cssText = `--cx:${S.x}px;--cy:${S.y}px`;
  el.innerHTML = '<div class="fx-dim"></div><div class="fx-speed"></div>';
  layer().prepend(el); // dưới canvas hạt và mọi hiệu ứng khác
  void play(el, [{ opacity: 0 }, { opacity: 1 }], 280, { fill: 'forwards' });
  const sp = el.lastElementChild!.animate([{ rotate: '0deg', opacity: 0.6 }, { rotate: '5deg', opacity: 1 }, { rotate: '10deg', opacity: 0.6 }], { duration: T(600), iterations: Infinity });
  let done: Promise<void> | null = null;
  return () => (done ??= fling(el, [{ opacity: 1 }, { opacity: 0 }], 340).then(() => sp.cancel()));
}

/** Camera "đẩy" nhẹ vào điểm p (phóng to phần tử sân). */
function bump(p: Pt, k = 0.035): void {
  if (reduced() || !cfg.enabled) return;
  const t = cfg.shakeTarget ?? document.body;
  const r = t.getBoundingClientRect();
  const o = `${p.x - r.left}px ${p.y - r.top}px`;
  void play(t, [{ scale: 1, transformOrigin: o }, { scale: 1 + k, transformOrigin: o, offset: 0.25 }, { scale: 1, transformOrigin: o }], 460, { fill: 'none', easing: 'ease-out' });
}

function bigCard(cardEl: HTMLElement, card?: CardView): HTMLElement {
  const el = card ? renderCard(card, { size: 'lg' }) : (cardEl.cloneNode(true) as HTMLElement);
  el.classList.remove('mc--def', 'mc--sm', 'mc--md', 'is-selected', 'is-new');
  el.classList.add('mc--lg');
  el.style.opacity = '';
  el.style.transition = 'none';
  return el;
}
const nameOf = (cardEl: HTMLElement, o: Pick<SummonFxOpts, 'card' | 'name'>) => o.name ?? o.card?.name ?? cardEl.querySelector('.mc-name')?.textContent ?? '';

/** Lá đáp xuống ô. power ~ độ mạnh sóng / rung. 'arrive' = lá lớn vừa bay về tới ô. */
async function land(card: HTMLElement, power = 1, from: 'drop' | 'white' | 'rise' | 'arrive' = 'drop'): Promise<void> {
  const p = center(card), u = unit(card);
  card.style.opacity = '';
  const kf: Keyframe[] =
    from === 'drop' ? [
      { translate: `0 ${-u * 1.2}px`, scale: 2, opacity: 0, filter: 'brightness(2)' },
      { translate: '0 0', scale: 0.9, opacity: 1, filter: 'brightness(1.6)', offset: 0.7 },
      { translate: '0 0', scale: 1, filter: 'brightness(1)' }]
    : from === 'rise' ? [
      { translate: `0 ${u * 0.5}px`, scale: 0.7, opacity: 0, filter: 'brightness(3) saturate(0)' },
      { translate: `0 ${-u * 0.12}px`, scale: 1.12, opacity: 1, filter: 'brightness(2)', offset: 0.7 },
      { translate: '0 0', scale: 1, filter: 'brightness(1)' }]
    : from === 'arrive' ? [
      { scale: 1.25, opacity: 1, filter: 'brightness(3)' },
      { scale: 0.94, filter: 'brightness(1.6)', offset: 0.4 },
      { scale: 1, filter: 'brightness(1)' }]
    : [
      { opacity: 0, scale: 1.35, filter: 'brightness(6) saturate(0)' },
      { opacity: 1, scale: 0.95, filter: 'brightness(3) saturate(0)', offset: 0.45 },
      { opacity: 1, scale: 1, filter: 'brightness(1) saturate(1)' }];
  const ms = from === 'arrive' ? 300 : 440;
  const done = play(card, kf, ms, { fill: 'backwards', easing: from === 'drop' ? 'cubic-bezier(.55,0,.75,1)' : 'ease-out' });
  await wait(from === 'arrive' ? 0 : ms * 0.7);
  ring(p, u * 3.2 * power, '#ffe9a8', 620);
  ring(p, u * 2 * power, '#fff', 460, 70);
  void flash(p, u * 2.6 * power, '#fff3c4', 320);
  particles(p, { n: Math.round(26 * power), colors: ['#ffe9a8', '#d9b25f', '#fff'], speed: 320 * power, life: 0.7, size: 3.5, gravity: 420 });
  particles(p, { n: 14, colors: ['#fff'], speed: 520 * power, life: 0.35, shape: 'spark', size: 2.5 });
  bump(p, 0.02 * power);
  if (power >= 1.2) shake(power - 0.5);
  await done;
}

/** Nguyên liệu sáng lên rồi tan; trả về tâm của chúng. */
function dissolve(mats: HTMLElement[], how: 'rise' | 'fade' = 'rise', ms = 480): Pt[] {
  return mats.map((m) => {
    const p = center(m);
    const g = ghost(m);
    m.style.opacity = '0';
    void fling(g, [{ filter: 'brightness(1)', opacity: 1 }, { filter: 'brightness(3)', opacity: 1, offset: 0.4 },
      { filter: 'brightness(4) blur(2px)', opacity: 0, translate: how === 'rise' ? `0 ${-unit(m) * 0.8}px` : '0 0', scale: 0.85 }], ms);
    return p;
  });
}

/** Quỹ đạo xoắn ốc từ a vào tâm c. */
function spiral(a: Pt, c: Pt, turns: number, steps = 16): Keyframe[] {
  const r0 = Math.hypot(a.x - c.x, a.y - c.y), a0 = Math.atan2(a.y - c.y, a.x - c.x);
  const kf: Keyframe[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, rr = r0 * (1 - t), ang = a0 + t * turns * Math.PI * 2;
    kf.push({ translate: `${c.x + Math.cos(ang) * rr - a.x}px ${c.y + Math.sin(ang) * rr * 0.75 - a.y}px` });
  }
  return kf;
}

/** Quả cầu sáng bay từ a tới b. */
function orbTo(a: Pt, b: Pt, c: string, s: number, ms = 280, delay = 0): Promise<void> {
  return fling(put(a, '<div class="fx-orb"></div>', `--s:${s}px;--c:${c}`), [{ translate: '0 0', scale: 1.4 }, { translate: `${b.x - a.x}px ${b.y - a.y}px`, scale: 0.6 }], ms, { delay, easing: 'cubic-bezier(.6,0,.9,.5)' });
}

/** Bùng nổ ở tâm: flash lớn + hạt + loé trắng + rung. */
function climax(S: Pt, colors: string[], power = 1): void {
  const B = BIG();
  void flash(S, B * 0.95 * power, colors[0], 520);
  particles(S, { n: 90, colors: [...colors, '#fff'], speed: B * 1.3, shape: 'spark', life: 0.7, size: 4 });
  particles(S, { n: 40, colors, speed: B * 0.5, life: 1, size: 5, gravity: 200 });
  whiteout(340); shake(1.1 * power); deepFry();
}

/**
 * Lá hiện to giữa màn (tia sáng xoay sau lưng, tên ở dưới), giữ một nhịp rồi bay về ô và đáp.
 * Đây là khoảnh khắc "lộ diện" của mọi kiểu triệu hồi Extra trong Master Duel.
 */
async function heroReveal(cardEl: HTMLElement, S: Pt, kind: SummonKind, o: SummonFxOpts, onLeave?: () => void): Promise<void> {
  const [c] = KIND_COLOR[kind];
  const B = BIG(), hw = Math.round(Math.min(300, Math.max(120, B * 0.28))), hh = (hw * 86) / 59;
  const rays = put(S, '<div class="fx-rays-s"></div>', `--s:${B * 1.3}px;--c:${c}`);
  const halo = put(S, '<div class="fx-halo"></div>', `--s:${hw * 2.6}px;--c:${c}`);
  const spin = rays.animate([{ rotate: '0deg' }, { rotate: '90deg' }], { duration: T(3200), iterations: Infinity });
  const a = put(S, '', `--hw:${hw}px;--hh:${hh}px`);
  const big = bigCard(cardEl, o.card);
  big.classList.add('fx-hero-card');
  const cap = document.createElement('div');
  cap.className = 'fx-text fx-hero-cap';
  cap.style.cssText = `--fs:${Math.round(Math.max(20, hw * 0.15))}px;--c:#000`;
  cap.textContent = nameOf(cardEl, o);
  a.append(big, cap);
  void play(rays, [{ scale: 0, opacity: 0 }, { scale: 1, opacity: 1 }], 420, { fill: 'forwards' });
  void play(halo, [{ scale: 0, opacity: 0 }, { scale: 1.25, opacity: 1, offset: 0.4 }, { scale: 1, opacity: 0.85 }], 520, { fill: 'forwards' });
  void play(cap, [{ opacity: 0, translate: '0 20px' }, { opacity: 1, translate: '0 0' }], 300, { delay: 200 });
  await play(a, [{ scale: 0.15, opacity: 0, filter: 'brightness(6)' }, { scale: 1.12, opacity: 1, filter: 'brightness(1.8)', offset: 0.6 }, { scale: 1, opacity: 1, filter: 'brightness(1)' }], 380, { fill: 'forwards', easing: 'cubic-bezier(.2,.9,.3,1.2)' });
  particles(S, { n: 40, colors: [c, '#fff'], speed: B * 0.8, shape: 'star', life: 0.8, size: 4 });
  await play(a, [{ scale: 1, translate: '0 0' }, { scale: 1.05, translate: '0 -6px' }], 700, { fill: 'forwards', easing: 'ease-in-out' });
  // bay về ô
  onLeave?.();
  const p = center(cardEl), k = (cardEl.offsetWidth || unit(cardEl)) / hw;
  const rot = cardEl.classList.contains('mc--def') ? -90 : 0;
  void fling(rays, [{ opacity: 1 }, { opacity: 0, scale: 0.5 }], 280).then(() => spin.cancel());
  void fling(halo, [{ opacity: 0.85 }, { opacity: 0 }], 220);
  void fling(cap, [{ opacity: 1 }, { opacity: 0 }], 140);
  await fling(a, [{ translate: '0 -6px', scale: 1.05, rotate: '0deg' }, { translate: `${p.x - S.x}px ${p.y - S.y}px`, scale: k, rotate: `${rot}deg` }], 340, { easing: 'cubic-bezier(.6,0,.85,.6)' });
  await land(cardEl, 1.5, 'arrive');
}

/** Xoáy Fusion: các cánh xoắn ốc SVG (conic-gradient chỉ ra nan quạt, không ra xoắn). */
function swirlSvg(colors: string[], arms = 6): string {
  const paths: string[] = [];
  for (let k = 0; k < arms; k++) {
    const pts: string[] = [];
    for (let i = 0; i <= 40; i++) {
      const t = i / 40, r = 6 + t * 44, ang = (k / arms) * Math.PI * 2 + t * Math.PI * 1.6;
      pts.push(`${(50 + Math.cos(ang) * r).toFixed(1)},${(50 + Math.sin(ang) * r).toFixed(1)}`);
    }
    const c = colors[k % colors.length];
    paths.push(`<polyline points="${pts.join(' ')}" fill="none" stroke="${c}" stroke-width="${k % 2 ? 5 : 2.6}" stroke-linecap="round" opacity="${k % 2 ? 0.55 : 0.9}"/>`,
      `<polyline points="${pts.join(' ')}" fill="none" stroke="#fff" stroke-width="1.2" stroke-linecap="round" opacity="0.8"/>`);
  }
  return `<svg class="fx-swirl" viewBox="0 0 100 100"><defs><radialGradient id="fxsw"><stop offset="0" stop-color="#000"/><stop offset=".18" stop-color="#05010c"/><stop offset=".5" stop-color="${colors[0]}" stop-opacity=".25"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs><circle cx="50" cy="50" r="50" fill="url(#fxsw)"/>${paths.join('')}</svg>`;
}

/**
 * Hoạt ảnh triệu hồi. `cardEl` là lá đã nằm ở ô đích (UI vẽ state mới trước rồi gọi hàm này);
 * lá bị ẩn trong pha dồn rồi đáp xuống ở cuối.
 */
export async function playSummonFx(kind: SummonKind, cardEl: HTMLElement, opts: SummonFxOpts = {}): Promise<void> {
  const mats = opts.materials ?? [];
  const targets = [cardEl, ...(opts.targets ?? [])];
  if (!cfg.enabled) { for (const m of mats) m.style.opacity = '0'; return; }
  if (reduced()) {
    for (const m of mats) m.style.opacity = '0';
    await Promise.all(targets.map((t) => play(t, [{ opacity: 0 }, { opacity: 1 }], 220, { fill: 'backwards', easing: 'linear' })));
    return;
  }
  for (const t of targets) t.style.opacity = '0';
  const p = center(cardEl), u = unit(cardEl);
  const cut = wantsCutIn(kind, cardEl, opts);
  const S = stagePt(opts.stage);
  const B = BIG();

  switch (kind) {
    case 'normal':
      if (cut) await playCutIn(cardEl, opts, kind);
      await land(cardEl, cut ? 1.6 : 1.1, 'drop');
      break;

    case 'tribute': {
      const from = dissolve(mats, 'rise');
      from.forEach((f) => particles(f, { n: 26, colors: ['#fff', '#ffe9a8', '#ff8a3d'], to: p, life: 0.55, size: 3 }));
      await wait(560);
      if (cut) await playCutIn(cardEl, opts, kind);
      await land(cardEl, 1.7, 'drop');
      break;
    }

    case 'special':
      if (mats.length) { dissolve(mats); await wait(300); }
      if (cut) await playCutIn(cardEl, opts, kind);
      void pillar(p, u * 1.3, Math.max(u * 6, B * 0.6), '#bfe6ff', 700);
      particles(p, { n: 24, colors: ['#bfe6ff', '#fff'], speed: 200, angle: -Math.PI / 2, spread: 0.7, life: 0.7 });
      await wait(200);
      await land(cardEl, 1.3, 'white');
      break;

    case 'fusion': {
      const end = cinema(S);
      const vortex = put(S, swirlSvg(['#ff8a3d', '#4f7dff', '#b06cff', '#ffd0a0']), `--s:${B * 1.25}px`);
      const spin = vortex.animate([{ rotate: '0deg' }, { rotate: '-360deg' }], { duration: T(1100), iterations: Infinity });
      void play(vortex, [{ scale: 0, opacity: 0 }, { scale: 1, opacity: 1 }], 420, { fill: 'forwards' });
      await Promise.all(mats.map((m, i) => {
        const a = center(m), g = ghost(m);
        m.style.opacity = '0';
        return fling(g, [...spiral(a, S, 1.2 + i * 0.2).map((k, j, arr) => ({ ...k, scale: 2.2 - (j / arr.length) * 2, rotate: `${j * 35}deg`, filter: `brightness(${1 + j / 5})` })), { translate: `${S.x - a.x}px ${S.y - a.y}px`, scale: 0, opacity: 0 }], 1100, { delay: 200 + i * 110, easing: 'cubic-bezier(.4,0,.8,.6)', whole: true });
      }));
      if (!mats.length) await wait(900);
      await play(vortex, [{ scale: 1 }, { scale: 0.3 }], 300, { fill: 'forwards', easing: 'ease-in' });
      climax(S, ['#ffb36b', '#b06cff', '#4f7dff']);
      await fling(vortex, [{ scale: 0.3, opacity: 1 }, { scale: 2.2, opacity: 0 }], 280);
      spin.cancel();
      if (cut) await playCutIn(cardEl, opts, kind);
      await heroReveal(cardEl, S, kind, opts, end);
      await end();
      break;
    }

    case 'ritual': {
      const end = cinema(S);
      const R = B * 0.66;
      const circle = put(S, `<div class="fx-circle"></div>`, `--s:${R}px`);
      const runes = put(S, `<div class="fx-runes">${'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛃᛇ'.split('').map((r, i) => `<span style="--r:${i * 30}deg">${r}</span>`).join('')}</div>`, `--s:${R}px`);
      circle.style.transform = runes.style.transform = 'scale(1, 0.82)'; // hơi nghiêng như nhìn xuống sân
      const spinKf = (deg: number) => [{ transform: 'translate(-50%,-50%) rotate(0deg)' }, { transform: `translate(-50%,-50%) rotate(${deg}deg)` }];
      const spinA = circle.firstElementChild!.animate(spinKf(360), { duration: T(3000), iterations: Infinity });
      const spinB = runes.firstElementChild!.animate(spinKf(-360), { duration: T(4200), iterations: Infinity });
      void play(circle, [{ opacity: 0, scale: 0.2 }, { opacity: 1, scale: 1 }], 480, { fill: 'forwards', easing: 'cubic-bezier(.2,.9,.3,1.1)' });
      void play(runes, [{ opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1 }], 560, { fill: 'forwards', delay: 140 });
      await wait(420);
      const flames = Array.from({ length: 8 }, (_, i) => {
        const ang = (i / 8) * Math.PI * 2 - Math.PI / 2;
        const f = put({ x: S.x + Math.cos(ang) * R * 0.5, y: S.y + Math.sin(ang) * R * 0.41 }, '<div class="fx-flame"></div>', `--s:${R * 0.075}px`);
        void play(f, [{ scale: 0, opacity: 0 }, { scale: 1.3, opacity: 1, offset: 0.6 }, { scale: 1, opacity: 1 }], 260, { delay: i * 70, fill: 'forwards' });
        f.firstElementChild!.animate([{ transform: 'translate(-50%,-50%) scale(1,1)' }, { transform: 'translate(-50%,-55%) scale(0.9,1.2)' }], { duration: T(180), iterations: Infinity, direction: 'alternate' });
        return f;
      });
      for (const m of mats) {
        const a = center(m), g = ghost(m);
        m.style.opacity = '0';
        void fling(g, [{ translate: '0 0' }, { translate: `${S.x - a.x}px ${S.y - a.y}px`, scale: 1.4, offset: 0.6, filter: 'brightness(2)' }, { translate: `${S.x - a.x}px ${S.y - a.y}px`, scale: 0.2, opacity: 0, filter: 'brightness(4) hue-rotate(180deg)' }], 760);
      }
      await wait(mats.length ? 760 : 560);
      void pillar({ x: S.x, y: S.y + R * 0.35 }, R * 0.4, B * 1.1, '#5fb4ff', 900);
      particles(S, { n: 50, colors: ['#5fb4ff', '#bfe6ff', '#ff6a9a', '#fff'], speed: B * 0.4, angle: -Math.PI / 2, spread: 1.2, life: 1, gravity: -200, size: 4 });
      await wait(280);
      climax(S, ['#5fb4ff', '#ff6a9a']);
      if (cut) await playCutIn(cardEl, opts, kind);
      const out = () => {
        void end();
        for (const el of [circle, runes, ...flames]) void fling(el, [{ opacity: 1 }, { opacity: 0, scale: 1.2 }], 360);
        setTimeout(() => { spinA.cancel(); spinB.cancel(); }, T(380));
      };
      await heroReveal(cardEl, S, kind, opts, out);
      break;
    }

    case 'synchro': {
      const end = cinema(S);
      const n = Math.max(1, Math.min(8, opts.tunerLevel ?? 3));
      const rw = B * 0.46, gap = B * 0.06;
      const ringY = (i: number) => S.y - ((n - 1) * gap) / 2 + i * gap;
      const [tuner, ...rest] = mats;
      if (tuner) {
        const a = center(tuner), g = ghost(tuner);
        tuner.style.opacity = '0';
        void fling(g, [{ translate: '0 0', filter: 'brightness(1)' }, { translate: `${S.x - a.x}px ${ringY(0) - a.y}px`, scale: 1.6, opacity: 0, filter: 'brightness(4) hue-rotate(80deg)' }], 460);
        await wait(300);
      }
      const rings = Array.from({ length: n }, (_, i) => {
        const r = put({ x: S.x, y: ringY(i) }, '<div class="fx-sring"></div>', `--s:${rw}px`);
        void play(r, [{ scale: 0, opacity: 0 }, { scale: 1.15, opacity: 1, offset: 0.7 }, { scale: 1, opacity: 1 }], 300, { delay: i * 80, fill: 'forwards' });
        return r;
      });
      await wait(300 + n * 80);
      const top = ringY(0) - B * 0.22, bottom = ringY(n - 1) + B * 0.06;
      const stars = (rest.length ? rest : [null, null]).map((m, i, arr) => {
        const a = m ? center(m) : { x: S.x + (i - 0.5) * B * 0.3, y: S.y + B * 0.3 };
        if (m) dissolve([m], 'fade', 260);
        const lv = m ? levelOf(m) || 2 : 2;
        const dx = (i - (arr.length - 1) / 2) * B * 0.08;
        const st = put(a, `<div class="fx-star">${'★'.repeat(Math.min(lv, 4))}</div>`, `--s:${B * 0.07}px`);
        const trail = setInterval(() => { const q = center(st); particles(q, { n: 3, colors: ['#fff', '#b8ffd0'], speed: 40, life: 0.4, size: 2.5, shape: 'star' }); }, 40);
        setTimeout(() => clearInterval(trail), T(820 + i * 120));
        return fling(st, [
          { translate: '0 0', opacity: 0, scale: 0.5 },
          { translate: `${S.x + dx - a.x}px ${top - a.y}px`, opacity: 1, scale: 1, offset: 0.45 },
          { translate: `${S.x - a.x}px ${bottom - a.y}px`, opacity: 1, scale: 0.7, offset: 0.9, easing: 'ease-in' },
          { translate: `${S.x - a.x}px ${bottom - a.y}px`, opacity: 0, scale: 0.2 },
        ], 820, { delay: i * 120 });
      });
      await wait(560);
      rings.forEach((r, i) => void play(r, [{ filter: 'brightness(1)' }, { filter: 'brightness(3)' }], 140, { delay: i * 30, fill: 'forwards' }));
      await Promise.all(stars);
      void pillar({ x: S.x, y: bottom + B * 0.1 }, B * 0.14, B * 1.1, '#e8fff2', 800);
      const hud = put(S, '<div class="fx-hud"></div>', `--s:${B * 1.15}px;--c:#3ff0ff`);
      void fling(hud, [{ scale: 0.3, opacity: 0, rotate: '-30deg' }, { scale: 1, opacity: 1, rotate: '0deg', offset: 0.45 }, { scale: 1.15, opacity: 0, rotate: '20deg' }], 700);
      climax(S, ['#3ff0ff', '#6dff9a']);
      rings.forEach((r) => void fling(r, [{ scale: 1, opacity: 1 }, { scale: '2.6 0.2', opacity: 0 }], 320));
      await wait(380);
      if (cut) await playCutIn(cardEl, opts, kind);
      await heroReveal(cardEl, S, kind, opts, end);
      break;
    }

    case 'xyz': {
      const end = cinema(S);
      const gal = put(S, '<div class="fx-galaxy"></div>', `--s:${B * 1.3}px`);
      const spin = gal.animate([{ rotate: '0deg' }, { rotate: '360deg' }], { duration: T(1800), iterations: Infinity });
      void play(gal, [{ scale: 0, opacity: 0 }, { scale: 1, opacity: 1 }], 420, { fill: 'forwards' });
      // cánh tay xoắn bằng hạt vàng hút vào tâm
      const emit = setInterval(() => {
        const ang = (performance.now() / T(500)) % (Math.PI * 2);
        for (const k of [0, Math.PI]) {
          particles({ x: S.x + Math.cos(ang + k) * B * 0.55, y: S.y + Math.sin(ang + k) * B * 0.32 }, { n: 6, colors: ['#ffd24a', '#fff2b0', '#c79bff'], to: S, life: 0.7, size: 2.6, shape: 'star' });
        }
      }, 45);
      const R = B * 0.3;
      const orbs = (mats.length ? mats : [null, null]).map((m, i, arr) => {
        const a = m ? center(m) : { x: S.x + (i ? R * 2 : -R * 2), y: S.y + R };
        if (m) dissolve([m], 'fade', 300);
        const o = put(a, '<div class="fx-orb"></div>', `--s:${B * 0.07}px;--c:${i % 2 ? '#c79bff' : '#ffd24a'}`);
        const phase = (i / arr.length) * Math.PI * 2;
        const kf: Keyframe[] = [{ translate: '0 0' }];
        for (let k = 0; k <= 14; k++) {
          const ang = phase + (k / 14) * Math.PI * 3, rr = R * (1 - (k / 14) * 0.35);
          kf.push({ translate: `${S.x + Math.cos(ang) * rr - a.x}px ${S.y + Math.sin(ang) * rr * 0.5 - a.y}px` });
        }
        kf.push({ translate: `${S.x - a.x}px ${S.y - a.y}px`, scale: 0.3 });
        return fling(o, kf, 1300, { delay: 150 + i * 90, easing: 'cubic-bezier(.3,0,.8,.7)', whole: true });
      });
      await Promise.all(orbs);
      clearInterval(emit);
      await play(gal, [{ scale: 1 }, { scale: 0.25 }], 260, { fill: 'forwards', easing: 'ease-in' });
      void fling(put({ x: S.x, y: S.y + B * 0.08 }, '<div class="fx-erupt"></div>', `--w:${B * 0.4}px;--h:${B * 1}px;--c:#7dffb0`),
        [{ scale: '0.3 0', opacity: 1, transformOrigin: '0 0' }, { scale: '1 1', opacity: 1, offset: 0.4 }, { scale: '0.4 1.1', opacity: 0 }], 700);
      climax(S, ['#ffd24a', '#7dffb0', '#a05aff']);
      await fling(gal, [{ scale: 0.25, opacity: 1 }, { scale: 1.6, opacity: 0 }], 260);
      spin.cancel();
      if (cut) await playCutIn(cardEl, opts, kind);
      await heroReveal(cardEl, S, kind, opts, end);
      // nguyên liệu Xyz quay quanh lá rồi chui vào (trang trí, không chờ)
      const count = Math.max(1, mats.length);
      for (let i = 0; i < count; i++) {
        const o = put(p, '<div class="fx-orb"></div>', `--s:${u * 0.3}px;--c:#ffd24a`);
        const kf: Keyframe[] = [];
        for (let k = 0; k <= 10; k++) { const ang = (i / count) * Math.PI * 2 + (k / 10) * Math.PI * 2; const rr = u * 0.8 * (1 - k / 14); kf.push({ translate: `${Math.cos(ang) * rr}px ${Math.sin(ang) * rr * 0.5}px`, opacity: k === 10 ? 0 : 1 }); }
        void fling(o, kf, 800, { easing: 'linear' });
      }
      break;
    }

    case 'pendulum': {
      const end = cinema(S);
      const sx = [innerWidth * 0.2, innerWidth * 0.8];
      const pcols = ['#4ff0d0', '#ff5c8a'];
      const hw = Math.round(Math.min(170, Math.max(80, B * 0.2)));
      const pils = sx.map((x, i) => {
        const el = put({ x, y: innerHeight }, '<div class="fx-pillar"></div>', `--w:${hw * 1.5}px;--h:${innerHeight * 1.05}px;--c:${pcols[i]}`);
        void play(el, [{ scale: '1 0', opacity: 0 }, { scale: '1 1', opacity: 0.6 }], 380, { delay: i * 120, fill: 'forwards' });
        return el;
      });
      // hai lá Scale đứng to trong cột sáng, số Scale lớn bên dưới
      const bigs = sx.map((x, i) => {
        const src = opts.scales?.[i];
        const val = src?.querySelector('.mc-scale')?.textContent?.replace(/\D/g, '') ?? '';
        const el = put({ x, y: S.y }, `<div class="fx-scale-big"><b>${val}</b></div>`, `--hw:${hw}px;--c:${pcols[i]};--fs:${Math.round(hw * 0.55)}px`);
        if (src) { const c = bigCard(src); el.firstElementChild!.prepend(c); src.style.opacity = '0'; }
        void play(el, [{ translate: `${i ? 40 : -40}vw 0`, opacity: 0 }, { translate: '0 0', opacity: 1 }], 380, { delay: 140 + i * 120, fill: 'forwards', easing: 'cubic-bezier(.2,.9,.3,1)' });
        return el;
      });
      await wait(640);
      // vạch đỏ nối hai Scale + con lắc đung đưa
      const beam = put({ x: S.x, y: S.y }, '<div class="fx-slash"></div>', `--w:${sx[1]! - sx[0]!}px;--c:#ff3b5c`);
      void play(beam, [{ scale: '0 1' }, { scale: '1 1' }], 260, { fill: 'forwards' });
      const pivot = { x: S.x, y: Math.max(20, S.y - B * 0.5) };
      const len = B * 0.34;
      const pend = put(pivot, '<div class="fx-arm"></div><div class="fx-bob"></div>', `--len:${len}px`);
      await play(pend, [{ rotate: '-55deg', opacity: 0 }, { rotate: '45deg', opacity: 1, offset: 0.3 }, { rotate: '-32deg', offset: 0.6 }, { rotate: '18deg', offset: 0.85 }, { rotate: '0deg' }], 1000, { easing: 'ease-in-out' });
      const src = { x: pivot.x, y: pivot.y + len };
      const portal = put(src, '<div class="fx-portal"></div>', `--s:${Math.min(innerWidth * 0.6, B * 0.7)}px`);
      void fling(pend, [{ opacity: 1 }, { opacity: 0 }], 200);
      await play(portal, [{ scale: 0, opacity: 0 }, { scale: 1, opacity: 1 }], 340, { fill: 'forwards', easing: 'cubic-bezier(.3,1.6,.6,1)' });
      particles({ x: S.x, y: innerHeight }, { n: 80, colors: ['#ff5c5c', '#ffd24a', '#6dff9a', '#4fd6ff', '#b06cff', '#fff'], speed: B * 1.1, angle: -Math.PI / 2, spread: 1.1, life: 0.9, shape: 'spark', size: 4 });
      whiteout(260); deepFry();
      if (cut) await playCutIn(cardEl, opts, kind);
      void end();
      for (const el of [...pils, ...bigs, beam]) void fling(el, [{ opacity: 0 }], 300);
      opts.scales?.forEach((s) => (s.style.opacity = ''));
      await Promise.all(targets.map(async (t, i) => {
        await orbTo(src, center(t), i % 2 ? '#ff5c8a' : '#4ff0d0', B * 0.06, 320, i * 100);
        await land(t, 1.3, 'arrive');
      }));
      void fling(portal, [{ opacity: 1 }, { scale: '1.4 0', opacity: 0 }], 300);
      break;
    }

    case 'link': {
      const end = cinema(S);
      const ORDER: LinkArrow[] = ['t', 'tr', 'r', 'br', 'b', 'bl', 'l', 'tl'];
      const ANG: Record<LinkArrow, number> = { t: 0, tr: 45, r: 90, br: 135, b: 180, bl: 225, l: 270, tl: 315 };
      const s = B * 0.55;
      const arrows = opts.linkArrows ?? opts.card?.linkArrows ?? ORDER.filter((_, i) => i % 2 === 0).slice(0, Math.max(1, mats.length));
      const gate = put(S, `<div class="fx-gate"><i></i>${ORDER.map((d) => `<b data-d="${d}" style="--r:${ANG[d]}deg"></b>`).join('')}</div>`, `--s:${s}px`);
      await play(gate, [{ scale: 0, rotate: '-90deg', opacity: 0 }, { scale: 1, rotate: '0deg', opacity: 1 }], 420, { fill: 'forwards', easing: 'cubic-bezier(.3,1.4,.6,1)' });
      const steps = Math.max(arrows.length, mats.length);
      for (let i = 0; i < steps; i++) {
        const d = arrows[i % arrows.length]!;
        const rad = ((ANG[d] - 90) * Math.PI) / 180;
        const tip = { x: S.x + Math.cos(rad) * s * 0.4, y: S.y + Math.sin(rad) * s * 0.4 };
        const m = mats[i];
        if (m) {
          const a = center(m), g = ghost(m);
          m.style.opacity = '0';
          await fling(g, [{ translate: '0 0', filter: 'brightness(1)' }, { translate: `${tip.x - a.x}px ${tip.y - a.y}px`, scale: 0.5, opacity: 0.3, filter: 'brightness(3) hue-rotate(160deg)' }], 320, { easing: 'cubic-bezier(.6,0,.9,.5)' });
        } else await wait(160);
        gate.querySelector(`b[data-d="${d}"]`)?.classList.add('is-on');
        void flash(tip, s * 0.4, '#ff3b3b', 260);
        particles(tip, { n: 18, colors: ['#ff3b3b', '#fff'], speed: 260, shape: 'spark', life: 0.45, size: 3 });
      }
      await wait(200);
      const hud = put(S, '<div class="fx-hud"></div>', `--s:${B * 1.1}px;--c:#3d9bff`);
      void fling(hud, [{ scale: 0.4, opacity: 0, rotate: '45deg' }, { scale: 1, opacity: 1, rotate: '0deg', offset: 0.45 }, { scale: 1.15, opacity: 0 }], 650);
      climax(S, ['#3d9bff', '#bfe6ff']);
      await fling(gate, [{ scale: 1, opacity: 1 }, { scale: 1.6, opacity: 0 }], 260);
      if (cut) await playCutIn(cardEl, opts, kind);
      await heroReveal(cardEl, S, kind, opts, end);
      break;
    }
  }
  memeText(p, MEME.summon, cut ? 60 : 44);
}

// ---------------------------------------------------------------- splash quái ace

/**
 * Splash toàn màn hình cho quái mạnh (cấp ≥ 7 / Extra Deck): nền màu cơ chế, lá lớn giữa màn,
 * thanh tên + sao + ATK/DEF ở dưới. Tự gọi trong playSummonFx; gọi riêng được (ví dụ khi ace tấn công).
 */
export async function playCutIn(cardEl: HTMLElement, opts: Pick<SummonFxOpts, 'card' | 'name'> = {}, kind: SummonKind | string = 'special'): Promise<void> {
  if (!cfg.enabled || reduced()) return;
  const k = (kind in KIND_COLOR ? kind : 'special') as SummonKind;
  const [c, c2] = KIND_COLOR[k];
  const cd = opts.card;
  const lv = cd?.level ?? cd?.rank ?? levelOf(cardEl);
  const stars = cd?.monsterType === 'link' ? `LINK-${cd.linkRating ?? '?'}` : cd?.monsterType === 'xyz' ? `HẠNG ${cd.rank ?? lv}` : lv ? '★'.repeat(Math.min(12, lv)) : '';
  const stats = cd?.atk != null ? `ATK ${cd.atk}${cd.monsterType === 'link' ? '' : ` / DEF ${cd.def ?? '?'}`}` : '';
  const hw = Math.round(Math.min(innerWidth * 0.62, innerHeight * 0.56 * (59 / 86), 360));
  const wrap = document.createElement('div');
  wrap.className = 'fx-splash';
  wrap.style.cssText = `--c:${c};--c2:${c2}`;
  wrap.innerHTML = `<div class="fx-splash-pat"></div><div class="fx-splash-art" style="--hw:${hw}px;width:0;height:0"></div>
    <div class="fx-splash-plate"><span class="k">TRIỆU HỒI ${KIND_LABEL[k]}</span><span class="n"></span><span class="s">${stars}</span><span class="s">${stats}</span></div>`;
  wrap.querySelector('.n')!.textContent = nameOf(cardEl, opts);
  const art = wrap.querySelector<HTMLElement>('.fx-splash-art')!;
  art.append(bigCard(cardEl, cd));
  layer().append(wrap);
  const [pat, , plate] = Array.from(wrap.children) as HTMLElement[];
  const drift = pat!.animate([{ translate: '0 0' }, { translate: '-80px 0' }], { duration: T(1800), iterations: Infinity });
  whiteout(240);
  void play(wrap, [{ opacity: 0 }, { opacity: 1 }], 140);
  void play(art, [{ scale: 1.4, filter: 'brightness(3)' }, { scale: 1, filter: 'brightness(1)', offset: 0.22 }, { scale: 1.07, filter: 'brightness(1)' }], 1600, { easing: 'cubic-bezier(.2,.8,.3,1)' });
  void play(plate!, [{ clipPath: 'inset(0 50%)', opacity: 0 }, { clipPath: 'inset(0 0)', opacity: 1 }], 320, { delay: 260 });
  particles({ x: innerWidth / 2, y: innerHeight * 0.42 }, { n: 60, colors: [c, '#fff'], speed: BIG() * 0.9, shape: 'star', life: 1, size: 4 });
  shake(0.7); deepFry();
  if (cfg.meme) { const r = art.getBoundingClientRect(); shades({ x: r.left, y: r.top - hw * 0.35 }, hw * 0.5); }
  await wait(1450);
  await play(wrap, [{ opacity: 1, filter: 'brightness(1)' }, { opacity: 0, filter: 'brightness(2.5)' }], 260);
  drift.cancel();
  wrap.remove();
}

// ---------------------------------------------------------------- lật, kích hoạt

/**
 * Lật lá. `reveal()` được gọi ở giữa (lá đang nghiêng 90°): UI đổi lá úp sang lá ngửa.
 * Nếu reveal trả phần tử mới (đã thay vào DOM) thì nửa sau diễn trên phần tử đó. Trả về phần tử cuối.
 */
export async function playFlipFx(cardEl: HTMLElement, opts: { reveal?: () => HTMLElement | void } = {}): Promise<HTMLElement> {
  if (!cfg.enabled || reduced()) return opts.reveal?.() || cardEl;
  const a1 = cardEl.animate([{ rotate: 'y 0deg', scale: 1 }, { rotate: 'y 90deg', scale: 1.25 }], { duration: T(200), easing: 'ease-in', fill: 'forwards' });
  await a1.finished.catch(() => undefined);
  const next = opts.reveal?.() || cardEl;
  const a2 = play(next, [{ rotate: 'y -90deg', scale: 1.25, filter: 'brightness(2)' }, { rotate: 'y 0deg', scale: 1, filter: 'brightness(1)' }], 260, { easing: 'ease-out', fill: 'backwards' });
  a1.cancel();
  const p = center(next);
  particles(p, { n: 14, colors: ['#fff', '#ffe9a8'], speed: 180, life: 0.45, shape: 'star' });
  await a2;
  void flash(p, unit(next) * 1.6, '#fff', 260);
  return next;
}

export type ActivateType = 'spell' | 'quickplay' | 'trap' | 'counter' | 'monster';
const ACT_COLOR: Record<ActivateType, string> = { spell: '#2fe0c0', quickplay: '#2fe0c0', trap: '#ff5cb8', counter: '#ff4d4d', monster: '#ffb347' };

/** Kích hoạt Phép/Bẫy (hoặc hiệu ứng quái: type 'monster'): lá nhô lên to, tia sáng màu loại sau lưng, sáng quét qua mặt lá. */
export async function playActivateFx(cardEl: HTMLElement, opts: { type?: ActivateType } = {}): Promise<void> {
  if (!cfg.enabled) return;
  const c = ACT_COLOR[opts.type ?? (/mc--trap/.test(cardEl.className) ? 'trap' : /mc--spell/.test(cardEl.className) ? 'spell' : 'monster')];
  const r = cardEl.getBoundingClientRect(), p = center(cardEl), u = unit(cardEl);
  if (reduced()) { await play(cardEl, [{ outline: `3px solid ${c}` }, { outline: `3px solid ${c}` }], 400, { fill: 'none', easing: 'linear' }); return; }
  const K = 1.9, up = -u * 0.45;
  const lp = { x: p.x, y: p.y + up };
  const lift = play(cardEl, [
    { scale: 1, translate: '0 0', zIndex: 5, filter: 'brightness(1)' },
    { scale: K * 1.06, translate: `0 ${up}px`, zIndex: 5, filter: 'brightness(1.5)', offset: 0.2 },
    { scale: K, translate: `0 ${up}px`, zIndex: 5, filter: 'brightness(1)', offset: 0.3 },
    { scale: K, translate: `0 ${up}px`, zIndex: 5, offset: 0.78 },
    { scale: 1, translate: '0 0', zIndex: 5 }], 1000, { fill: 'none', easing: 'cubic-bezier(.3,.8,.3,1)' });
  const rays = put(lp, '<div class="fx-rays-s"></div>', `--s:${u * 6}px;--c:${c}`);
  void fling(rays, [{ scale: 0.2, opacity: 0, rotate: '0deg' }, { scale: 1, opacity: 1, rotate: '30deg', offset: 0.3 }, { scale: 1.1, opacity: 0, rotate: '70deg' }], 950);
  await wait(200);
  const vars = `--w:${r.width * K}px;--h:${r.height * K}px;--c:${c};--t:${T(460)}ms`;
  void fling(put(lp, '<div class="fx-glow"></div>', vars), [{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }], 620);
  void fling(put(lp, '<div class="fx-shine"></div>', vars), [{ opacity: 1 }, { opacity: 1 }], 500);
  ring(lp, u * 4.2, c, 640);
  ring(lp, u * 2.6, '#fff', 480, 120);
  particles(lp, { n: 36, colors: [c, '#fff'], speed: 360, shape: 'spark', life: 0.6, size: 3 });
  memeText(lp, MEME.activate);
  await lift;
}

// ---------------------------------------------------------------- chain

interface Badge { link: number; el: HTMLElement; line?: HTMLElement }
let badges: Badge[] = [];

/**
 * Thêm một link vào chain: badge số link đập vào lá, xích nối từ link trước.
 * `waiting: true` cho badge nhấp nháy (đang chờ đối phương phản hồi).
 */
export async function playChainFx(cardEl: HTMLElement, link: number, opts: { waiting?: boolean } = {}): Promise<void> {
  const p = center(cardEl), u = unit(cardEl);
  const prev = badges[badges.length - 1];
  const el = put(p, `<div class="fx-chain">${link}</div>`, `--s:${Math.max(30, u * 0.62)}px`);
  let line: HTMLElement | undefined;
  if (prev) {
    const q = { x: parseFloat(prev.el.style.left), y: parseFloat(prev.el.style.top) };
    const len = Math.hypot(p.x - q.x, p.y - q.y);
    line = put(q, '<div class="fx-link-line"></div>', `--len:${len}px;rotate:${Math.atan2(p.y - q.y, p.x - q.x)}rad`);
    layer().insertBefore(line, prev.el);
  }
  badges.push({ link, el, line });
  badges.forEach((b) => b.el.firstElementChild!.classList.toggle('is-waiting', !!opts.waiting && b.el === el));
  if (!cfg.enabled || reduced()) return;
  if (line) void play(line, [{ scale: '0 1' }, { scale: '1 1' }], 260);
  memeText(p, MEME.chain, 36);
  await play(el, [{ scale: 3, opacity: 0, rotate: '-40deg' }, { scale: 0.85, opacity: 1, rotate: '0deg', offset: 0.6 }, { scale: 1 }], 380, { easing: 'cubic-bezier(.5,0,.7,1)' });
  ring(p, u * 1.6, '#ffd24a', 380);
  particles(p, { n: 12, colors: ['#ffd24a', '#fff'], speed: 200, shape: 'spark', life: 0.35 });
}

/** Giải một link (gọi từ link cao nhất xuống): badge loé rồi vỡ. */
export async function playChainResolveFx(link: number): Promise<void> {
  const i = badges.findIndex((b) => b.link === link);
  if (i < 0) return;
  const [b] = badges.splice(i, 1);
  if (!b) return;
  // xích của link sau (nối vào badge này) cũng biến mất
  const after = badges.find((x) => x.link === link + 1);
  if (after?.line) { after.line.remove(); after.line = undefined; }
  if (!cfg.enabled || reduced()) { b.el.remove(); b.line?.remove(); return; }
  const p = { x: parseFloat(b.el.style.left), y: parseFloat(b.el.style.top) };
  await play(b.el, [{ scale: 1, filter: 'brightness(1)' }, { scale: 1.45, filter: 'brightness(2.2)' }], 200, { easing: 'ease-out' });
  particles(p, { n: 26, colors: ['#ffd24a', '#fff', '#8a6a2a'], speed: 300, gravity: 500, life: 0.6, size: 3.5 });
  void flash(p, 80, '#ffd24a', 260);
  if (b.line) void fling(b.line, [{ opacity: 1 }, { opacity: 0, scale: '0.3 1' }], 200);
  await fling(b.el, [{ scale: 1.45, opacity: 1 }, { scale: 0.2, opacity: 0, rotate: '50deg' }], 200);
}

export function clearChainFx(): void {
  for (const b of badges) { b.el.remove(); b.line?.remove(); }
  badges = [];
}

// ---------------------------------------------------------------- chiến đấu

/**
 * Tấn công: quái lao tới mục tiêu (lá quái, hoặc phần tử LP / avatar khi tấn công trực tiếp), khựng, chém, quay về.
 * shortcut: vector tính theo toạ độ màn hình còn lá nằm trên sân nghiêng 3D, nên quãng lao hơi lệch; đủ dùng cho prototype.
 */
export async function playAttackFx(attacker: HTMLElement, target: HTMLElement | null, opts: { direct?: boolean } = {}): Promise<void> {
  if (!cfg.enabled) return;
  const a = center(attacker), u = unit(attacker);
  const b = target ? center(target) : { x: innerWidth / 2, y: a.y < innerHeight / 2 ? innerHeight * 0.9 : innerHeight * 0.08 };
  if (reduced()) { if (target) await play(target, [{ outline: '3px solid #ff4d5e' }, { outline: '3px solid #ff4d5e' }], 300, { fill: 'none' }); return; }
  const dx = (b.x - a.x) * 0.78, dy = (b.y - a.y) * 0.78;
  const ms = 900;
  const lift = `0 ${-u * 0.2}px`;
  const anim = play(attacker, [
    { translate: '0 0', scale: 1, zIndex: 20 },
    { translate: lift, scale: 1.25, zIndex: 20, offset: 0.28, easing: 'cubic-bezier(.7,0,1,.6)' },
    { translate: `${dx}px ${dy}px`, scale: 1.2, zIndex: 20, offset: 0.55 },
    { translate: `${dx * 0.97}px ${dy * 0.97}px`, scale: 1.2, zIndex: 20, offset: 0.66, easing: 'cubic-bezier(.3,0,.2,1)' },
    { translate: '0 0', scale: 1, zIndex: 20 },
  ], ms, { fill: 'none' });
  await wait(ms * 0.55);
  const ang = Math.atan2(dy, dx) * (180 / Math.PI) + 60;
  void fling(put(b, '<div class="fx-slash"></div>', `--w:${Math.max(u * 4, BIG() * 0.4)}px;--c:${opts.direct ? '#ff4d5e' : '#ffb347'};rotate:${ang}deg`),
    [{ scale: '0 1', opacity: 1 }, { scale: '1 1', opacity: 1, offset: 0.4 }, { scale: '1.2 0.2', opacity: 0 }], 300);
  void flash(b, Math.max(u * 3, BIG() * 0.35), '#ffb347', 340);
  bump(b, 0.03);
  particles(b, { n: 60, colors: ['#fff', '#ffb347', '#ff4d5e'], speed: 620, shape: 'spark', life: 0.5, angle: Math.atan2(dy, dx), spread: 1.6 });
  if (target) void play(target, [{ translate: '0 0', filter: 'brightness(2.5)' }, { translate: `${Math.sign(dx) * 6}px ${Math.sign(dy) * 6}px`, filter: 'brightness(1)' }, { translate: '0 0' }], 260, { fill: 'none' });
  shake(opts.direct ? 1.6 : 1.1);
  memeText(b, MEME.attack);
  await anim;
}

/**
 * Sát thương / hồi LP. amount < 0 là mất LP. Có `valueEl` + `from` + `to` thì đếm số chạy.
 */
export async function playDamageFx(lpEl: HTMLElement, amount: number, opts: { valueEl?: HTMLElement; from?: number; to?: number } = {}): Promise<void> {
  const setFinal = () => { if (opts.valueEl && opts.to != null) opts.valueEl.textContent = String(opts.to); };
  if (!cfg.enabled) { setFinal(); return; }
  const heal = amount > 0;
  const p = center(lpEl);
  const label = `${heal ? '+' : '−'}${Math.abs(amount)}`;
  const big = !heal && amount <= -2000 && cfg.meme;
  const txt = put({ x: p.x, y: p.y - 30 }, `<div class="fx-text ${heal ? 'fx-heal' : 'fx-dmg'}">${big ? `${label}<br><small style="font-size:.5em">EMOTIONAL DAMAGE</small>` : label}</div>`, `--fs:${big ? 72 : 60}px;text-align:center`);
  if (reduced()) { setFinal(); await fling(txt, [{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }], 900, { easing: 'linear' }); return; }
  void fling(txt, [{ scale: 0.3, opacity: 0, translate: '0 10px' }, { scale: 1.3, opacity: 1, translate: '0 -10px', offset: 0.18 }, { scale: 1, offset: 0.3 }, { opacity: 1, translate: '0 -40px', offset: 0.8 }, { opacity: 0, translate: '0 -60px' }], 1200);
  const col = heal ? '#6dffb0' : '#ff4d5e';
  void play(lpEl, [{ filter: 'none', translate: '0 0' }, { filter: `drop-shadow(0 0 10px ${col}) brightness(1.4)`, translate: '-5px 0', offset: 0.15 }, { translate: '5px 0', offset: 0.3 }, { translate: '-3px 0', offset: 0.45 }, { filter: 'none', translate: '0 0' }], 700, { fill: 'none' });
  if (!heal) { shake(Math.min(2, Math.abs(amount) / 1500)); particles(p, { n: 16, colors: ['#ff4d5e', '#fff'], speed: 200, life: 0.5 }); }
  else particles(p, { n: 16, colors: ['#6dffb0', '#fff'], speed: 120, angle: -Math.PI / 2, spread: 1.2, life: 0.8, shape: 'star' });
  if (cfg.meme && !big && !heal) memeText(p, MEME.damage, 34);
  if (opts.valueEl && opts.from != null && opts.to != null) {
    const { valueEl, from, to } = opts, dur = T(800), t0 = performance.now();
    await new Promise<void>((res) => {
      const step = (now: number) => {
        const k = Math.min(1, (now - t0) / dur);
        valueEl.textContent = String(Math.round(from + (to - from) * (1 - (1 - k) ** 3)));
        if (k < 1) requestAnimationFrame(step); else res();
      };
      requestAnimationFrame(step);
    });
  } else await wait(800);
}

/** Phá huỷ: lá loé rồi vỡ thành mảnh. Lá gốc để opacity 0; UI vẽ lại (chuyển xuống Mộ) sau khi Promise xong. */
export async function playDestroyFx(cardEl: HTMLElement): Promise<void> {
  if (!cfg.enabled) { cardEl.style.opacity = '0'; return; }
  const p = center(cardEl), u = unit(cardEl);
  if (reduced()) { await play(cardEl, [{ opacity: 1 }, { opacity: 0 }], 200, { fill: 'none' }); cardEl.style.opacity = '0'; return; }
  await play(cardEl, [{ filter: 'brightness(1)' }, { filter: 'brightness(3) saturate(0)' }], 150, { fill: 'none' });
  // 12 mảnh tam giác từ lưới 2×3
  const shards: string[] = [];
  for (let gx = 0; gx < 2; gx++) for (let gy = 0; gy < 3; gy++) {
    const x0 = gx * 50, x1 = x0 + 50, y0 = gy * 33.4, y1 = y0 + 33.4;
    shards.push(`${x0}% ${y0}%,${x1}% ${y0}%,${x0}% ${y1}%`, `${x1}% ${y0}%,${x1}% ${y1}%,${x0}% ${y1}%`);
  }
  cardEl.style.opacity = '0';
  const jobs = shards.map((poly, i) => {
    const g = ghost(cardEl);
    (g.firstElementChild as HTMLElement).style.clipPath = `polygon(${poly})`;
    const gx = i % 4 < 2 ? -1 : 1, gy = Math.floor(i / 4) - 1;
    const dx = (gx * 0.7 + (Math.random() - 0.5)) * u, dy = (gy * 0.8 + (Math.random() - 0.5)) * u;
    return fling(g, [
      { translate: '0 0', rotate: '0deg', opacity: 1, filter: 'brightness(2.5)' },
      { translate: `${dx * 0.5}px ${dy * 0.5}px`, rotate: `${(Math.random() - 0.5) * 120}deg`, opacity: 1, filter: 'brightness(1.4)', offset: 0.3 },
      { translate: `${dx}px ${dy + u * 0.8}px`, rotate: `${(Math.random() - 0.5) * 400}deg`, opacity: 0, filter: 'brightness(1)' },
    ], 650, { easing: 'cubic-bezier(.2,.7,.4,1)' });
  });
  void flash(p, u * 2.2, '#fff', 300);
  particles(p, { n: 34, colors: ['#fff', '#ffb347', '#d9b25f'], speed: 320, gravity: 500, life: 0.7 });
  shake(0.7);
  memeText(p, MEME.destroy);
  await Promise.all(jobs);
}

/** Rút bài: lá (đã nằm trên tay) bay từ Deck về chỗ. Nhiều lá thì lệch nhau 120 ms. */
export async function playDrawFx(deckEl: HTMLElement, cards: HTMLElement | HTMLElement[]): Promise<void> {
  if (!cfg.enabled) return;
  const list = Array.isArray(cards) ? cards : [cards];
  const d = center(deckEl);
  if (reduced()) { await Promise.all(list.map((c) => play(c, [{ opacity: 0 }, { opacity: 1 }], 200, { fill: 'backwards' }))); return; }
  await Promise.all(list.map((c, i) => {
    const t = center(c), dx = d.x - t.x, dy = d.y - t.y;
    const mid = `${dx * 0.4}px ${dy * 0.4 - 80}px`;
    setTimeout(() => particles(d, { n: 10, colors: ['#ffe9a8', '#fff'], to: t, life: 0.4, size: 2 }), T(i * 120));
    return play(c, [
      { translate: `${dx}px ${dy}px`, scale: 0.4, rotate: '-25deg', opacity: 0, filter: 'brightness(2)' },
      { translate: mid, scale: 1.15, rotate: '-8deg', opacity: 1, offset: 0.55 },
      { translate: '0 0', scale: 1, rotate: '0deg', opacity: 1, filter: 'brightness(1)' },
    ], 460, { delay: i * 120, fill: 'backwards', easing: 'cubic-bezier(.3,.6,.4,1)' });
  }));
  if (cfg.meme) memeText(center(list[0]!), MEME.draw, 32);
}

// ---------------------------------------------------------------- lượt, pha, mở đầu, kết quả

function band(text: string, sub: string, c: string, c2: string, h: number, fs: number): HTMLElement {
  const el = document.createElement('div');
  el.className = 'fx-band';
  el.style.cssText = `--c:${c};--c2:${c2};--h:${h}px`;
  el.innerHTML = `<i class="fx-band-shine"></i><div class="fx-band-txt">${sub ? `<small>${sub}</small>` : ''}<b class="fx-text" style="--fs:${fs}px;--c:#000">${text}</b></div>`;
  layer().append(el);
  return el;
}

/** Bắt đầu lượt: dải ngang màu phe quét vào từ phía của phe đó, chữ lớn, tia sáng chạy qua. */
export async function playTurnFx(side: 'me' | 'opp', opts: { turn?: number; text?: string } = {}): Promise<void> {
  if (!cfg.enabled) return;
  const [c, c2] = side === 'me' ? ['rgba(14,96,108,.94)', 'rgba(40,190,190,.94)'] : ['rgba(110,22,18,.94)', 'rgba(220,70,46,.94)'];
  const el = band(opts.text ?? (side === 'me' ? 'Lượt của bạn' : 'Lượt đối thủ'), opts.turn ? `LƯỢT ${opts.turn}` : '', c, c2, Math.min(150, innerHeight * 0.19), Math.min(76, innerWidth * 0.1));
  const [shine, txt] = Array.from(el.children) as HTMLElement[];
  if (reduced()) { await fling(el, [{ opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 1, offset: 0.85 }, { opacity: 0 }], 900, { easing: 'linear' }); return; }
  const dir = side === 'me' ? -1 : 1;
  void play(el, [{ clipPath: 'inset(50% 0)', opacity: 1 }, { clipPath: 'inset(0 0)', offset: 0.14 }, { clipPath: 'inset(0 0)', offset: 0.84 }, { clipPath: 'inset(50% 0)', opacity: 0.6 }], 1200, { easing: 'linear' });
  void play(shine!, [{ translate: `${dir * 60}vw 0` }, { translate: `${-dir * 60}vw 0` }], 700, { delay: 180, easing: 'cubic-bezier(.4,0,.2,1)' });
  await play(txt!, [
    { translate: `${dir * 45}vw 0`, opacity: 0, filter: 'blur(6px)' },
    { translate: '0 0', opacity: 1, filter: 'blur(0)', offset: 0.2 },
    { translate: `${-dir * 18}px 0`, opacity: 1, filter: 'blur(0)', offset: 0.8 },
    { translate: `${-dir * 45}vw 0`, opacity: 0, filter: 'blur(6px)' }], 1200, { easing: 'cubic-bezier(.2,.9,.3,1)' });
  el.remove();
}

/** Đổi pha: dải mảnh viền vàng. */
export async function playPhaseFx(label: string): Promise<void> {
  if (!cfg.enabled) return;
  const el = band(label, '', 'rgba(10,28,36,.94)', 'rgba(34,70,84,.96)', 74, Math.min(42, innerWidth * 0.08));
  el.classList.add('is-phase');
  if (!reduced()) void play(el.firstElementChild!, [{ translate: '-60vw 0' }, { translate: '60vw 0' }], 600, { delay: 100 });
  await fling(el, reduced() ? [{ opacity: 0 }, { opacity: 1 }, { opacity: 1 }, { opacity: 0 }] : [{ clipPath: 'inset(0 50%)', opacity: 1 }, { clipPath: 'inset(0 0)', offset: 0.22 }, { clipPath: 'inset(0 0)', offset: 0.8 }, { clipPath: 'inset(0 0)', opacity: 0 }], 800, { easing: 'ease-out' });
}

/** Màn "DUEL!" mở đầu. */
export async function playDuelStartFx(opts: { me?: string; opp?: string } = {}): Promise<void> {
  if (!cfg.enabled) return;
  const wrap = document.createElement('div');
  wrap.className = 'fx-cutin';
  const half = (top: boolean, col: string, name: string) => `<div style="position:absolute;left:0;right:0;${top ? 'top:0' : 'bottom:0'};height:50%;background:linear-gradient(${top ? 180 : 0}deg,${col},transparent);display:grid;place-items:${top ? 'start end' : 'end start'};padding:6vh 6vw"><div class="fx-text" style="--fs:clamp(22px,4vw,44px)">${name}</div></div>`;
  wrap.innerHTML = `<div class="fx-dim"></div>${half(true, 'rgba(255,106,77,.55)', opts.opp ?? 'Đối thủ')}${half(false, 'rgba(79,214,208,.55)', opts.me ?? 'Bạn')}
    <div class="fx-a" style="left:50%;top:50%"><div class="fx-text" style="--fs:clamp(70px,16vw,190px);--c:#8a6a2a">DUEL!</div></div>`;
  layer().append(wrap);
  const [dim, top, bottom, word] = Array.from(wrap.children) as HTMLElement[];
  if (reduced()) { await fling(wrap, [{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }], 1200, { easing: 'linear' }); return; }
  void play(dim!, [{ opacity: 0 }, { opacity: 1 }], 200);
  void play(top!, [{ translate: '60vw 0' }, { translate: '0 0' }], 360, { easing: 'cubic-bezier(.2,.9,.3,1)' });
  void play(bottom!, [{ translate: '-60vw 0' }, { translate: '0 0' }], 360, { easing: 'cubic-bezier(.2,.9,.3,1)' });
  await play(word!, [{ scale: 3.5, opacity: 0, rotate: '-8deg' }, { scale: 0.92, opacity: 1, rotate: '-4deg', offset: 0.75 }, { scale: 1, rotate: '-4deg' }], 380, { delay: 260, easing: 'cubic-bezier(.6,0,.8,1)' });
  whiteout(); shake(1.4); deepFry();
  particles({ x: innerWidth / 2, y: innerHeight / 2 }, { n: 60, colors: ['#ffd24a', '#fff', '#4fd6d0', '#ff6a4d'], speed: 520, shape: 'spark', life: 0.7 });
  await wait(620);
  await fling(wrap, [{ opacity: 1, scale: 1 }, { opacity: 0, scale: 1.08 }], 280);
}

/**
 * Kết quả trận. Promise trả về lớp phủ (đã nhận click) sau khi diễn xong; UI gắn nút vào rồi tự `remove()`.
 */
export async function playResultFx(result: 'win' | 'lose' | 'draw'): Promise<HTMLElement> {
  const word = cfg.meme
    ? { win: 'GÉT GÔ! THẮNG', lose: 'CÒN CÁI NỊT', draw: 'HOÀ… ỦA?' }[result]
    : { win: 'THẮNG!', lose: 'THUA', draw: 'HOÀ' }[result];
  const el = document.createElement('div');
  el.className = `fx-result is-${result}`;
  el.style.pointerEvents = 'auto';
  el.innerHTML = `${result === 'win' ? '<div class="fx-rays"></div>' : ''}<div class="fx-text" style="--fs:clamp(56px,13vw,150px);--c:${result === 'win' ? '#8a6a2a' : '#333'};color:${result === 'win' ? '#ffe08a' : result === 'lose' ? '#c9c9d1' : '#fff'};position:relative;text-align:center;white-space:normal">${word}</div>`;
  layer().append(el);
  if (!cfg.enabled || reduced()) { if (cfg.enabled) await play(el, [{ opacity: 0 }, { opacity: 1 }], 300); return el; }
  const txt = el.lastElementChild as HTMLElement;
  void play(el, [{ opacity: 0 }, { opacity: 1 }], 300);
  if (result === 'win') {
    el.firstElementChild!.animate([{ rotate: '0deg' }, { rotate: '360deg' }], { duration: 14000, iterations: Infinity });
    await play(txt, [{ scale: 0, rotate: '-20deg' }, { scale: 1.2, rotate: '4deg', offset: 0.7 }, { scale: 1, rotate: '0deg' }], 600, { easing: 'cubic-bezier(.3,1.5,.6,1)' });
    for (let i = 0; i < 4; i++) setTimeout(() => particles({ x: innerWidth * (0.2 + Math.random() * 0.6), y: innerHeight * (0.25 + Math.random() * 0.3) }, { n: 40, colors: ['#ffd24a', '#4fd6d0', '#ff6ad5', '#fff'], speed: 380, gravity: 380, life: 1.2, shape: 'star', size: 4 }), T(i * 260));
    shake(1); deepFry();
  } else {
    void play(el, [{ backdropFilter: 'grayscale(0)' }, { backdropFilter: 'grayscale(1) blur(2px)' }], 900);
    await play(txt, [{ translate: `0 ${-innerHeight * 0.6}px`, rotate: '0deg' }, { translate: '0 0', rotate: '0deg', offset: 0.6, easing: 'cubic-bezier(.3,1.6,.6,1)' }, { translate: '0 6px', rotate: result === 'lose' ? '-6deg' : '0deg' }], 900, { easing: 'cubic-bezier(.6,0,.9,.5)' });
    shake(result === 'lose' ? 1.6 : 0.6);
  }
  await wait(600);
  return el;
}
