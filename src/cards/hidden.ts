// Hệ tạm ẩn khỏi kho bài, gacha và xây bộ theo yêu cầu người dùng (2026-12-03). Bỏ khỏi đây là hiện lại.
export const HIDDEN_SYSTEMS: ReadonlySet<string> = new Set(['tong-tai', 'acn']);

// Mã trong MEME-AUDIT.md → id dùng trong kho, gacha và dữ liệu hiệu ứng.
export const REMOVED: ReadonlyMap<string, string> = new Map([
  ['5B24', '35-tuoi-nhung-cac-thai-tu-khong-cho-nghi-huu'],
  ['5B29', '0-11-1-roi-comeback'],
]);
const removedIds: ReadonlySet<string> = new Set(REMOVED.values());

// Một số file (ACN, ce1) bị đọc thành hệ "trung-lap", nên ẩn thêm theo mã lá: TT1, TT-E1, ACN10, CE1-TT3…
const HIDDEN_CODE = /^(CE1-)?(TT|ACN)(\d|-)/;

type VisibilityKey = { id?: string; code?: string; system?: string; tags?: readonly string[] };

export function isHidden(card: VisibilityKey): boolean {
  // Kho đọc số thứ tự ở bản v1, còn gacha dùng mã có tiền tố. Id dùng chung cho cả hai.
  const removed = card.id ? removedIds.has(card.id) : !!card.code && REMOVED.has(card.code);
  return removed || (!!card.code && HIDDEN_CODE.test(card.code))
    || (!!card.system && HIDDEN_SYSTEMS.has(card.system))
    || !!card.tags?.some(tag => HIDDEN_SYSTEMS.has(tag));
}
