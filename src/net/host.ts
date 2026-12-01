// Chủ phòng: chạy match (src/game), làm trọng tài cho action của khách, gửi góc nhìn đã lọc cho khách.
import type { CardDef } from '../cards/schema';
import type { Action, PlayerId } from '../engine';
import { CARD_DB } from '../game/decks';
import { createMatch, type Match } from '../game/match';
import { closeSoon, handshake, inbox, type ConfirmCustom, type Hello } from './handshake';
import { heartbeat, type Conn } from './protocol';

export interface NetStatus {
  /** playing: đang đấu; ended: có người đầu hàng; closed: rớt hoặc rời phòng. */
  phase: 'playing' | 'ended' | 'closed';
  /** Độ trễ khứ hồi gần nhất (ms). */
  rtt: number | null;
  /** Người thắng khi đầu hàng. */
  winner?: PlayerId;
  message?: string;
}

export interface NetGame {
  /** Ghế của mình: host 0, khách 1. */
  me: PlayerId;
  /** Giống nhau ở hai máy, khác nhau mỗi ván (ví dụ để ví chặn cộng thưởng hai lần). */
  matchId: string;
  match: Match;
  opponent: Hello;
  /** db gồm cả lá tự tạo của hai bên, để vẽ lá. */
  db: Record<string, CardDef>;
  status(): NetStatus;
  onStatus(fn: (s: NetStatus) => void): () => void;
  /** Lý do action của mình bị host từ chối (chỉ khách). */
  onReject(fn: (reason: string) => void): () => void;
  resign(): void;
  leave(): void;
}

/** So sánh action không phụ thuộc thứ tự key. */
export const actionKey = (a: Action) => JSON.stringify(a, Object.keys(a).sort());

/** Ghép lá tự tạo vào db; id trùng lá có sẵn hoặc trùng bên kia thì báo lỗi thay vì ghi đè. */
export function mergeDb(base: Record<string, CardDef>, ...customs: CardDef[][]): Record<string, CardDef> {
  const db = { ...base };
  for (const list of customs) for (const c of list) {
    if (db[c.id]) throw new Error(`Lá tự tạo "${c.name}" trùng id "${c.id}" với lá đã có.`);
    db[c.id] = c;
  }
  return db;
}

export function statusHub(conn: Conn) {
  let st: NetStatus = { phase: 'playing', rtt: null };
  const fns = new Set<(s: NetStatus) => void>();
  const set = (patch: Partial<NetStatus>) => {
    if (st.phase !== 'playing' && patch.phase) return; // trạng thái kết thúc đầu tiên giữ nguyên
    st = { ...st, ...patch };
    fns.forEach(f => f(st));
  };
  conn.onClose(message => set({ phase: 'closed', message }));
  heartbeat(conn, rtt => set({ rtt }), () => { set({ phase: 'closed', message: 'Mất kết nối với đối thủ (quá 10 giây không phản hồi).' }); conn.close(); });
  return {
    set,
    status: () => st,
    onStatus(fn: (s: NetStatus) => void) { fns.add(fn); return () => fns.delete(fn); },
  };
}

export async function startHost(o: { conn: Conn; me: Hello; confirm: ConfirmCustom; db?: Record<string, CardDef>; seed?: number }): Promise<NetGame> {
  const { conn } = o;
  const box = inbox(conn);
  const opp = await handshake(conn, o.me, o.confirm, box);
  let db: Record<string, CardDef>;
  let match: Match;
  try {
    db = mergeDb(o.db ?? CARD_DB, o.me.custom, opp.custom);
    const seed = o.seed ?? crypto.getRandomValues(new Uint32Array(1))[0];
    match = createMatch({ decks: [o.me.deck, opp.deck], seed, db, players: [{ kind: 'local' }, { kind: 'remote' }], firstPlayer: (seed & 1) as PlayerId });
  } catch (e) {
    const message = `Không bắt đầu được trận: ${(e as Error).message}`;
    conn.send({ v: 1, t: 'error', message });
    closeSoon(conn);
    throw new Error(message);
  }
  const hub = statusHub(conn);
  const matchId = `net-${[...crypto.getRandomValues(new Uint8Array(8))].map(b => b.toString(16).padStart(2, '0')).join('')}`;
  match.subscribe(1, (mv, events) => {
    if (hub.status().phase === 'playing') conn.send({ v: 1, t: 'view', matchId, view: mv.view, legal: mv.actions, events, stats: mv.stats ?? {} });
  });
  conn.onMessage(m => {
    if (hub.status().phase !== 'playing') return;
    if (m.t === 'resign') { hub.set({ phase: 'ended', winner: 0, message: `${opp.name} đầu hàng.` }); return; }
    if (m.t !== 'action') return;
    const key = actionKey(m.action);
    if (!match.viewOf(1).actions.some(a => actionKey(a) === key)) {
      conn.send({ v: 1, t: 'reject', reason: 'Nước đi không hợp lệ lúc này.' });
      return;
    }
    try { match.submit(1, m.action); }
    catch (e) { conn.send({ v: 1, t: 'reject', reason: (e as Error).message }); }
  });
  return {
    me: 0, matchId, match, opponent: opp, db,
    status: hub.status, onStatus: hub.onStatus,
    onReject: () => () => {},
    resign() { conn.send({ v: 1, t: 'resign' }); hub.set({ phase: 'ended', winner: 1, message: 'Bạn đã đầu hàng.' }); },
    leave() { match.dispose(); conn.close(); },
  };
}
