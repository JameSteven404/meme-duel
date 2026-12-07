export interface ArtSettings {
  scale: number;
  x: number;
  y: number;
  rotate: number;
  fit: 'cover' | 'contain';
  background: 'solid' | 'blur';
}

export interface ArtAdjustment extends ArtSettings {
  id: string;
}

export interface ArtPoint { x: number; y: number }
export interface ArtSize { width: number; height: number }

export const MIN_ART_SCALE = 0.25;
export const MAX_ART_SCALE = 8;
export const DEFAULT_ART: Readonly<ArtSettings> = Object.freeze({
  scale: 1, x: 0, y: 0, rotate: 0, fit: 'cover', background: 'solid',
});

export function parseArtAdjustment(value: unknown): ArtAdjustment | undefined {
  if (!value || typeof value !== 'object') return;
  const { id, scale, x, y, rotate, fit, background } = value as Partial<ArtAdjustment>;
  if (typeof id !== 'string' || !/^[a-z0-9][a-z0-9-]*$/.test(id) ||
      typeof scale !== 'number' || !(scale >= MIN_ART_SCALE && scale <= MAX_ART_SCALE) ||
      typeof x !== 'number' || !Number.isFinite(x) || typeof y !== 'number' || !Number.isFinite(y) ||
      typeof rotate !== 'number' || !(rotate >= -180 && rotate <= 180) ||
      (fit !== 'cover' && fit !== 'contain') || (background !== 'solid' && background !== 'blur')) return;
  return { id, scale, x, y, rotate, fit, background };
}

export function sameArt(a: ArtSettings | null, b: ArtSettings | null): boolean {
  return a === b || (!!a && !!b && a.scale === b.scale && a.x === b.x && a.y === b.y &&
    a.rotate === b.rotate && a.fit === b.fit && a.background === b.background);
}

export function panArt(art: ArtSettings, delta: ArtPoint, frame: ArtSize): ArtSettings {
  return { ...art, x: art.x + delta.x / frame.width, y: art.y + delta.y / frame.height };
}

/** Tâm ảnh và điểm neo cùng tính theo tỉ lệ ngang/dọc của khung. Hai điểm khác nhau cho phép pinch kèm kéo. */
export function zoomArt(
  art: ArtSettings, scale: number, from: ArtPoint = { x: 0, y: 0 }, to: ArtPoint = from,
): ArtSettings {
  const next = Math.max(MIN_ART_SCALE, Math.min(MAX_ART_SCALE, scale));
  const factor = next / art.scale;
  return { ...art, scale: next, x: to.x + (art.x - from.x) * factor, y: to.y + (art.y - from.y) * factor };
}

export function rotateArt(art: ArtSettings, delta: number): ArtSettings {
  const angle = art.rotate + delta;
  const wrapped = ((angle + 180) % 360 + 360) % 360 - 180;
  return { ...art, rotate: angle >= -180 && angle <= 180 ? angle : wrapped };
}

export function artCoversFrame(art: ArtSettings, frame: ArtSize, sourceRatio: number): boolean {
  const { width, height } = frame;
  const fittedWidth = art.fit === 'cover' ? Math.max(width, height * sourceRatio) : Math.min(width, height * sourceRatio);
  const radians = art.rotate * Math.PI / 180;
  const sin = Math.sin(radians), cos = Math.cos(radians);
  const x = art.x * width, y = art.y * height;
  // Chiếu bốn góc khung về trục của ảnh, rồi so với cạnh ảnh sau zoom.
  const neededWidth = width * Math.abs(cos) + height * Math.abs(sin) + 2 * Math.abs(cos * x + sin * y);
  const neededHeight = width * Math.abs(sin) + height * Math.abs(cos) + 2 * Math.abs(cos * y - sin * x);
  const epsilon = Math.max(width, height) * 1e-9;
  return neededWidth <= fittedWidth * art.scale + epsilon && neededHeight <= fittedWidth / sourceRatio * art.scale + epsilon;
}
