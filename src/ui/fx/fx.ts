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
}

const cfg: FxConfig = { enabled: true, speed: 1, meme: false, reducedMotion: 'auto', shakeTarget: null };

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
const stagePt = (stage?: HTMLElement): Pt => stage ? center(stage) : { x: innerWidth / 2, y: innerHeight * 0.45 };

/** Anchor 0×0 tại điểm p; con đầu tiên căn giữa. Luôn animate anchor (translate/scale/rotate/opacity). */
function put(p: Pt, html: string, vars = ''): HTMLElement {
  const a = document.createElement('div');
  a.className = 'fx-a';
  a.style.cssText = `left:${p.x}px;top:${p.y}px;${vars}`;
  a.innerHTML = html;
  layer().append(a);
  return a;
}

function play(el: Element, kf: Keyframe[], ms: number, o: { delay?: number; easing?: string; fill?: FillMode; iterations?: number } = {}): Promise<void> {
  const a = el.animate(kf, { duration: T(ms), delay: T(o.delay ?? 0), easing: o.easing ?? 'cubic-bezier(.2,.8,.2,1)', fill: o.fill ?? 'both', iterations: o.iterations ?? 1 });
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
  void fling(el, [{ opacity: 0 }, { opacity: 0.85, offset: 0.25 }, { opacity: 0 }], ms);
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
  /** Dữ liệu lá để vẽ cut-in đẹp (cỡ lg) và đọc cấp / mũi tên Link. */
  card?: CardView;
  name?: string;
  level?: number;
  extraDeck?: boolean;
  /** Ép bật/tắt cut-in. Mặc định: cấp ≥ 7 hoặc quái Extra Deck. */
  cutIn?: boolean;
  /** Synchro: số vòng = cấp Tuner (mặc định 3) */
  tunerLevel?: number;
  /** Pendulum: hai ô Scale; thiếu thì dùng hai mép màn hình */
  scales?: [HTMLElement, HTMLElement];
  /** Pendulum: các lá khác được triệu hồi cùng lúc */
  targets?: HTMLElement[];
  linkArrows?: LinkArrow[];
  /** Phần tử lấy tâm làm sân khấu cho Fusion/Xyz/Link; mặc định giữa màn */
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

/** Lá đáp xuống ô. power ~ độ mạnh sóng / rung. */
async function land(card: HTMLElement, power = 1, from: 'drop' | 'white' | 'rise' = 'drop'): Promise<void> {
  const p = center(card), u = unit(card);
  card.style.opacity = '';
  const kf: Keyframe[] =
    from === 'drop' ? [
      { translate: `0 ${-u * 0.9}px`, scale: 1.7, opacity: 0, filter: 'brightness(2)' },
      { translate: '0 0', scale: 0.92, opacity: 1, filter: 'brightness(1.5)', offset: 0.7 },
      { translate: '0 0', scale: 1, filter: 'brightness(1)' }]
    : from === 'rise' ? [
      { translate: `0 ${u * 0.5}px`, scale: 0.7, opacity: 0, filter: 'brightness(3) saturate(0)' },
      { translate: `0 ${-u * 0.12}px`, scale: 1.12, opacity: 1, filter: 'brightness(2)', offset: 0.7 },
      { translate: '0 0', scale: 1, filter: 'brightness(1)' }]
    : [
      { opacity: 0, scale: 1.35, filter: 'brightness(6) saturate(0)' },
      { opacity: 1, scale: 0.95, filter: 'brightness(3) saturate(0)', offset: 0.45 },
      { opacity: 1, scale: 1, filter: 'brightness(1) saturate(1)' }];
  const ms = 440;
  const done = play(card, kf, ms, { fill: 'backwards', easing: from === 'drop' ? 'cubic-bezier(.55,0,.75,1)' : 'ease-out' });
  await wait(ms * 0.7);
  ring(p, u * 2.4 * power, '#ffe9a8', 560);
  ring(p, u * 1.5 * power, '#fff', 420, 60);
  particles(p, { n: Math.round(14 * power), colors: ['#ffe9a8', '#d9b25f', '#fff'], speed: 220 * power, life: 0.6, size: 3, gravity: 300 });
  if (power >= 1.3) shake(power - 0.6);
  await done;
}

/** Nguyên liệu sáng lên rồi tan; trả về tâm của chúng. */
function dissolve(mats: HTMLElement[], how: 'rise' | 'fade' = 'rise', ms = 480): Pt[] {
  return mats.map((m) => {
    const p = center(m);
    const g = ghost(m);
    m.style.opacity = '0';
    void fling(g, [{ filter: 'brightness(1)', opacity: 1 }, { filter: 'brightness(3)', opacity: 1, offset: 0.4 },
      { filter: 'brightness(4) blur(2px)', opacity: 0, translate: how === 'rise' ? `0 ${-unit(m) * 0.6}px` : '0 0', scale: 0.85 }], ms);
    return p;
  });
}

/** Quỹ đạo xoắn ốc từ a vào tâm c (dùng cho Fusion, Xyz). */
function spiral(a: Pt, c: Pt, turns: number, steps = 14, hold = 0): Keyframe[] {
  const r0 = Math.hypot(a.x - c.x, a.y - c.y), a0 = Math.atan2(a.y - c.y, a.x - c.x);
  const kf: Keyframe[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const r = r0 * (t < hold ? 1 - (t / hold) * (1 - 0.35) : 0.35 * (1 - (t - hold) / (1 - hold)));
    const rr = hold ? r : r0 * (1 - t);
    const ang = a0 + t * turns * Math.PI * 2;
    kf.push({ translate: `${c.x + Math.cos(ang) * rr - a.x}px ${c.y + Math.sin(ang) * rr - a.y}px` });
  }
  return kf;
}

/** Quả cầu sáng bay từ a tới b. */
function orbTo(a: Pt, b: Pt, c: string, s: number, ms = 280, delay = 0): Promise<void> {
  return fling(put(a, '<div class="fx-orb"></div>', `--s:${s}px;--c:${c}`), [{ translate: '0 0', scale: 1.4 }, { translate: `${b.x - a.x}px ${b.y - a.y}px`, scale: 0.6 }], ms, { delay, easing: 'cubic-bezier(.6,0,.9,.5)' });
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

  switch (kind) {
    case 'normal':
      if (cut) await playCutIn(cardEl, opts, kind);
      await land(cardEl, cut ? 1.5 : 1, 'drop');
      break;

    case 'tribute': {
      const from = dissolve(mats, 'rise');
      from.forEach((f) => particles(f, { n: 18, colors: ['#fff', '#ffe9a8'], to: p, life: 0.55, size: 2.5 }));
      await wait(560);
      if (cut) await playCutIn(cardEl, opts, kind);
      await land(cardEl, 1.6, 'drop');
      break;
    }

    case 'special':
      if (mats.length) { dissolve(mats); await wait(300); }
      if (cut) await playCutIn(cardEl, opts, kind);
      void pillar(p, u * 0.9, u * 4, '#bfe6ff', 640);
      await wait(180);
      await land(cardEl, 1.2, 'white');
      break;

    case 'fusion': {
      const vortex = put(S, '<div class="fx-vortex"></div>', `--s:${u * 3.6}px`);
      const spin = vortex.animate([{ rotate: '0deg' }, { rotate: '-360deg' }], { duration: T(900), iterations: Infinity });
      void play(vortex, [{ scale: 0, opacity: 0 }, { scale: 1, opacity: 1 }], 320, { fill: 'forwards' });
      await Promise.all(mats.map((m, i) => {
        const a = center(m), g = ghost(m);
        m.style.opacity = '0';
        return fling(g, [...spiral(a, S, 1.25 + i * 0.15).map((k, j, arr) => ({ ...k, scale: 1 - (j / arr.length) * 0.75, rotate: `${j * 40}deg`, filter: `brightness(${1 + j / 6})` })), { translate: `${S.x - a.x}px ${S.y - a.y}px`, scale: 0, opacity: 0 }], 1000, { delay: 120 + i * 90, easing: 'cubic-bezier(.4,0,.8,.6)' });
      }));
      if (!mats.length) await wait(700);
      particles(S, { n: 40, colors: ['#b06cff', '#4f7dff', '#fff'], speed: 380, life: 0.7, shape: 'spark' });
      void flash(S, u * 4, '#c79bff', 420);
      whiteout(); deepFry();
      await play(vortex, [{ scale: 1, opacity: 1 }, { scale: 1.6, opacity: 0 }], 260);
      spin.cancel(); vortex.remove();
      if (cut) await playCutIn(cardEl, opts, kind);
      await orbTo(S, p, '#b06cff', u * 0.7);
      await land(cardEl, 1.4, 'white');
      break;
    }

    case 'ritual': {
      const circle = put(p, `<div class="fx-circle"></div>`, `--s:${u * 3.4}px`);
      const runes = put(p, `<div class="fx-runes">${'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾ'.split('').map((r, i) => `<span style="--r:${i * 36}deg">${r}</span>`).join('')}</div>`, `--s:${u * 3.4}px`);
      // vòng phép nằm trên mặt sân: anchor bị ép dẹt, con xoay trong mặt phẳng của nó
      circle.style.transform = runes.style.transform = 'scale(1, 0.55)';
      const spinKf = (deg: number) => [{ transform: 'translate(-50%,-50%) rotate(0deg)' }, { transform: `translate(-50%,-50%) rotate(${deg}deg)` }];
      const spinA = circle.firstElementChild!.animate(spinKf(360), { duration: T(2400), iterations: Infinity });
      const spinB = runes.firstElementChild!.animate(spinKf(-360), { duration: T(3200), iterations: Infinity });
      void play(circle, [{ opacity: 0, scale: 0.2 }, { opacity: 1, scale: 1 }], 420, { fill: 'forwards' });
      void play(runes, [{ opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1 }], 520, { fill: 'forwards', delay: 120 });
      await wait(380);
      for (const m of mats) {
        const a = center(m), g = ghost(m);
        m.style.opacity = '0';
        void fling(g, [{ translate: '0 0' }, { translate: `${p.x - a.x}px ${p.y - a.y}px`, scale: 0.8, offset: 0.6, filter: 'brightness(2)' }, { translate: `${p.x - a.x}px ${p.y - a.y + u * 0.5}px`, scale: 0.3, opacity: 0, filter: 'brightness(4) hue-rotate(180deg)' }], 640);
      }
      await wait(mats.length ? 560 : 200);
      void pillar(p, u * 1.4, u * 5, '#5fb4ff', 900);
      particles(p, { n: 30, colors: ['#5fb4ff', '#bfe6ff', '#fff'], speed: 160, angle: -Math.PI / 2, spread: 0.9, life: 0.9, gravity: -120 });
      await wait(260);
      if (cut) await playCutIn(cardEl, opts, kind);
      await land(cardEl, 1.4, 'rise');
      void Promise.all([fling(circle, [{ opacity: 1 }, { opacity: 0, scale: 1.3 }], 380), fling(runes, [{ opacity: 1 }, { opacity: 0, scale: 1.3 }], 380)]).then(() => { spinA.cancel(); spinB.cancel(); });
      break;
    }

    case 'synchro': {
      const n = Math.max(1, Math.min(8, opts.tunerLevel ?? 3));
      const top = { x: p.x, y: Math.max(u, p.y - u * 1.4) };
      const gap = u * 0.5;
      const rings: HTMLElement[] = [];
      const [tuner, ...rest] = mats;
      if (tuner) {
        const a = center(tuner), g = ghost(tuner);
        tuner.style.opacity = '0';
        void fling(g, [{ translate: '0 0', filter: 'brightness(1)' }, { translate: `${top.x - a.x}px ${top.y - a.y}px`, scale: 0.4, opacity: 0, filter: 'brightness(4) hue-rotate(80deg)' }], 420);
        await wait(260);
      }
      for (let i = 0; i < n; i++) {
        const r = put({ x: top.x, y: top.y - (n - 1) * gap / 2 + i * gap }, '<div class="fx-sring"></div>', `--s:${u * 2.3}px`);
        rings.push(r);
        void play(r, [{ scale: 0, opacity: 0 }, { scale: 1.15, opacity: 1, offset: 0.7 }, { scale: 1, opacity: 1 }], 260, { delay: i * 70, fill: 'forwards' });
      }
      await wait(260 + n * 70);
      const stars = (rest.length ? rest : [null]).map((m, i) => {
        const a = m ? center(m) : { x: p.x + (i - 0.5) * u, y: p.y };
        if (m) dissolve([m], 'fade', 260);
        const above = { x: top.x, y: top.y - (n * gap) / 2 - u * 0.9 };
        const below = { x: top.x, y: top.y + (n * gap) / 2 + u * 0.3 };
        const lv = m ? levelOf(m) || 2 : 2;
        const st = put(a, `<div class="fx-star">${'★'.repeat(Math.min(lv, 4))}</div>`, `--s:${u * 0.45}px`);
        return fling(st, [
          { translate: '0 0', opacity: 0, scale: 0.5 },
          { translate: `${above.x - a.x + (i - (rest.length - 1) / 2) * u * 0.3}px ${above.y - a.y}px`, opacity: 1, scale: 1, offset: 0.45 },
          { translate: `${below.x - a.x}px ${below.y - a.y}px`, opacity: 1, scale: 0.6, offset: 0.9, easing: 'ease-in' },
          { translate: `${below.x - a.x}px ${below.y - a.y}px`, opacity: 0, scale: 0.2 },
        ], 760, { delay: i * 110 });
      });
      await wait(520);
      rings.forEach((r, i) => void play(r, [{ filter: 'brightness(1)' }, { filter: 'brightness(3)' }], 120, { delay: i * 25, fill: 'forwards' }));
      await Promise.all(stars);
      void pillar({ x: p.x, y: p.y + u * 0.5 }, u * 0.8, u * 4.2, '#d8ffe4', 700);
      particles(top, { n: 36, colors: ['#6dff9a', '#fff'], speed: 320, shape: 'spark', life: 0.6 });
      whiteout(); deepFry();
      rings.forEach((r) => void fling(r, [{ scale: 1, opacity: 1 }, { scale: '2.4 0.2', opacity: 0 }], 300));
      if (cut) await playCutIn(cardEl, opts, kind);
      await land(cardEl, 1.5, 'white');
      break;
    }

    case 'xyz': {
      const gal = put(S, '<div class="fx-galaxy"></div>', `--s:${u * 4.6}px`);
      const spin = gal.animate([{ rotate: '0deg' }, { rotate: '360deg' }], { duration: T(1600), iterations: Infinity });
      void play(gal, [{ scale: 0, opacity: 0 }, { scale: 1, opacity: 1 }], 380, { fill: 'forwards' });
      const R = u * 1.3;
      const orbs = (mats.length ? mats : [null, null]).map((m, i, arr) => {
        const a = m ? center(m) : { x: S.x + (i ? R * 2 : -R * 2), y: S.y + R };
        if (m) dissolve([m], 'fade', 300);
        const o = put(a, '<div class="fx-orb"></div>', `--s:${u * 0.42}px;--c:${i % 2 ? '#c79bff' : '#ffd24a'}`);
        // bay vào quỹ đạo, quay 1 vòng rưỡi, rồi lao vào tâm
        const phase = (i / arr.length) * Math.PI * 2;
        const kf: Keyframe[] = [{ translate: '0 0' }];
        for (let k = 0; k <= 12; k++) {
          const ang = phase + (k / 12) * Math.PI * 3;
          kf.push({ translate: `${S.x + Math.cos(ang) * R - a.x}px ${S.y + Math.sin(ang) * R * 0.55 - a.y}px` });
        }
        kf.push({ translate: `${S.x - a.x}px ${S.y - a.y}px`, scale: 0.3 });
        return fling(o, kf, 1150, { delay: 150 + i * 80, easing: 'cubic-bezier(.3,0,.8,.7)' });
      });
      await Promise.all(orbs);
      void flash(S, u * 5, '#ffd24a', 460);
      particles(S, { n: 50, colors: ['#ffd24a', '#fff', '#a05aff'], speed: 420, life: 0.8, shape: 'star', size: 4 });
      whiteout(); deepFry(); shake(1.2);
      await play(gal, [{ scale: 1, opacity: 1 }, { scale: 0.2, opacity: 0 }], 260);
      spin.cancel(); gal.remove();
      if (cut) await playCutIn(cardEl, opts, kind);
      await orbTo(S, p, '#ffd24a', u * 0.7);
      await land(cardEl, 1.4, 'white');
      // nguyên liệu Xyz quay quanh lá rồi chui vào (trang trí, không chờ)
      const count = Math.max(1, mats.length);
      for (let i = 0; i < count; i++) {
        const o = put(p, '<div class="fx-orb"></div>', `--s:${u * 0.28}px;--c:#ffd24a`);
        const kf: Keyframe[] = [];
        for (let k = 0; k <= 10; k++) { const ang = (i / count) * Math.PI * 2 + (k / 10) * Math.PI * 2; const rr = u * 0.75 * (1 - k / 14); kf.push({ translate: `${Math.cos(ang) * rr}px ${Math.sin(ang) * rr * 0.5}px`, opacity: k === 10 ? 0 : 1 }); }
        void fling(o, kf, 800, { easing: 'linear' });
      }
      break;
    }

    case 'pendulum': {
      const L = opts.scales ? center(opts.scales[0]) : { x: innerWidth * 0.1, y: innerHeight * 0.75 };
      const Rr = opts.scales ? center(opts.scales[1]) : { x: innerWidth * 0.9, y: innerHeight * 0.75 };
      const ph = innerHeight * 0.75;
      const pils = [L, Rr].map((q, i) => {
        const el = put(q, '<div class="fx-pillar"></div>', `--w:${u * 0.9}px;--h:${ph}px;--c:${i ? '#ff6ad5' : '#4ff0d0'}`);
        void play(el, [{ scale: '1 0', opacity: 0 }, { scale: '1 1', opacity: 0.95 }], 360, { delay: i * 120, fill: 'forwards' });
        return el;
      });
      const pivot = { x: (L.x + Rr.x) / 2, y: innerHeight * 0.04 };
      const len = innerHeight * 0.22;
      const pend = put(pivot, '<div class="fx-arm"></div><div class="fx-bob"></div>', `--len:${len}px`);
      await play(pend, [{ rotate: '-55deg', opacity: 0 }, { rotate: '45deg', opacity: 1, offset: 0.3 }, { rotate: '-32deg', offset: 0.6 }, { rotate: '18deg', offset: 0.85 }, { rotate: '0deg' }], 1000, { easing: 'ease-in-out' });
      const portal = put({ x: pivot.x, y: pivot.y + len }, '<div class="fx-portal"></div>', `--s:${Math.min(innerWidth * 0.5, u * 6)}px`);
      void fling(pend, [{ opacity: 1 }, { opacity: 0 }], 200);
      await play(portal, [{ scale: 0, opacity: 0 }, { scale: 1, opacity: 1 }], 320, { fill: 'forwards', easing: 'cubic-bezier(.3,1.6,.6,1)' });
      particles({ x: pivot.x, y: pivot.y + len }, { n: 30, colors: ['#4ff0d0', '#ff6ad5', '#fff'], speed: 260, life: 0.6 });
      const src = { x: pivot.x, y: pivot.y + len };
      if (cut) await playCutIn(cardEl, opts, kind);
      await Promise.all(targets.map(async (t, i) => {
        await orbTo(src, center(t), i % 2 ? '#ff6ad5' : '#4ff0d0', u * 0.5, 300, i * 90);
        await land(t, 1.2, 'drop');
      }));
      void fling(portal, [{ opacity: 1 }, { scale: '1.4 0', opacity: 0 }], 300);
      pils.forEach((el) => void fling(el, [{ opacity: 0.95 }, { scale: '0 1', opacity: 0 }], 300));
      break;
    }

    case 'link': {
      const ORDER: LinkArrow[] = ['t', 'tr', 'r', 'br', 'b', 'bl', 'l', 'tl'];
      const ANG: Record<LinkArrow, number> = { t: 0, tr: 45, r: 90, br: 135, b: 180, bl: 225, l: 270, tl: 315 };
      const s = u * 2.8;
      const arrows = opts.linkArrows ?? opts.card?.linkArrows ?? ORDER.filter((_, i) => i % 2 === 0).slice(0, Math.max(1, mats.length));
      const gate = put(S, `<div class="fx-gate"><i></i>${ORDER.map((d) => `<b data-d="${d}" style="--r:${ANG[d]}deg"></b>`).join('')}</div>`, `--s:${s}px`);
      await play(gate, [{ scale: 0, rotate: '-90deg', opacity: 0 }, { scale: 1, rotate: '0deg', opacity: 1 }], 380, { fill: 'forwards', easing: 'cubic-bezier(.3,1.4,.6,1)' });
      const steps = Math.max(arrows.length, mats.length);
      for (let i = 0; i < steps; i++) {
        const d = arrows[i % arrows.length]!;
        const rad = ((ANG[d] - 90) * Math.PI) / 180;
        const tip = { x: S.x + Math.cos(rad) * s * 0.4, y: S.y + Math.sin(rad) * s * 0.4 };
        const m = mats[i];
        if (m) {
          const a = center(m), g = ghost(m);
          m.style.opacity = '0';
          await fling(g, [{ translate: '0 0', filter: 'brightness(1)' }, { translate: `${tip.x - a.x}px ${tip.y - a.y}px`, scale: 0.25, opacity: 0.2, filter: 'brightness(3) hue-rotate(160deg)' }], 300, { easing: 'cubic-bezier(.6,0,.9,.5)' });
        } else await wait(140);
        gate.querySelector(`b[data-d="${d}"]`)?.classList.add('is-on');
        particles(tip, { n: 10, colors: ['#ff3b3b', '#fff'], speed: 160, shape: 'spark', life: 0.4 });
      }
      await wait(160);
      void flash(S, s * 1.6, '#3d9bff', 420);
      particles(S, { n: 40, colors: ['#3d9bff', '#bfe6ff', '#fff'], speed: 380, shape: 'spark', life: 0.6 });
      whiteout(); deepFry();
      await fling(gate, [{ scale: 1, opacity: 1 }, { scale: 1.5, opacity: 0 }], 240);
      if (cut) await playCutIn(cardEl, opts, kind);
      await orbTo(S, p, '#3d9bff', u * 0.6);
      await land(cardEl, 1.4, 'white');
      break;
    }
  }
  memeText(p, MEME.summon, cut ? 56 : 40);
}

// ---------------------------------------------------------------- cut-in

const CUT_COLORS: Record<string, [string, string]> = {
  normal: ['#d9a64a', '#5a3a0e'], tribute: ['#cf6f2e', '#4a1d06'], special: ['#cf6f2e', '#4a1d06'],
  fusion: ['#9563b4', '#2a1050'], ritual: ['#5d86cc', '#14254a'], synchro: ['#c9d4de', '#3a4a5a'],
  xyz: ['#3a3a46', '#0a0a10'], pendulum: ['#1f9a86', '#0b3b33'], link: ['#2d63ad', '#081a38'],
};

/** Cut-in toàn màn hình cho quái mạnh. Tự gọi trong playSummonFx; gọi riêng được (ví dụ khi ace tấn công). */
export async function playCutIn(cardEl: HTMLElement, opts: Pick<SummonFxOpts, 'card' | 'name'> = {}, kind: SummonKind | string = 'special'): Promise<void> {
  if (!cfg.enabled || reduced()) return;
  const [c, c2] = CUT_COLORS[kind] ?? CUT_COLORS.special!;
  const name = opts.name ?? opts.card?.name ?? cardEl.querySelector('.mc-name')?.textContent ?? '';
  const wrap = document.createElement('div');
  wrap.className = 'fx-cutin';
  wrap.innerHTML = `<div class="fx-dim"></div><div class="fx-cutin-band" style="--c:${c};--c2:${c2}"><div class="fx-cutin-lines"></div></div>
    <div class="fx-text fx-cutin-name" style="--c:${c2}"><small>${String(kind).toUpperCase()} SUMMON</small></div>`;
  wrap.querySelector('.fx-cutin-name')!.append(name);
  const big = opts.card ? renderCard(opts.card, { size: 'lg' }) : (cardEl.cloneNode(true) as HTMLElement);
  big.classList.remove('mc--def', 'mc--sm', 'mc--md', 'is-selected');
  big.classList.add('fx-cutin-card', 'mc--lg');
  big.style.opacity = '';
  wrap.append(big);
  layer().append(wrap);
  const [dim, band, nameEl] = [wrap.children[0]!, wrap.children[1]!, wrap.children[2]!];
  const lines = band.firstElementChild!;
  const lineAnim = lines.animate([{ translate: '0 0' }, { translate: '-200px 0' }], { duration: T(220), iterations: Infinity });
  void play(dim, [{ opacity: 0 }, { opacity: 1 }], 160);
  void play(band, [{ clipPath: 'inset(50% 0)' }, { clipPath: 'inset(0 0)' }], 200);
  void play(big, [{ translate: '70vw 0', rotate: '12deg' }, { translate: '-2vw 0', rotate: '0deg', offset: 0.8 }, { translate: '0 0' }], 340, { delay: 80, easing: 'cubic-bezier(.2,.9,.3,1)' });
  await play(nameEl, [{ translate: '-80vw 0', opacity: 0 }, { translate: '0 0', opacity: 1 }], 300, { delay: 160, easing: 'cubic-bezier(.2,.9,.3,1.2)' });
  shake(0.8); deepFry();
  if (cfg.meme) { const r = big.getBoundingClientRect(); shades({ x: r.left + r.width / 2, y: r.top + r.height * 0.3 }, r.width * 0.45); }
  // giữ: chữ và lá trôi nhẹ
  void play(big, [{ translate: '0 0' }, { translate: '-12px 0' }], 560, { easing: 'linear', fill: 'forwards' });
  await play(nameEl, [{ translate: '0 0' }, { translate: '14px 0' }], 560, { easing: 'linear', fill: 'forwards' });
  await play(wrap, [{ translate: '0 0', opacity: 1 }, { translate: '-30vw 0', opacity: 0 }], 260, { easing: 'cubic-bezier(.6,0,.9,.4)' });
  lineAnim.cancel();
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

/** Kích hoạt Phép/Bẫy (hoặc hiệu ứng quái: type 'monster'): lá nhô lên, sáng quét, vầng màu theo loại. */
export async function playActivateFx(cardEl: HTMLElement, opts: { type?: ActivateType } = {}): Promise<void> {
  if (!cfg.enabled) return;
  const c = ACT_COLOR[opts.type ?? (/\bmc--trap\b/.test(cardEl.className) ? 'trap' : /\bmc--spell\b/.test(cardEl.className) ? 'spell' : 'monster')];
  const r = cardEl.getBoundingClientRect(), p = center(cardEl), u = unit(cardEl);
  if (reduced()) { await play(cardEl, [{ outline: `3px solid ${c}` }, { outline: `3px solid ${c}` }], 400, { fill: 'none', easing: 'linear' }); return; }
  const lift = play(cardEl, [{ scale: 1, translate: '0 0', zIndex: 5 }, { scale: 1.4, translate: `0 ${-u * 0.25}px`, zIndex: 5, offset: 0.25 }, { scale: 1.4, translate: `0 ${-u * 0.25}px`, zIndex: 5, offset: 0.75 }, { scale: 1, translate: '0 0', zIndex: 5 }], 900, { fill: 'none' });
  await wait(220);
  const vars = `--w:${r.width * 1.4}px;--h:${r.height * 1.4}px;--c:${c};--t:${T(420)}ms`;
  const lp = { x: p.x, y: p.y - u * 0.25 };
  void fling(put(lp, '<div class="fx-glow"></div>', vars), [{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }], 600);
  void fling(put(lp, '<div class="fx-shine"></div>', vars), [{ opacity: 1 }, { opacity: 1 }], 480);
  ring(lp, u * 3, c, 600);
  ring(lp, u * 2, '#fff', 480, 120);
  particles(lp, { n: 22, colors: [c, '#fff'], speed: 240, shape: 'spark', life: 0.55 });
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
  void fling(put(b, '<div class="fx-slash"></div>', `--w:${u * 2.6}px;--c:${opts.direct ? '#ff4d5e' : '#ffb347'};rotate:${ang}deg`),
    [{ scale: '0 1', opacity: 1 }, { scale: '1 1', opacity: 1, offset: 0.4 }, { scale: '1.2 0.2', opacity: 0 }], 300);
  void flash(b, u * 2.4, '#ffb347', 320);
  particles(b, { n: 30, colors: ['#fff', '#ffb347', '#ff4d5e'], speed: 380, shape: 'spark', life: 0.5, angle: Math.atan2(dy, dx), spread: 1.6 });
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
  const txt = put({ x: p.x, y: p.y - 30 }, `<div class="fx-text ${heal ? 'fx-heal' : 'fx-dmg'}">${big ? `${label}<br><small style="font-size:.5em">EMOTIONAL DAMAGE</small>` : label}</div>`, `--fs:${big ? 56 : 42}px;text-align:center`);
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

function band(text: string, sub: string, color: string, h: number, fs: number): HTMLElement {
  const el = document.createElement('div');
  el.className = 'fx-band';
  el.style.cssText = `--c:${color};--h:${h}px`;
  el.innerHTML = `<div class="fx-text" style="--fs:${fs}px;text-align:center;line-height:1">${sub ? `<small style="display:block;font-size:.38em;letter-spacing:.2em">${sub}</small>` : ''}${text}</div>`;
  layer().append(el);
  return el;
}

/** Bắt đầu lượt: dải ngang màu phe. */
export async function playTurnFx(side: 'me' | 'opp', opts: { turn?: number; text?: string } = {}): Promise<void> {
  if (!cfg.enabled) return;
  const col = side === 'me' ? 'rgba(20,110,120,.92)' : 'rgba(150,40,30,.92)';
  const el = band(opts.text ?? (side === 'me' ? 'Lượt của bạn' : 'Lượt đối thủ'), opts.turn ? `Lượt ${opts.turn}` : '', col, Math.min(140, innerHeight * 0.18), Math.min(72, innerWidth * 0.11));
  const txt = el.firstElementChild!;
  if (reduced()) { await fling(el, [{ opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 1, offset: 0.85 }, { opacity: 0 }], 900, { easing: 'linear' }); return; }
  void play(el, [{ clipPath: 'inset(50% 0)' }, { clipPath: 'inset(0 0)', offset: 0.18 }, { clipPath: 'inset(0 0)', offset: 0.82 }, { clipPath: 'inset(50% 0)' }], 1100, { easing: 'linear' });
  await fling(txt, [{ translate: '50vw 0', opacity: 0 }, { translate: '0 0', opacity: 1, offset: 0.22, easing: 'linear' }, { translate: '-20px 0', opacity: 1, offset: 0.8 }, { translate: '-50vw 0', opacity: 0 }], 1100, { easing: 'cubic-bezier(.2,.9,.3,1)' });
  el.remove();
}

/** Đổi pha: dải nhỏ. */
export async function playPhaseFx(label: string): Promise<void> {
  if (!cfg.enabled) return;
  const el = band(label, '', 'rgba(16,38,49,.9)', 56, 32);
  await fling(el, reduced() ? [{ opacity: 0 }, { opacity: 1 }, { opacity: 1 }, { opacity: 0 }] : [{ clipPath: 'inset(0 50%)', opacity: 1 }, { clipPath: 'inset(0 0)', offset: 0.25 }, { clipPath: 'inset(0 0)', offset: 0.8 }, { clipPath: 'inset(0 0)', opacity: 0 }], 700, { easing: 'ease-out' });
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
