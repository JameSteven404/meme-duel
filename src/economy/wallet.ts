// Ví + sổ cái Meme Duel. TypeScript thuần, không đụng DOM; mọi hàm nhận `now` để test tất định.
// Dữ liệu nằm ở localStorage nên người chơi sửa được: đây là luật danh dự, xem docs/economy/DESIGN.md mục 7.
import {
  ACHIEVEMENTS, BALANCE_CAP, COSMETICS, DUST_TO_FLEX, DAILY_COUNT, DAILY_POOL, DUEL, LEDGER_MAX, LOGIN, NEW_PLAYER, PASS,
  WEEKLY_COUNT, WEEKLY_POOL, passReward,
  type CosmeticKind, type Currency, type EventKind, type MissionDef, type Reward,
} from './content';

export interface Tx { at: number; cur: Currency; delta: number; bal: number; reason: string }
export interface MissionSlot { id: string; n: number; claimed: boolean }

export interface EconomyState {
  v: 1;
  bal: Record<Currency, number>;
  ledger: Tx[];
  /** Số đếm trọn đời theo sự kiện (thành tựu dùng). */
  stats: Partial<Record<EventKind, number>>;
  day: { key: string; duelLike: number; firstWin: boolean; friendWins: number };
  login: { last: string; streak: number };
  daily: { key: string; slots: MissionSlot[] };
  weekly: { key: string; slots: MissionSlot[] };
  pass: { season: number; xp: number; claimed: number[] };
  achievements: string[];
  owned: string[];
  equipped: Partial<Record<CosmeticKind, string>>;
  /** Mã các ván đã cộng thưởng gần đây (match-hook.ts), chống cộng hai lần. */
  settled?: string[];
}

// ─────────── Thời gian (giờ máy người chơi, reset 0h) ───────────
const pad = (n: number) => String(n).padStart(2, '0');
export const dayKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
/** Khoá tuần = ngày thứ Hai của tuần đó. */
export function weekKey(d: Date): string {
  const m = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7));
  return dayKey(m);
}
const dayNum = (key: string) => Math.round(Date.UTC(+key.slice(0, 4), +key.slice(5, 7) - 1, +key.slice(8, 10)) / 864e5);
export const seasonOf = (d: Date) => Math.floor((dayNum(dayKey(d)) - dayNum(PASS.epoch)) / PASS.seasonDays);

/** FNV-1a 32 bit: dùng chọn nhiệm vụ theo ngày và làm checksum file xuất. */
export function hash(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0;
  return h;
}
function pick(pool: MissionDef[], count: number, seed: string): MissionSlot[] {
  return [...pool].sort((a, b) => hash(seed + a.id) - hash(seed + b.id)).slice(0, count).map((m) => ({ id: m.id, n: 0, claimed: false }));
}

export function fresh(now: Date): EconomyState {
  const s: EconomyState = {
    v: 1, bal: { like: 0, dust: 0, flex: 0 }, ledger: [], stats: {},
    day: { key: '', duelLike: 0, firstWin: false, friendWins: 0 },
    login: { last: '', streak: 0 }, daily: { key: '', slots: [] }, weekly: { key: '', slots: [] },
    pass: { season: seasonOf(now), xp: 0, claimed: [] }, achievements: [], owned: [], equipped: {},
  };
  grant(s, NEW_PLAYER, 'Quà người mới', now);
  return s;
}

/** Gọi đầu mọi thao tác: đổi ngày/tuần/mùa thì reset phần tương ứng. */
export function roll(s: EconomyState, now: Date): void {
  const d = dayKey(now), w = weekKey(now), season = seasonOf(now);
  if (s.day.key !== d) s.day = { key: d, duelLike: 0, firstWin: false, friendWins: 0 };
  if (s.daily.key !== d) s.daily = { key: d, slots: pick(DAILY_POOL, DAILY_COUNT, d) };
  if (s.weekly.key !== w) s.weekly = { key: w, slots: pick(WEEKLY_POOL, WEEKLY_COUNT, 'w' + w) };
  if (s.pass.season !== season) s.pass = { season, xp: 0, claimed: [] };
}

// ─────────── Sổ cái ───────────
export function earn(s: EconomyState, cur: Currency, amount: number, reason: string, now: Date): Tx | null {
  if (!Number.isInteger(amount) || amount < 0) throw new RangeError('Số tiền phải là số nguyên ≥ 0');
  const delta = Math.min(amount, BALANCE_CAP - s.bal[cur]);
  if (delta <= 0) return null;
  return push(s, cur, delta, reason, now);
}

