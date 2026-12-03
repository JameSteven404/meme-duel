import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../../design/tokens/tokens.css', import.meta.url), 'utf8');
const values = new Map<string, string>();
for (const match of source.matchAll(/^\s*(--md-[\w-]+):\s*([^;]+);/gm)) {
  if (!values.has(match[1])) values.set(match[1], match[2]);
}

function token(name: string): string {
  const value = values.get(`--md-${name}`);
  if (!value) throw new Error(`Thiếu token ${name}`);
  const alias = /^var\(--md-([\w-]+)\)$/.exec(value);
  return alias ? token(alias[1]) : value;
}

function luminance(name: string): number {
  const color = /^#([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(token(`color-${name}`));
  if (!color) throw new Error(`Cần màu sRGB đục để kiểm tương phản cho ${name}`);
  const weights = [0.2126, 0.7152, 0.0722];
  return color.slice(1).reduce((sum, channel, index) => {
    const s = Number.parseInt(channel, 16) / 255;
    return sum + weights[index] * (s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4);
  }, 0);
}

function contrast(foreground: string, background: string): number {
  const a = luminance(foreground);
  const b = luminance(background);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

describe('canonical token contracts', () => {
  it('holds the AA contrast levels across opaque surfaces and action states', () => {
    const surfaces = ['page', 'surface', 'raised', 'field'];
    const readable = ['text', 'muted', 'subtle', 'accent', 'success', 'warning', 'danger', 'info', 'opponent'];
    for (const background of surfaces) {
      for (const foreground of readable) expect(contrast(foreground, background), `${foreground} on ${background}`).toBeGreaterThanOrEqual(4.5);
      for (const foreground of ['outline', 'focus']) expect(contrast(foreground, background), `${foreground} on ${background}`).toBeGreaterThanOrEqual(3);
    }
    for (const background of ['accent', 'accent-hover', 'accent-pressed']) expect(contrast('on-accent', background)).toBeGreaterThanOrEqual(4.5);
  });

  it('keeps breakpoint values synchronized with the three real media queries', () => {
    const queries = Array.from(source.matchAll(/@media \(min-width: ([^)]+)\)/g), match => match[1]);
    expect(queries).toEqual(['medium', 'wide', 'roomy'].map(name => token(`breakpoint-${name}`)));
  });

  it('removes all interactive motion durations in reduced motion and retains the comparison scale', () => {
    const reduced = source.split('@media (prefers-reduced-motion: reduce)')[1];
    const durations = [...values.keys()].filter(name => /^--md-time-(?!instant$|[\w-]+-reference$)/.test(name));
    expect(token('time-instant')).toBe('0ms');
    for (const name of durations) expect(reduced).toContain(`${name}: var(--md-time-instant);`);
    expect(reduced).not.toContain('-reference:');
  });
});
