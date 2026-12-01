// Nội dung kinh tế: mức thưởng, nhiệm vụ, Duel Pass, thành tựu, cosmetic. Số liệu giải thích ở docs/economy/DESIGN.md.

export type Currency = 'like' | 'dust' | 'flex';
export const CURRENCY: Record<Currency, { name: string; icon: string }> = {
  like: { name: 'Like', icon: '👍' },
  dust: { name: 'Bụi Meme', icon: '✨' },
  flex: { name: 'Điểm Flex', icon: '💅' },
};

export type Reward = Partial<Record<Currency, number>> & { cosmetic?: string; xp?: number };

/** Mức thưởng trận và trần ngày (DESIGN.md mục 3). */
export const DUEL = {
  win: 20, loss: 10, firstWin: 50,
  /** Tổng Like từ trận mỗi ngày (bot + bạn). */
  likeCapPerDay: 150,
  /** Số trận thắng bạn (PeerJS, không trọng tài) được tính thưởng mỗi ngày. */
  friendWinsPerDay: 5,
  xpWin: 40, xpLoss: 20,
  /** Ván ngắn hơn số lượt này không tính thưởng (chống đầu hàng qua lại để cày). */
  minTurns: 3,
};

export const LOGIN = { daily: 20, streakEvery: 7, streakBonus: { like: 100, flex: 30 } as Reward };
export const NEW_PLAYER: Reward = { like: 1000 };
export const BALANCE_CAP = 99_999;
/** Đổi Bụi dư sang Điểm Flex (chỉ một chiều): chỗ tiêu Bụi khi đã đủ lá. Mua theo lô `step` Flex. */
export const DUST_TO_FLEX = { rate: 25, step: 10 };
export const LEDGER_MAX = 300;

/** Sự kiện có thể theo dõi. Các sự kiện `summon:*`, `chain:*` cần engine phát; chưa có thì nhiệm vụ đó không xuất hiện. */
export type EventKind =
  | 'duel' | 'win' | 'win:bot' | 'win:friend' | 'pack' | 'craft' | 'dismantle' | 'login' | 'mission' | 'buy';

export interface MissionDef { id: string; text: string; event: EventKind; goal: number; reward: Reward }

export const DAILY_POOL: MissionDef[] = [
  { id: 'd-duel3', text: 'Đấu 3 trận (thắng thua gì cũng được)', event: 'duel', goal: 3, reward: { like: 30, xp: 50 } },
  { id: 'd-win2', text: 'Thắng 2 trận', event: 'win', goal: 2, reward: { like: 30, xp: 50 } },
  { id: 'd-bot1', text: 'Hạ bot 1 lần cho đỡ tức', event: 'win:bot', goal: 1, reward: { like: 30, xp: 50 } },
  { id: 'd-friend1', text: 'Cà khịa bạn bè: thắng 1 trận với bạn', event: 'win:friend', goal: 1, reward: { like: 30, xp: 50 } },
  { id: 'd-pack1', text: 'Xé 1 pack', event: 'pack', goal: 1, reward: { like: 30, xp: 50 } },
  { id: 'd-duel5', text: 'Đấu 5 trận, toang cũng được', event: 'duel', goal: 5, reward: { like: 30, xp: 50 } },
];

export const WEEKLY_POOL: MissionDef[] = [
  { id: 'w-win10', text: 'Thắng 10 trận trong tuần', event: 'win', goal: 10, reward: { like: 100, dust: 50, xp: 150 } },
  { id: 'w-duel20', text: 'Đấu 20 trận', event: 'duel', goal: 20, reward: { like: 100, dust: 50, xp: 150 } },
  { id: 'w-pack5', text: 'Xé 5 pack', event: 'pack', goal: 5, reward: { like: 100, dust: 50, xp: 150 } },
  { id: 'w-craft1', text: 'Chế 1 lá bằng Bụi', event: 'craft', goal: 1, reward: { like: 100, dust: 50, xp: 150 } },
  { id: 'w-daily10', text: 'Xong 10 nhiệm vụ ngày', event: 'mission', goal: 10, reward: { like: 100, dust: 50, xp: 150 } },
];
export const DAILY_COUNT = 3;
export const WEEKLY_COUNT = 3;

// ─────────── Duel Pass: 1 nhánh miễn phí, mùa 28 ngày ───────────
export const PASS = { levels: 30, xpPerLevel: 200, seasonDays: 28, epoch: '2026-11-30' };

/** Thưởng mỗi cấp: cấp chia hết cho 5 cho cosmetic + Flex, chia hết cho 3 cho Bụi, còn lại Like. */
export function passReward(level: number): Reward {
  if (level % 5 === 0) return { flex: 40, cosmetic: PASS_COSMETICS[level / 5 - 1] };
  if (level % 3 === 0) return { dust: 60 };
  return { like: 30 };
}

