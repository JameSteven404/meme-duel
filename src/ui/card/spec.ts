// Toạ độ theo mm gốc (59 × 86); [trái, trên, phải, dưới]. Nguồn và cách đo: docs/design/CARD-FRAME.md.
export type Box = readonly [number, number, number, number];
export const CARD_W = 59;
export const CARD_H = 86;

export const SPEC = {
  border: 1.9,
  radius: 2.3,
  name: [3.12, 3.16, 55.88, 9.87] as Box,
  nameBevel: 0.54,
  nameText: { left: 5.33, capTop: 5.81, baseline: 8.42, right: 48.75 },
  orb: { cx: 52.07, cy: 6.51, d: 5.44 },
  stars: { cy: 12.41, d: 3.77, pitch: 3.77, right: 53.09 },
  rank: { cy: 12.41, d: 3.77, pitch: 3.90, left: 5.91 },
  stLine: { capTop: 11.54, baseline: 13.57, right: 52.83 },
  artOuter: [5.91, 14.84, 53.09, 61.36] as Box,
  art: [6.93, 15.64, 52.07, 60.78] as Box,
  setno: { capTop: 62.08, cap: 0.95, left: 6.93, right: 52.07 },
  text: [3.12, 63.75, 55.88, 81.46] as Box,
  textBorder: 0.22,
  textIn: { left: 4.43, right: 54.57 },
  type: { capTop: 65.24, baseline: 66.62 },
  eff: { capTop: 67.42, bottom: 78.0, pitch: 1.96, cap: 1.31 },
  effSpell: { capTop: 65.24, bottom: 80.90 },
  effectHeadroom: 0.67,
  rule: { y: 78.19, x1: 4.50, x2: 54.28, h: 0.16 },
  stats: { capTop: 78.92, baseline: 80.30, right: 53.85 },
  foot: { capTop: 82.33, cap: 0.80, left: 4.43, right: 54.57, idLimit: 42.6 },
  pendArtOuter: [3.12, 14.73, 55.88, 53.73] as Box,
  pendArt: [3.75, 15.38, 55.25, 53.44] as Box,
  pend: [3.12, 53.73, 55.88, 63.75] as Box,
  pendScaleW: 5.20,
  pendEffect: { left: 9.14, right: 49.86, capTop: 54.68, bottom: 63.22 },
} as const;

export const ARROWS: Readonly<Record<'tl' | 't' | 'tr' | 'l' | 'r' | 'bl' | 'b' | 'br', Box>> = {
  tl: [4.64, 13.50, 10.30, 19.16],
  t: [24.66, 12.63, 34.34, 15.64],
  tr: [48.70, 13.50, 54.36, 19.16],
  l: [3.92, 32.74, 6.93, 43.67],
  r: [52.07, 32.74, 55.08, 43.67],
  bl: [4.64, 57.25, 10.30, 62.91],
  b: [24.66, 60.78, 34.34, 63.66],
  br: [48.70, 57.25, 54.36, 62.91],
};

export const FIELD = {
  art: [3, 3, 56, 56] as Box,
  attr: [42, 3, 56, 17] as Box,
  mini: [3, 58, 56, 83] as Box,
  rim: 0.8,
} as const;

/** Lòng ảnh của khung chi tiết, kể cả khi Phép/Bẫy và Link dùng cùng ô vuông với quái. */
export function detailArtRatio(pendulum = false): number {
  const [left, top, right, bottom] = pendulum ? SPEC.pendArt : SPEC.art;
  return (right - left) / (bottom - top);
}

export const EFF_STEPS = [1.83, 1.71, 1.59, 1.47, 1.38, 1.28] as const;
