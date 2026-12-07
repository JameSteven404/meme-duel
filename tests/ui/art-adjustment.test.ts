import { afterEach, describe, expect, it, vi } from 'vitest';
import { artCoversFrame, DEFAULT_ART, panArt, parseArtAdjustment, rotateArt, zoomArt } from '../../src/ui/card/art-adjustment';
import { detailArtRatio } from '../../src/ui/card/spec';
import { renderCard, type CardView } from '../../src/ui/card';

vi.mock('../../public/cards/art-adjust.json', () => ({
  default: [{ id: 'cua-so', scale: 1.4, x: 0.125, y: -0.25, rotate: -17, fit: 'contain', background: 'blur' }],
}));

describe('phép biến đổi ảnh theo khung', () => {
  it('kéo và hiển thị cùng tỉ lệ ở các cỡ', () => {
    const art = panArt(DEFAULT_ART, { x: 15, y: -5 }, { width: 300, height: 200 });
    expect(art).toMatchObject({ x: 0.05, y: -0.025 });
    expect(panArt(DEFAULT_ART, { x: 3, y: -1 }, { width: 60, height: 40 })).toEqual(art);
  });

  it('zoom giữ điểm neo; pinch có thể kéo điểm neo đồng thời', () => {
    const art = { ...DEFAULT_ART, x: 0.2, y: -0.1 };
    const from = { x: 0.4, y: 0.3 }, to = { x: 0.3, y: 0.5 };
    expect(zoomArt(art, 2, from)).toMatchObject({ x: 0, y: -0.5, scale: 2 });
    const pinch = zoomArt(art, 2, from, to);
    expect(pinch.x).toBeCloseTo(-0.1);
    expect(pinch.y).toBeCloseTo(-0.3);
    expect(zoomArt(art, 99).scale).toBe(8);
    expect(zoomArt(art, 0.01).scale).toBe(0.25);
  });

  it('xoay qua biên và kiểm độ phủ của khung sau xoay, kéo và đổi kiểu khớp', () => {
    expect(rotateArt({ ...DEFAULT_ART, rotate: 179 }, 15).rotate).toBe(-166);
    expect(rotateArt({ ...DEFAULT_ART, rotate: -175 }, -15).rotate).toBe(170);
    expect(detailArtRatio()).toBeCloseTo(1);
    const pendulum = detailArtRatio(true);
    expect(pendulum).toBeCloseTo(51.5 / 38.06);
    const frame = { width: 300, height: 300 / pendulum };
    expect(artCoversFrame(DEFAULT_ART, frame, 1)).toBe(true);
    expect(artCoversFrame({ ...DEFAULT_ART, rotate: 15 }, frame, 1)).toBe(false);
    expect(artCoversFrame({ ...DEFAULT_ART, scale: 1.5, rotate: 15 }, frame, 1)).toBe(true);
    expect(artCoversFrame({ ...DEFAULT_ART, x: 0.05 }, frame, 1)).toBe(false);
    expect(artCoversFrame({ ...DEFAULT_ART, fit: 'contain' }, frame, 1)).toBe(false);
    expect(artCoversFrame({ ...DEFAULT_ART, rotate: 90 }, { width: 300, height: 300 }, 1)).toBe(true);
  });

  it('chỉ nạp các bản ghi có dữ liệu hợp lệ', () => {
    const good = { id: 'thu-anh', ...DEFAULT_ART, rotate: -180, scale: 8 };
    expect(parseArtAdjustment({ ...good, unrelated: 'bỏ qua' })).toEqual(good);
    for (const bad of [{ x: NaN }, { y: Infinity }, { scale: 0 }, { fit: 'fill' }, { background: 'url(...)' }, { rotate: 181 }, { id: '../bad' }]) {
      expect(parseArtAdjustment({ ...good, ...bad })).toBeUndefined();
    }
  });
});

describe('ảnh đã căn trong renderer chung', () => {
  const card: CardView = {
    id: 'cua-so', name: 'Cửa sổ', kind: 'monster', pendulum: true, tags: [], image: '/card.webp',
    imageSources: [{ src: '/small.webp', width: 192, height: 144 }, { src: '/large.webp', width: 768, height: 576 }],
  };

  function withDocument(): void {
    vi.stubGlobal('document', { createElement: () => ({ dataset: {}, querySelector: () => null }) });
    vi.stubGlobal('requestAnimationFrame', vi.fn(() => 1));
  }
  afterEach(() => vi.unstubAllGlobals());

  it.each(['field', 'hand', 'detail'] as const)('dùng đúng bản ghi và ảnh nguồn lớn ở %s', (mode) => {
    withDocument();
    const view = renderCard(card, { mode, position: 'def' });
    expect(view.className).toContain('mc--def');
    expect(view.innerHTML).toContain('mc-art-media art-adjust-viewport');
    expect(view.innerHTML).toContain('data-art-fit="contain" data-art-background="blur"');
    expect(view.innerHTML).toContain('--art-adjust-x:12.5%;--art-adjust-y:-25%;--art-adjust-angle:-17deg;--art-adjust-scale:1.4');
    expect(view.innerHTML).toContain('src="/large.webp"');
    expect(view.innerHTML).not.toContain('srcset=');
  });

  it('giữ nguyên cách tải và cắt ảnh của lá không có bản ghi', () => {
    withDocument();
    const unadjustedCard = { ...card, id: 'anh-cu' };
    const unadjusted = renderCard(unadjustedCard);
    expect(unadjusted.innerHTML).toBe(renderCard(unadjustedCard, { artAdjustment: null }).innerHTML);
    expect(unadjusted.innerHTML).toContain('class="mc-art-media"');
    expect(unadjusted.innerHTML).toContain('srcset="/small.webp 192w, /large.webp 768w"');
    expect(unadjusted.innerHTML).not.toContain('art-adjust-');
    expect(renderCard({ ...card, image: undefined }).innerHTML).not.toContain('art-adjust-');
    expect(renderCard(card, { faceDown: true }).innerHTML).not.toContain('art-adjust-');
  });
});
