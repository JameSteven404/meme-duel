// Hệ tạm ẩn khỏi kho bài, gacha và xây bộ theo yêu cầu người dùng (2026-12-03). Bỏ khỏi đây là hiện lại.
export const HIDDEN_SYSTEMS: ReadonlySet<string> = new Set(['tong-tai', 'acn']);
// Một số file (ACN, ce1) bị đọc thành hệ "trung-lap", nên ẩn thêm theo mã lá: TT1, TT-E1, ACN10, CE1-TT3…
const HIDDEN_CODE = /^(CE1-)?(TT|ACN)(\d|-)/;

export const isHidden = (c: { code: string; system?: string; tags?: readonly string[] }): boolean =>
  HIDDEN_CODE.test(c.code) || (!!c.system && HIDDEN_SYSTEMS.has(c.system)) || !!c.tags?.some((t) => HIDDEN_SYSTEMS.has(t));
