import type { LinkArrow } from '../card';
import type { MotionRun, Point } from './motion';

export type SummonSigil = 'fusion' | 'ritual' | 'synchro' | 'xyz' | 'pendulum' | 'link';
export type MotionColor = 'accent' | 'success' | 'warning' | 'danger' | 'info' | 'opponent';

export const summonColors = {
  fusion: 'opponent', ritual: 'info', synchro: 'success',
  xyz: 'warning', pendulum: 'accent', link: 'info',
} as const satisfies Record<SummonSigil, MotionColor>;

const circle = Math.PI * 2;
const compass: readonly LinkArrow[] = ['t', 'tr', 'r', 'br', 'b', 'bl', 'l', 'tl'];

function ellipse(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, angle = 0): void {
  ctx.beginPath();
  ctx.ellipse(x, y, w, h, angle, 0, circle);
  ctx.stroke();
}

function polygon(ctx: CanvasRenderingContext2D, sides: number, radius: number, angle = 0): void {
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const theta = angle + circle * i / sides;
    ctx.lineTo(Math.cos(theta) * radius, Math.sin(theta) * radius);
  }
  ctx.closePath();
  ctx.stroke();
}

function star(ctx: CanvasRenderingContext2D, x: number, y: number, size: number): void {
  ctx.beginPath();
  ctx.moveTo(x - size, y);
  ctx.lineTo(x, y - size / 4);
  ctx.lineTo(x + size / 4, y - size);
  ctx.lineTo(x + size / 2, y - size / 4);
  ctx.lineTo(x + size, y);
  ctx.lineTo(x + size / 2, y + size / 4);
  ctx.lineTo(x, y + size);
  ctx.lineTo(x - size / 4, y + size / 4);
  ctx.fill();
}

/** The drawing is rasterized once. The timeline moves the resulting layer. */
function texture(run: MotionRun, point: Point, size: number, color: MotionColor, large: boolean) {
  const node = run.put('motion-glyph', point);
  node.style.width = size + 'px';
  const canvas = document.createElement('canvas');
  const density = Math.min(devicePixelRatio, large ? 1.25 : 2);
  canvas.width = canvas.height = Math.ceil(size * density);
  node.append(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx) return { node, ctx };
  const scale = canvas.width / 200;
  ctx.setTransform(scale, 0, 0, scale, canvas.width / 2, canvas.height / 2);
  const tone = run.color(color);
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 98);
  glow.addColorStop(0, tone);
  glow.addColorStop(.44, tone);
  glow.addColorStop(1, 'transparent');
  ctx.globalAlpha = large ? .22 : .34;
  ctx.fillStyle = glow;
  ctx.fillRect(-100, -100, 200, 200);
  ctx.globalAlpha = 1;
  ctx.strokeStyle = tone;
  ctx.fillStyle = tone;
  ctx.lineWidth = run.length('stroke-focus') * 200 / size;
  return { node, ctx, tone };
}

export function sparks(run: MotionRun, point: Point, size: number, color: MotionColor, count: number, fracture = false) {
  const { node, ctx } = texture(run, point, size, color, false);
  if (!ctx) return node;
  ellipse(ctx, 0, 0, 57, 53);
  ctx.globalAlpha = .58;
  ctx.setLineDash([3, 5]);
  ellipse(ctx, 0, 0, 44, 40);
  ctx.setLineDash([]);
  const turn = circle / count;
  for (let i = 0; i < count; i++) {
    const r = 65 + (i % 4) * 7;
    ctx.rotate(turn);
    ctx.globalAlpha = 1 - (i % 3) * .18;
    ctx.beginPath();
    ctx.moveTo(r + (fracture ? 8 : 3), 0);
    ctx.lineTo(r - 3, fracture ? 6 : 2);
    ctx.lineTo(r - (fracture ? 9 : 2), -2);
    ctx.closePath();
    ctx.fill();
  }
  return node;
}

export function summonSigil(
  run: MotionRun, point: Point, size: number, kind: SummonSigil,
  details: { arrows?: readonly LinkArrow[]; level?: number } = {},
) {
  const { node, ctx, tone } = texture(run, point, size, summonColors[kind], true);
  if (!ctx) return node;
  ctx.globalAlpha = .55;
  ctx.setLineDash([2, 5]);
  ellipse(ctx, 0, 0, 90, 90);
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;

  switch (kind) {
    case 'fusion':
      for (let arm = 0; arm < 5; arm++) {
        ctx.rotate(circle / 5);
        ctx.strokeStyle = arm % 2 === 0 ? tone : run.color('warning');
        for (const inset of [0, 6, 12]) {
          ctx.globalAlpha = 1 - inset / 22;
          ctx.beginPath();
          ctx.moveTo(88 - inset, 0);
          ctx.bezierCurveTo(68 - inset, 64, -57, 59 - inset, -13, 4 - inset / 2);
          ctx.stroke();
        }
      }
      break;
    case 'ritual':
      ellipse(ctx, 0, 0, 82, 82);
      ellipse(ctx, 0, 0, 69, 69);
      polygon(ctx, 3, 68, -Math.PI / 2);
      polygon(ctx, 3, 68, Math.PI / 2);
      for (let i = 0; i < 12; i++) {
        ctx.rotate(circle / 12);
        star(ctx, 75, 0, i % 3 === 0 ? 5 : 2);
      }
      break;
    case 'synchro': {
      const rings = Math.min(4, details.level ?? 3);
      for (let i = 0; i < rings; i++) {
        const offset = i - (rings - 1) / 2;
        ellipse(ctx, 0, offset * 31, 76 - Math.abs(offset) * 6, 24);
      }
      ctx.strokeRect(-2, -77, 4, 154);
      for (const x of [-55, -29, 32, 57]) star(ctx, x, x / 2 - 8, 7);
      break;
    }
    case 'xyz':
      ctx.fillStyle = run.color('page');
      ctx.beginPath();
      ctx.arc(0, 0, 20, 0, circle);
      ctx.fill();
      ctx.fillStyle = tone;
      for (const angle of [-.72, .1, .72]) {
        ellipse(ctx, 0, 0, 80, 29, angle);
        star(ctx, Math.cos(angle) * 76, Math.sin(angle) * 76, 7);
        star(ctx, Math.cos(angle + Math.PI) * 78, Math.sin(angle + Math.PI) * 78, 4);
      }
      break;
    case 'pendulum':
      ctx.beginPath();
      ctx.arc(0, -52, 105, Math.PI * .27, Math.PI * .73);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -52, 114, Math.PI * .27, Math.PI * .73);
      ctx.stroke();
      star(ctx, 0, -52, 6);
      for (const x of [-70, 70]) {
        ctx.strokeStyle = run.color(x < 0 ? 'info' : 'danger');
        ctx.strokeRect(x - 5, -56, 10, 115);
      }
      break;
    case 'link':
      polygon(ctx, 8, 73, Math.PI / 8);
      polygon(ctx, 4, 63, Math.PI / 4);
      for (const arrow of compass) {
        const on = !!details.arrows?.includes(arrow);
        ctx.globalAlpha = on ? 1 : .32;
        ctx.beginPath();
        ctx.moveTo(69, -6);
        ctx.lineTo(83, 0);
        ctx.lineTo(69, 6);
        ctx.closePath();
        if (on) ctx.fill();
        else ctx.stroke();
        ctx.rotate(circle / 8);
      }
      break;
  }
  return node;
}
