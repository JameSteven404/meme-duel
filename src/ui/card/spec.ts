// Số đo khung lá, đơn vị mm trên lá 59 × 86 mm. Nguồn: design/CARD-SPEC.md (đo từ ảnh lá thật 813 × 1185 px, 13,78 px/mm).
// card.css chép đúng các số này; design/card-qa.ts đọc file này để đo lại DOM và báo lệch > 0,5 px.
// Toạ độ hộp: [x1, y1, x2, y2] tính từ góc trên trái của lá.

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
  rank: { cy: 12.41, d: 3.77, pitch: 3.9, left: 5.91 },
  stLine: { capTop: 11.54, baseline: 13.57, right: 52.83 },
  artOuter: [5.91, 14.84, 53.09, 61.36] as Box,
  art: [6.93, 15.64, 52.07, 60.78] as Box,
  setno: { capTop: 62.08, cap: 0.95, right: 52.07 },
  text: [3.12, 63.75, 55.88, 81.46] as Box,
  textBorder: 0.22,
  textIn: { left: 4.43, right: 54.57 },
  type: { capTop: 65.24, baseline: 66.62 },
  eff: { capTop: 67.42, bottom: 78.0, pitch: 1.96, cap: 1.31 },
  effSpell: { capTop: 65.24, bottom: 80.9 },
  rule: { y: 78.19, x1: 4.5, x2: 54.28, h: 0.1 },
  stats: { capTop: 78.92, baseline: 80.3, right: 53.85 },
  foot: { capTop: 82.33, cap: 0.8, left: 4.43, right: 54.57 },
  pendArt: [3.12, 14.73, 55.88, 54.43] as Box,
  pend: [3.12, 54.86, 55.88, 61.69] as Box,
  pendScaleW: 6.02,
} as const;

/** Bậc cỡ chữ hiệu ứng (mm). Bậc 0 = cỡ đo trên lá thật; co từng bậc, không co liên tục. Cách dòng = cỡ × 1,07 (1,96 / 1,83). */
export const EFF_STEPS = [1.83, 1.66, 1.5, 1.38, 1.28] as const;
export const LINE_RATIO = 1.07;
/** Noto Serif: chiều cao chữ hoa = 0,714 em → cỡ chữ = cap / 0,714. */
export const CAP_RATIO = 0.714;
