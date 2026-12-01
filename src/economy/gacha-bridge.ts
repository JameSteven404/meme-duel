// Nối ví với các hàm của gacha (openPack, craft, dismantle…) mà không sửa mã gacha.
// Gacha tự trừ/cộng `save.likes` và `save.dust`; ví là nơi giữ số dư thật, nên trước khi gọi ta chép số dư ví
// sang save, gọi hàm, rồi ghi phần chênh lệch vào sổ cái.
import type { EventKind } from './content';
import { earn, spend, track, type EconomyState } from './wallet';

export interface GachaPurse { likes: number; dust: number }

export function withGachaSave<T>(
  s: EconomyState, save: GachaPurse, reason: string, now: Date, fn: () => T, event?: EventKind,
): T {
  save.likes = s.bal.like;
  save.dust = s.bal.dust;
  const out = fn();
  for (const [cur, after] of [['like', save.likes], ['dust', save.dust]] as const) {
    const delta = Math.round(after) - s.bal[cur];
    if (delta > 0) earn(s, cur, delta, reason, now);
    else if (delta < 0 && !spend(s, cur, -delta, reason, now)) throw new Error('Gacha tiêu quá số dư ví');
  }
  save.likes = s.bal.like;
  save.dust = s.bal.dust;
  // Chỉ tính sự kiện khi hàm gacha thật sự làm gì đó (null/false = không đủ tiền, không làm).
  if (event && out !== null && out !== false) track(s, event, now);
  return out;
}
