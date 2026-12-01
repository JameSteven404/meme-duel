// Khách: không chạy engine. Nhận góc nhìn đã lọc từ host, gửi action; bọc lại thành Match để màn trận dùng chung.
import type { CardDef } from '../cards/schema';
import type { Action, GameEvent, PlayerId } from '../engine';
import { CARD_DB } from '../game/decks';
import type { Listener, Match, MatchView } from '../game/match';
import { handshake, inbox, type ConfirmCustom, type Hello } from './handshake';
import { mergeDb, statusHub, type NetGame } from './host';
import type { Conn, Msg } from './protocol';

export async function joinGame(o: { conn: Conn; me: Hello; confirm: ConfirmCustom; db?: Record<string, CardDef> }): Promise<NetGame> {
  const { conn } = o;
  // Nghe view ngay từ đầu: host có thể gửi view đầu tiên ngay sau verdict, trước khi handshake ở đây trả về.
  let first: ((mv: MatchView) => void) | null = null;
  let current: MatchView | null = null;
  let matchId = '';
  const listeners = new Set<Listener>();
  const rejects = new Set<(r: string) => void>();
  conn.onMessage((m: Msg) => {
    if (m.t === 'view') {
      current = { view: m.view, actions: m.legal, stats: m.stats };
      matchId = m.matchId;
      first?.(current);
      first = null;
      listeners.forEach(fn => fn(current!, m.events as GameEvent[]));
    } else if (m.t === 'reject') rejects.forEach(fn => fn(m.reason));
  });
  const box = inbox(conn);
  const opp = await handshake(conn, o.me, o.confirm, box);
  const db = mergeDb(o.db ?? CARD_DB, opp.custom, o.me.custom);
  const hub = statusHub(conn);
  conn.onMessage(m => { if (m.t === 'resign') hub.set({ phase: 'ended', winner: 1, message: `${opp.name} đầu hàng.` }); });
  // Host báo lỗi (ví dụ bộ bài sai) bằng message 'error' rồi đóng; inbox chuyển thành lỗi ở đây.
  const view0 = current ?? await new Promise<MatchView>((res, rej) => {
    first = res;
    conn.onMessage(m => { if (m.t === 'error') rej(new Error(m.message)); });
    conn.onClose(r => rej(new Error(r)));
  });
  current = view0;

  const own = (p: PlayerId) => { if (p !== 1) throw new Error('Khách chỉ điều khiển người chơi 2.'); };
  const match: Match = {
    submit(p, a: Action) {
      own(p);
      if (hub.status().phase === 'playing') conn.send({ v: 1, t: 'action', action: a });
      return []; // event tới sau, qua subscribe
    },
    subscribe(p, fn) { own(p); listeners.add(fn); fn(current!, []); return () => listeners.delete(fn); },
    viewOf(p) { own(p); return current!; },
    actor() {
      const v = current!.view;
      if (v.winner !== null) return null;
      if (current!.actions.length) return 1;
      return 0;
    },
    state() { throw new Error('Khách không có state đầy đủ.'); },
    dispose() { conn.close(); },
  };
  return {
    me: 1, matchId, match, opponent: opp, db,
    status: hub.status, onStatus: hub.onStatus,
    onReject(fn) { rejects.add(fn); return () => rejects.delete(fn); },
    resign() { conn.send({ v: 1, t: 'resign' }); hub.set({ phase: 'ended', winner: 0, message: 'Bạn đã đầu hàng.' }); },
    leave() { conn.close(); },
  };
}