// ─────────── Cosmetic (chỉ mua bằng Điểm Flex) ───────────
export type CosmeticKind = 'frame' | 'sleeve' | 'avatar' | 'field';
export const COSMETIC_KIND: Record<CosmeticKind, string> = { frame: 'Khung avatar', sleeve: 'Sleeve', avatar: 'Avatar', field: 'Sân đấu' };
export interface CosmeticDef { id: string; kind: CosmeticKind; name: string; price: number | null; look: string }

/** `price: null` = không bán, chỉ nhận qua Pass/thành tựu. `look` là gradient CSS để vẽ mẫu. */
export const COSMETICS: CosmeticDef[] = [
  { id: 'frame-gold', kind: 'frame', name: 'Khung Dát Vàng Fake', price: 150, look: 'linear-gradient(135deg,#f6dc94,#8a6a2a)' },
  { id: 'frame-rgb', kind: 'frame', name: 'Khung RGB Gaming', price: 300, look: 'conic-gradient(#f55,#fd5,#5f8,#5cf,#a5f,#f55)' },
  { id: 'frame-cheems', kind: 'frame', name: 'Khung Cheems', price: null, look: 'linear-gradient(135deg,#e9c27a,#a8743a)' },
  { id: 'sleeve-navy', kind: 'sleeve', name: 'Sleeve Xanh Đêm Huyền Thoại', price: 120, look: 'linear-gradient(160deg,#16384a,#0b1a24)' },
  { id: 'sleeve-stonks', kind: 'sleeve', name: 'Sleeve Stonks Đi Lên', price: 250, look: 'linear-gradient(20deg,#0d3b2a,#1fbf75)' },
  { id: 'sleeve-toang', kind: 'sleeve', name: 'Sleeve Toang Đỏ Lửa', price: null, look: 'linear-gradient(160deg,#5a1208,#ff6a4d)' },
  { id: 'avatar-doge', kind: 'avatar', name: 'Avatar Doge Ngơ', price: 60, look: 'radial-gradient(circle,#f3d08a,#b98a3d)' },
  { id: 'avatar-cat', kind: 'avatar', name: 'Avatar Mèo "Hả?"', price: 60, look: 'radial-gradient(circle,#ddd,#777)' },
  { id: 'avatar-sigma', kind: 'avatar', name: 'Avatar Sigma Lạnh Lùng', price: null, look: 'radial-gradient(circle,#9aa,#223)' },
  { id: 'field-tra-da', kind: 'field', name: 'Sân Quán Trà Đá', price: 400, look: 'linear-gradient(180deg,#3a2a14,#8a6a2a)' },
  { id: 'field-deadline', kind: 'field', name: 'Sân Phòng Trọ Deadline', price: 450, look: 'linear-gradient(180deg,#1b1b2e,#4a3a6a)' },
  { id: 'field-galaxy', kind: 'field', name: 'Sân Vũ Trụ Brainrot', price: null, look: 'radial-gradient(circle at 30% 30%,#a5f,#102)' },
];
COSMETICS.push(
  { id: 'avatar-chill', kind: 'avatar', name: 'Avatar Chill Guy', price: null, look: 'radial-gradient(circle,#c9b28a,#5a4a32)' },
  { id: 'frame-max', kind: 'frame', name: 'Khung Max Cấp Mùa', price: null, look: 'conic-gradient(#f6dc94,#4fd6d0,#f6dc94)' },
);
/** Đồ chỉ có ở Pass (không bán), theo thứ tự cấp 5, 10, …, 30. */
const PASS_COSMETICS = ['avatar-sigma', 'sleeve-toang', 'frame-cheems', 'field-galaxy', 'avatar-chill', 'frame-max'];

// ─────────── Thành tựu (1 lần) ───────────
export interface AchievementDef { id: string; text: string; event: EventKind; goal: number; reward: Reward }
export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'a-first-win', text: 'Lần đầu biết thắng', event: 'win', goal: 1, reward: { like: 100, flex: 20 } },
  { id: 'a-win25', text: 'Thắng 25 trận: hết gà', event: 'win', goal: 25, reward: { like: 200, flex: 50 } },
  { id: 'a-win100', text: 'Thắng 100 trận: báo thủ chính hiệu', event: 'win', goal: 100, reward: { like: 800, flex: 150 } },
  { id: 'a-friend10', text: 'Hạ bạn bè 10 lần (giữ tình bạn nhé)', event: 'win:friend', goal: 10, reward: { like: 300, flex: 80 } },
  { id: 'a-pack10', text: 'Xé 10 pack', event: 'pack', goal: 10, reward: { like: 100, flex: 30 } },
  { id: 'a-pack100', text: 'Xé 100 pack: tay to', event: 'pack', goal: 100, reward: { like: 300, flex: 150 } },
  { id: 'a-craft5', text: 'Chế 5 lá', event: 'craft', goal: 5, reward: { dust: 200, flex: 30 } },
  { id: 'a-login7', text: 'Đăng nhập 7 ngày (tổng)', event: 'login', goal: 7, reward: { like: 100, flex: 50 } },
  { id: 'a-login30', text: 'Đăng nhập 30 ngày: nghiện rồi', event: 'login', goal: 30, reward: { like: 500, flex: 150 } },
];
