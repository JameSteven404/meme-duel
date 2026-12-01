/// <reference types="vite/client" />
// Chữ trên lá lấy từ bảng trong docs/card-list-v1.md. Chữ hiệu ứng nay sinh bằng describeCard() (src/cards/describe.ts);
// file này chỉ còn cần cho câu đùa (flavor) của quái thường, vì CardDef chưa có trường flavor.
// shortcut: ghép theo tên lá vì markdown không có id; bỏ khi dữ liệu lá có trường `flavor`.
import cardListMd from '../../docs/card-list-v1.md?raw';

export interface CardText { text?: string; pendulumText?: string; flavor?: string }

const clean = (s: string) => s.replace(/\*\*|`|\*/g, '').replace(/\s+/g, ' ').trim();
/** Khoá so khớp tên: bỏ hoa/thường, dấu câu cuối, "(bẫy)". */
export const nameKey = (s: string) =>
  clean(s).toLowerCase().replace(/\s*\((bẫy|phép)\)\s*$/u, '').replace(/[?…!.]+$/u, '').trim();

function parse(md: string): Map<string, CardText> {
  const out = new Map<string, CardText>();
  let nameCol = -1;
  let effCol = -1;
  for (const raw of md.split('\n')) {
    if (!raw.startsWith('|')) {
      nameCol = effCol = -1;
      continue;
    }
    const cells = raw.split('|').slice(1, -1).map((c) => c.trim());
    if (cells.includes('Tên') && cells.includes('Hiệu ứng')) {
      nameCol = cells.indexOf('Tên');
      effCol = cells.indexOf('Hiệu ứng');
      continue;
    }
    if (nameCol < 0 || /^-+$/.test(cells[0]?.replace(/:/g, '') ?? '')) continue;
    const name = cells[nameCol];
    const eff = cells[effCol];
    if (!name || eff === undefined) continue;
    const entry: CardText = {};
    // quái không hiệu ứng: "*(Không hiệu ứng.)* "Câu đùa"" → câu đùa; "*(Mảnh phong ấn.)*" → chính chú thích đó
    const flavor = /^\*\(([^)]*)\)\*\s*(.*)$/u.exec(eff);
    if (flavor) entry.flavor = clean(flavor[2] || `(${flavor[1]})`).replace(/^"|"$/g, '');
    else {
      // "**Pendulum** (…): A. **Quái:** B"  /  "**Pendulum:** A. **Quái** (Nhanh…): B"
      const pend = /\*\*Pendulum:?\*\*:?\s*(.*?)\s*(?=\*\*Quái|$)/u.exec(eff);
      const mon = /\*\*Quái:?\*\*:?\s*(.*)$/u.exec(eff);
      if (pend) entry.pendulumText = clean(pend[1]!);
      // có ô Pendulum: chữ quái là phần sau "Quái:"; không có: giữ cả câu (kể cả điều kiện đứng trước "Quái:")
      entry.text = clean(pend ? (mon?.[1] ?? '') : eff.replace(/\*\*Quái:?\*\*:?/u, '')) || undefined;
    }
    out.set(nameKey(name), entry);
  }
  return out;
}

export const CARD_TEXT = parse(cardListMd);
