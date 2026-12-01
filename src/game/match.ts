// Bộ điều khiển trận: giữ GameState, nhận action của từng người, báo góc nhìn cho người đăng ký, cho bot tự đi.
// Không đụng DOM; demo đấu bot và chơi qua mạng dùng chung. Xem src/game/README.md.
import { rankActions } from '../bot/greedy';
import type { CardDef } from '../cards/schema';
import { applyAction } from '../engine/apply';
import { currentAtk, currentDef } from '../engine/continuous';
import { legalActions } from '../engine/legal';
import { createGame } from '../engine/setup';
import type { Action, DeckList, GameEvent, GameState, PlayerId } from '../engine/types';
import { viewFor, type PlayerView } from '../engine/view';
import { CARD_DB } from './decks';

export type Seat = { kind: 'local' } | { kind: 'bot' } | { kind: 'remote' };

/** Thứ người chơi p thấy: góc nhìn đã ẩn thông tin + các action p làm được ngay lúc này.
 *  stats: ATK/DEF hiện tại (sau hiệu ứng) của quái ngửa trên sân, theo uid; createMatch luôn điền, transport mạng nên gửi kèm (khách không có engine). */
export interface MatchView { view: PlayerView; actions: Action[]; stats?: Record<number, { atk: number; def: number }> }
export type Listener = (view: MatchView, events: GameEvent[]) => void;

export interface MatchOptions {
  decks: [DeckList, DeckList];
  seed: number;
  players: [Seat, Seat];
  /** Mặc định CARD_DB (lá engine chạy được). */
  db?: Record<string, CardDef>;
  firstPlayer?: PlayerId;
  /** Độ trễ trước mỗi nước của bot (ms). 0 = bot đi ngay, đồng bộ trong submit/createMatch. */
  botDelayMs?: number;
  /** Gọi sau mỗi action với state đầy đủ (chỉ cho mô phỏng / thống kê phía chủ, không cho UI). */
  onState?: (s: GameState, events: GameEvent[]) => void;
}

export interface Match {
  /** Gửi action của p. Ném IllegalActionError nếu không hợp lệ. Trả event của action đó. */
  submit(p: PlayerId, a: Action): GameEvent[];
  /** Nghe thay đổi của p; gọi ngay một lần với góc nhìn hiện tại (events rỗng). Trả hàm huỷ. */
  subscribe(p: PlayerId, fn: Listener): () => void;
  /** Góc nhìn hiện tại của p. */
  viewOf(p: PlayerId): MatchView;
  /** Người đang phải đi (có action), null khi ván đã xong. */
  actor(): PlayerId | null;
  /** State đầy đủ (chỉ dùng phía chủ phòng / test, đừng gửi qua mạng). */
  state(): GameState;
  /** Dừng hẹn giờ của bot. */
  dispose(): void;
}

/** Bot đi tối đa ngần này nước mỗi lượt rồi chỉ còn chuyển pha / pass, phòng vòng lặp kích hoạt vô hạn. */
const BOT_MOVES_PER_TURN = 120;
/** Mỗi hiệu ứng bot dùng tối đa ngần này lần mỗi lượt (engine cho kích hoạt cả khi hiệu ứng không làm được gì, vd. hết ô quái). */
const BOT_SAME_EFFECT_PER_TURN = 3;

export function createMatch(o: MatchOptions): Match {
  let s = createGame({ decks: o.decks, seed: o.seed, db: o.db ?? CARD_DB, firstPlayer: o.firstPlayer });
  const listeners: [Set<Listener>, Set<Listener>] = [new Set(), new Set()];
  const delay = o.botDelayMs ?? 0;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let botMoves = { turn: 0, n: 0, used: new Map<string, number>() };
  let disposed = false;

  const stats = (): NonNullable<MatchView['stats']> => {
    const out: NonNullable<MatchView['stats']> = {};
    for (const u of [...s.players[0].mmz, ...s.players[1].mmz, ...s.emz])
      if (u !== null && s.cards[u]?.faceUp) out[u] = { atk: currentAtk(s, u), def: currentDef(s, u) };
    return out;
  };
  const viewOf = (p: PlayerId): MatchView => ({ view: viewFor(s, p), actions: legalActions(s, p), stats: stats() });
  const actor = (): PlayerId | null => (s.winner !== null ? null : legalActions(s, 0).length ? 0 : legalActions(s, 1).length ? 1 : null);
  const emit = (events: GameEvent[]) => {
    for (const p of [0, 1] as const) if (listeners[p].size) { const v = viewOf(p); for (const fn of listeners[p]) fn(v, events); }
  };

  function apply(p: PlayerId, a: Action): GameEvent[] {
    const r = applyAction(s, p, a);
    s = r.state;
    o.onState?.(s, r.events);
    emit(r.events);
    return r.events;
  }

  /** Một nước của bot: thử action theo thứ tự điểm, action nào engine từ chối thì thử cái kế. */
  function botMove(p: PlayerId): void {
    if (botMoves.turn !== s.turn) botMoves = { turn: s.turn, n: 0, used: new Map() };
    const key = (a: Action) => (a.type === 'activate' ? `${a.uid}:${a.effectIndex}` : '');
    let acts = legalActions(s, p).filter(a => (botMoves.used.get(key(a)) ?? 0) < BOT_SAME_EFFECT_PER_TURN || !key(a));
    if (++botMoves.n > BOT_MOVES_PER_TURN) {
      const safe = acts.filter(a => a.type === 'nextPhase' || a.type === 'pass');
      if (safe.length) acts = safe;
    }
    let lastErr: unknown;
    for (const a of rankActions(s, p, acts)) {
      try {
        apply(p, a);
        if (key(a)) botMoves.used.set(key(a), (botMoves.used.get(key(a)) ?? 0) + 1);
        return;
      } catch (e) { lastErr = e; }
    }
    throw lastErr ?? new Error(`Bot người chơi ${p + 1} không có nước đi.`);
  }

  /** Tới lượt bot thì cho bot đi: ngay (delay 0, lặp tới khi tới người khác) hoặc hẹn giờ. */
  function pump(): void {
    if (disposed || timer) return;
    if (delay > 0) {
      const p = actor();
      if (p !== null && o.players[p].kind === 'bot') timer = setTimeout(() => { timer = null; if (!disposed) { botMove(p); pump(); } }, delay);
      return;
    }
    for (let p = actor(); p !== null && o.players[p].kind === 'bot'; p = actor()) botMove(p);
  }

  pump();
  return {
    submit(p, a) {
      if (o.players[p].kind === 'bot') throw new Error(`Người chơi ${p + 1} là bot, không nhận action từ ngoài.`);
      const ev = apply(p, a);
      pump();
      return ev;
    },
    subscribe(p, fn) {
      listeners[p].add(fn);
      fn(viewOf(p), []);
      return () => listeners[p].delete(fn);
    },
    viewOf,
    actor,
    state: () => s,
    dispose() { disposed = true; if (timer) clearTimeout(timer); timer = null; },
  };
}
