import savedArt from '../../../public/cards/art-adjust.json';
import { parseArtAdjustment, type ArtAdjustment, type ArtSettings } from './art-adjustment';
import './art-media.css';

const adjustments = new Map<string, ArtAdjustment>();
for (const row of Array.isArray(savedArt) ? savedArt : []) {
  const art = parseArtAdjustment(row);
  if (art) adjustments.set(art.id, art);
}

export const artAdjustmentFor = (id: string): Readonly<ArtAdjustment> | undefined => adjustments.get(id);

function artVariables(art: ArtSettings) {
  return {
    '--art-adjust-x': `${art.x * 100}%`,
    '--art-adjust-y': `${art.y * 100}%`,
    '--art-adjust-angle': `${art.rotate}deg`,
    '--art-adjust-scale': String(art.scale),
  };
}

/** Lớp biến đổi có cùng kích thước như lòng khung, nên phần trăm luôn tính theo khung. */
export function setArtStyle(viewport: HTMLElement, art: ArtSettings): void {
  viewport.dataset.artFit = art.fit;
  viewport.dataset.artBackground = art.background;
  for (const [key, value] of Object.entries(artVariables(art))) viewport.style.setProperty(key, value);
}

export function artViewportAttrs(art: ArtSettings): string {
  const style = Object.entries(artVariables(art)).map(([key, value]) => `${key}:${value}`).join(';');
  return `data-art-fit="${art.fit}" data-art-background="${art.background}" style="${style}"`;
}

export function artLayers(image: string, backdrop = true): string {
  return (backdrop ? `<div class="art-adjust-backdrop" aria-hidden="true">${image}</div>` : '') +
    `<div class="art-adjust-transform">${image}</div>`;
}
