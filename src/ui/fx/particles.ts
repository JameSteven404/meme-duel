import { themeColor } from '../../../design/tokens/runtime';
// Hạt tự viết trên một canvas phủ màn hình. Chỉ chạy requestAnimationFrame khi còn hạt.

export interface BurstOpts {
  n?: number;
  colors?: string[];
  /** px/giây */
  speed?: number;
  /** giây */
  life?: number;
  size?: number;
  /** px/giây² */
  gravity?: number;
  shape?: 'dot' | 'spark' | 'star';
  /** hướng phun (rad) và độ toả (rad); mặc định toả tròn */
  angle?: number;
  spread?: number;
  /** có thì hạt bay về điểm này thay vì toả ra */
  to?: { x: number; y: number };
  /** hệ số tốc độ thời gian (cấu hình speed của fx) */
  timeScale?: number;
  /** trần devicePixelRatio của canvas (máy yếu: 1) */
  dpr?: number;
}

/** Trần số hạt sống cùng lúc: quá thì bỏ bớt lần phun mới, giữ khung hình ổn định khi nhiều hiệu ứng chồng nhau. */
const MAX_PARTS = 700;
let dprCap = 2;

interface P { x: number; y: number; vx: number; vy: number; t: number; life: number; size: number; color: string; g: number; shape: string; ts: number }

let cv: HTMLCanvasElement | null = null;
let ctx: CanvasRenderingContext2D | null = null;
let parts: P[] = [];
let raf = 0;
let last = 0;

function ensure(host: HTMLElement): void {
  if (!cv || cv.parentElement !== host) {
    cv = document.createElement('canvas');
    host.prepend(cv);
    ctx = cv.getContext('2d');
  }
}

export function burst(host: HTMLElement, x: number, y: number, o: BurstOpts = {}): void {
  ensure(host);
  dprCap = o.dpr ?? 2;
  const n = Math.min(o.n ?? 16, MAX_PARTS - parts.length), colors = o.colors ?? [themeColor('text')], life = o.life ?? 0.7, sp = o.speed ?? 260;
  for (let i = 0; i < n; i++) {
    const a = o.angle != null ? o.angle + (Math.random() - 0.5) * (o.spread ?? 0.6) : Math.random() * Math.PI * 2;
    const v = sp * (0.4 + Math.random() * 0.8);
    const l = life * (0.6 + Math.random() * 0.6);
    let px = x, py = y, vx = Math.cos(a) * v, vy = Math.sin(a) * v;
    if (o.to) {
      px += (Math.random() - 0.5) * 30; py += (Math.random() - 0.5) * 30;
      vx = (o.to.x - px) / l + (Math.random() - 0.5) * 40;
      vy = (o.to.y - py) / l + (Math.random() - 0.5) * 40;
    }
    parts.push({ x: px, y: py, vx, vy, t: 0, life: l, size: (o.size ?? 3) * (0.6 + Math.random() * 0.8), color: colors[i % colors.length]!, g: o.to ? 0 : (o.gravity ?? 0), shape: o.shape ?? 'dot', ts: o.timeScale ?? 1 });
  }
  if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
}

function tick(now: number): void {
  if (!cv || !ctx) { raf = 0; return; }
  const dpr = Math.min(dprCap, devicePixelRatio || 1), w = innerWidth, h = innerHeight;
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  const dt0 = Math.min(0.05, (now - last) / 1000);
  last = now;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'lighter';
  parts = parts.filter((p) => {
    const dt = dt0 * p.ts;
    p.t += dt;
    if (p.t >= p.life) return false;
    p.vy += p.g * dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
    const k = 1 - p.t / p.life;
    ctx!.globalAlpha = Math.min(1, k * 1.5);
    ctx!.fillStyle = ctx!.strokeStyle = p.color;
    if (p.shape === 'spark') {
      ctx!.lineWidth = p.size * 0.6;
      ctx!.beginPath(); ctx!.moveTo(p.x, p.y); ctx!.lineTo(p.x - p.vx * 0.04, p.y - p.vy * 0.04); ctx!.stroke();
    } else if (p.shape === 'star') {
      const s = p.size * (0.6 + k);
      ctx!.beginPath();
      for (let i = 0; i < 8; i++) { const r = i % 2 ? s * 0.35 : s; const a = (i * Math.PI) / 4; ctx!.lineTo(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r); }
      ctx!.fill();
    } else {
      ctx!.beginPath(); ctx!.arc(p.x, p.y, p.size * (0.5 + k * 0.5), 0, Math.PI * 2); ctx!.fill();
    }
    return true;
  });
  if (parts.length) raf = requestAnimationFrame(tick);
  else { ctx.clearRect(0, 0, w, h); raf = 0; }
}