/** Trừ tiền nếu đủ. Không đủ thì trả null và không đổi gì. */
export function spend(s: EconomyState, cur: Currency, amount: number, reason: string, now: Date): Tx | null {
  if (!Number.isInteger(amount) || amount <= 0) throw new RangeError('Số tiền phải là số nguyên > 0');
  if (s.bal[cur] < amount) return null;
  return push(s, cur, -amount, reason, now);
}

function push(s: EconomyState, cur: Currency, delta: number, reason: string, now: Date): Tx {
  s.bal[cur] += delta;
  const tx = { at: now.getTime(), cur, delta, bal: s.bal[cur], reason };
  s.ledger.push(tx);
  if (s.ledger.length > LEDGER_MAX) s.ledger.splice(0, s.ledger.length - LEDGER_MAX);
  return tx;
}

/** Phát một gói thưởng (Like/Bụi/Flex/XP/cosmetic). */
export function grant(s: EconomyState, r: Reward, reason: string, now: Date): void {
  for (const cur of ['like', 'dust', 'flex'] as Currency[]) if (r[cur]) earn(s, cur, r[cur]!, reason, now);
  if (r.xp) s.pass.xp += r.xp;
  if (r.cosmetic && !s.owned.includes(r.cosmetic)) s.owned.push(r.cosmetic);
}

// ─────────── Sự kiện, nhiệm vụ, thành tựu ───────────
const defOf = (id: string) => [...DAILY_POOL, ...WEEKLY_POOL].find((m) => m.id === id)!;

/** Ghi một sự kiện: cộng thống kê, tiến độ nhiệm vụ và tự phát thành tựu vừa đạt. Trả các thành tựu mới. */
export function track(s: EconomyState, event: EventKind, now: Date, n = 1): string[] {
  roll(s, now);
  s.stats[event] = (s.stats[event] ?? 0) + n;
  for (const slot of [...s.daily.slots, ...s.weekly.slots]) {
    const def = defOf(slot.id);
    if (def.event === event) slot.n = Math.min(def.goal, slot.n + n);
  }
  const got: string[] = [];
  for (const a of ACHIEVEMENTS) {
    if (a.event === event && !s.achievements.includes(a.id) && s.stats[event]! >= a.goal) {
      s.achievements.push(a.id);
      grant(s, a.reward, 'Thành tựu: ' + a.text, now);
      got.push(a.id);
    }
  }
  return got;
}

export function claimMission(s: EconomyState, id: string, now: Date): Reward | null {
  roll(s, now);
  const slot = [...s.daily.slots, ...s.weekly.slots].find((m) => m.id === id);
  const def = slot && defOf(id);
  if (!slot || !def || slot.claimed || slot.n < def.goal) return null;
  slot.claimed = true;
  grant(s, def.reward, 'Nhiệm vụ: ' + def.text, now);
  if (s.daily.slots.includes(slot)) track(s, 'mission', now);
  return def.reward;
}

// ─────────── Trận đấu, đăng nhập ───────────
export interface DuelResult { won: boolean; vs: 'bot' | 'friend'; surrendered?: boolean }

/** Thưởng sau trận. Đầu hàng (bên bỏ cuộc) không nhận gì. Thắng bạn quá `friendWinsPerDay` chỉ tính như thua. */
export function recordDuel(s: EconomyState, r: DuelResult, now: Date): { like: number; xp: number } {
  roll(s, now);
  if (r.surrendered) return { like: 0, xp: 0 };
  let won = r.won;
  if (won && r.vs === 'friend') won = ++s.day.friendWins <= DUEL.friendWinsPerDay;
  let like = Math.min(won ? DUEL.win : DUEL.loss, DUEL.likeCapPerDay - s.day.duelLike);
  s.day.duelLike += like;
  if (won && !s.day.firstWin) { s.day.firstWin = true; like += DUEL.firstWin; }
  if (like > 0) earn(s, 'like', like, won ? `Thắng ${r.vs === 'bot' ? 'bot' : 'bạn'}` : 'Thua trận (vẫn có công)', now);
  const xp = won ? DUEL.xpWin : DUEL.xpLoss;
  s.pass.xp += xp;
  track(s, 'duel', now);
  if (won) { track(s, 'win', now); track(s, r.vs === 'bot' ? 'win:bot' : 'win:friend', now); }
  return { like, xp };
}

/** Điểm danh. Trả null nếu hôm nay đã nhận. */
export function checkIn(s: EconomyState, now: Date): { streak: number; reward: Reward } | null {
  roll(s, now);
  const today = dayKey(now);
  if (s.login.last === today) return null;
  const yesterday = dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));
  s.login = { last: today, streak: s.login.last === yesterday ? s.login.streak + 1 : 1 };
  const reward: Reward = { like: LOGIN.daily };
  if (s.login.streak % LOGIN.streakEvery === 0) for (const [k, v] of Object.entries(LOGIN.streakBonus)) (reward as any)[k] = ((reward as any)[k] ?? 0) + v;
  grant(s, reward, `Điểm danh ngày ${s.login.streak} liên tiếp`, now);
  track(s, 'login', now);
  return { streak: s.login.streak, reward };
}

