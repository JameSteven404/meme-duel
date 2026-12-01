// Hook "kết thúc trận": demo đấu bot (play.html) và chơi qua mạng (src/net) gọi đúng một hàm khi ván xong.
// Ví tự áp trần ngày, chống cộng hai lần cùng một ván, chống cày bằng đầu hàng sớm. Xem docs/economy/DESIGN.md mục 3.
import { DUEL } from './content';
import { load, recordDuel, save, type EconomyState } from './wallet';

type Seat = 0 | 1;

export interface MatchEnd {
  /** Mã ván duy nhất (vd. `${seed}` cho bot, mã phòng PeerJS + seed cho netplay). Cùng mã chỉ được cộng một lần. */
  matchId: string;
  /** Ghế của người chơi trên máy này. */
  me: Seat;
  /** GameState.winner hoặc NetStatus.winner. */
  winner: Seat | 'draw';
  vs: 'bot' | 'friend';
  /** Ai đầu hàng (nếu có). */
  resignedBy?: Seat;
  /** GameState.turn lúc ván xong. */
  turns: number;
}

export interface Settlement {
  /** false = không cộng gì, xem `why`. */
  paid: boolean;
  like: number;
  xp: number;
  won: boolean;
  why?: 'duplicate' | 'too-short' | 'resigned';
}

const SETTLED_MAX = 50;

/** Tính và ghi phần thưởng của một ván vào `s`. Thuần, nhận `now` để test. */
export function settleMatch(s: EconomyState, e: MatchEnd, now: Date): Settlement {
  const won = e.winner === e.me;
  const settled = (s.settled ??= []);
  if (settled.includes(e.matchId)) return { paid: false, like: 0, xp: 0, won, why: 'duplicate' };
  settled.push(e.matchId);
  if (settled.length > SETTLED_MAX) settled.splice(0, settled.length - SETTLED_MAX);

  // Mình đầu hàng: không có gì (giống Master Duel). Ván quá ngắn: không ai được gì, chặn hai máy đầu hàng qua lại để cày.
  if (e.resignedBy === e.me) return { paid: false, like: 0, xp: 0, won: false, why: 'resigned' };
  if (e.turns < DUEL.minTurns) return { paid: false, like: 0, xp: 0, won, why: 'too-short' };

  const r = recordDuel(s, { won, vs: e.vs, surrendered: false }, now);
  return { paid: true, like: r.like, xp: r.xp, won };
}

/** Bản dùng trong trình duyệt: đọc ví từ localStorage, cộng, lưu lại. */
export function reportMatchEnd(e: MatchEnd, now = new Date(), storage: Storage | null = globalThis.localStorage ?? null): Settlement {
  const s = load(storage, now);
  const r = settleMatch(s, e, now);
  save(storage, s);
  return r;
}

/** Câu báo ngắn cho màn kết quả. */
export function settlementText(r: Settlement): string {
  if (r.why === 'duplicate') return 'Ván này đã cộng thưởng rồi.';
  if (r.why === 'resigned') return 'Đầu hàng thì không có Like đâu nha.';
  if (r.why === 'too-short') return `Ván dưới ${DUEL.minTurns} lượt nên không tính thưởng.`;
  if (r.like === 0) return `Hết trần Like hôm nay rồi, vẫn được +${r.xp} XP Pass.`;
  return `+${r.like} 👍 Like · +${r.xp} XP Pass`;
}
