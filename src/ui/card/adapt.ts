import type { CardView, LinkArrow } from './types';

/** Mũi tên dạng dài trong dữ liệu engine → dạng ngắn của UI. Dạng ngắn giữ nguyên. */
const ARROW: Record<string, LinkArrow> = {
  topLeft: 'tl', top: 't', topRight: 'tr', left: 'l', right: 'r', bottomLeft: 'bl', bottom: 'b', bottomRight: 'br',
  tl: 'tl', t: 't', tr: 'tr', l: 'l', r: 'r', bl: 'bl', b: 'b', br: 'br',
};

/** Phần dữ liệu engine mà UI cần (CardDef trong src/cards/schema.ts có thêm `effects`, `materials`…). */
export type CardDefLike = Omit<CardView, 'linkArrows'> & { linkArrows?: string[] };

/**
 * Dữ liệu lá của engine → dữ liệu vẽ. Chuẩn hoá mũi tên Link; thuộc tính slug tiếng Việt ('anh-sang')
 * để nguyên vì labels.ts nhận cả hai. `text` truyền riêng vì engine chưa có chữ hiệu ứng.
 */
export function fromCardDef(d: CardDefLike, text: Pick<CardView, 'text' | 'pendulumText' | 'flavor'> = {}): CardView {
  const linkArrows = d.linkArrows?.map((a) => {
    const s = ARROW[a];
    if (!s) throw new Error(`Lá "${d.id}": mũi tên Link lạ "${a}"`);
    return s;
  });
  return { ...d, ...text, linkArrows };
}