// ─────────── Duel Pass ───────────
export const passLevel = (s: EconomyState) => Math.min(PASS.levels, Math.floor(s.pass.xp / PASS.xpPerLevel));

export function claimPass(s: EconomyState, level: number, now: Date): Reward | null {
  roll(s, now);
  if (level < 1 || level > passLevel(s) || s.pass.claimed.includes(level)) return null;
  s.pass.claimed.push(level);
  const r = passReward(level);
  grant(s, r, `Duel Pass cấp ${level}`, now);
  return r;
}

// ─────────── Đổi Bụi → Flex ───────────
/** Đổi `flex` Điểm Flex (bội số của DUST_TO_FLEX.step) bằng Bụi. Trả false nếu sai lô hoặc thiếu Bụi. Không có chiều ngược lại. */
export function exchangeDust(s: EconomyState, flex: number, now: Date): boolean {
  roll(s, now);
  if (!Number.isInteger(flex) || flex <= 0 || flex % DUST_TO_FLEX.step) return false;
  if (!spend(s, 'dust', flex * DUST_TO_FLEX.rate, `Đổi ${flex} Điểm Flex`, now)) return false;
  earn(s, 'flex', flex, 'Đổi từ Bụi Meme', now);
  return true;
}

// ─────────── Cosmetic ───────────
export function buyCosmetic(s: EconomyState, id: string, now: Date): boolean {
  const c = COSMETICS.find((x) => x.id === id);
  if (!c || c.price === null || s.owned.includes(id)) return false;
  if (!spend(s, 'flex', c.price, 'Mua ' + c.name, now)) return false;
  s.owned.push(id);
  track(s, 'buy', now);
  return true;
}

export function equip(s: EconomyState, id: string): boolean {
  const c = COSMETICS.find((x) => x.id === id);
  if (!c || !s.owned.includes(id)) return false;
  s.equipped[c.kind] = id;
  return true;
}

// ─────────── Lưu, xuất, nhập ───────────
export const STORAGE_KEY = 'meme-duel:economy:v1';
// shortcut: muối nằm trong mã nguồn mở nên chỉ chặn sửa tay vô tình, không chống gian lận; muốn thật thì cần server ký.
const SALT = 'meme-duel/khong-ai-hoi';
const sign = (body: string) => hash(SALT + body).toString(36);

export function exportSave(s: EconomyState): string {
  const body = JSON.stringify(s);
  return JSON.stringify({ kind: 'meme-duel-economy', sig: sign(body), data: s });
}

/** Đọc file xuất. Ném lỗi tiếng Việt nếu sai dạng hoặc checksum không khớp. */
export function importSave(text: string): EconomyState {
  let f: any;
  try { f = JSON.parse(text); } catch { throw new Error('File không đọc được (không phải JSON).'); }
  if (f?.kind !== 'meme-duel-economy' || typeof f.data !== 'object' || f.data === null) throw new Error('File không phải bản lưu ví Meme Duel.');
  const d = f.data as EconomyState;
  if (sign(JSON.stringify(d)) !== f.sig) throw new Error('Checksum không khớp: file đã bị sửa tay hoặc hỏng.');
  const ok = (x: unknown) => Number.isInteger(x) && (x as number) >= 0 && (x as number) <= BALANCE_CAP;
  if (d.v !== 1 || !d.bal || !ok(d.bal.like) || !ok(d.bal.dust) || !ok(d.bal.flex)) throw new Error('Số dư không hợp lệ.');
  if (!Array.isArray(d.ledger) || !Array.isArray(d.owned) || !Array.isArray(d.achievements) || !d.pass || !ok(d.pass.xp)) throw new Error('Bản lưu thiếu trường.');
  return d;
}

export function load(storage: Pick<Storage, 'getItem'> | null, now: Date): EconomyState {
  try {
    const raw = storage?.getItem(STORAGE_KEY);
    if (raw) { const s = JSON.parse(raw) as EconomyState; if (s?.v === 1 && s.bal) return s; }
  } catch { /* hỏng thì làm ví mới */ }
  return fresh(now);
}

export function save(storage: Pick<Storage, 'setItem'> | null, s: EconomyState): void {
  try { storage?.setItem(STORAGE_KEY, JSON.stringify(s)); } catch { /* chế độ riêng tư: chỉ mất lưu */ }
}
