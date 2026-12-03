// Message giữa host và khách. Mọi message đều có v (phiên bản) và t (loại); parseMsg chặn message hỏng hoặc lạ ở biên.
import { validateCard } from '../cards/validate';
import type { CardDef } from '../cards/schema';
import type { Action, DeckList, GameEvent, PlayerView } from '../engine';

export const PROTOCOL_VERSION = 1;
const MAX_CUSTOM = 60;
const MAX_DECK = 75;

export type Msg =
  /** Cả hai gửi khi vào phòng: bộ bài + lá tự tạo (spec mục 9). */
  | { v: 1; t: 'hello'; name: string; deck: DeckList; custom: CardDef[] }
  /** Trả lời danh sách lá tự tạo của bên kia. */
  | { v: 1; t: 'verdict'; accept: boolean }
  | { v: 1; t: 'action'; action: Action }
  /** Host → khách: góc nhìn đã lọc, nước đi hợp lệ của khách, event mới. */
  | { v: 1; t: 'view'; matchId: string; view: PlayerView; legal: Action[]; events: GameEvent[];
      /** ATK/DEF hiện tại (sau hiệu ứng) của quái ngửa trên sân: khách không có state đầy đủ để tự tính. */
      stats: Record<number, { atk: number; def: number }> }
  | { v: 1; t: 'reject'; reason: string }
  | { v: 1; t: 'ping'; at: number }
  | { v: 1; t: 'pong'; at: number }
  | { v: 1; t: 'resign' }
  /** Lỗi khiến trận không bắt đầu được (sai phiên bản, bộ bài hỏng, bị từ chối lá tự tạo). */
  | { v: 1; t: 'error'; message: string };

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const isInt = (v: unknown): v is number => Number.isInteger(v);
const isStr = (v: unknown, max = 200): v is string => typeof v === 'string' && v.length <= max;
const intArr = (v: unknown, max = 60): v is number[] => Array.isArray(v) && v.length <= max && v.every(isInt);
const strArr = (v: unknown, max: number): v is string[] => Array.isArray(v) && v.length <= max && v.every(x => isStr(x, 100));

export function isAction(a: unknown): a is Action {
  if (!isObj(a)) return false;
  switch (a.type) {
    case 'normalSummon': case 'set': return isInt(a.uid) && intArr(a.tributes, 3);
    case 'flipSummon': case 'changePosition': case 'setSpellTrap': return isInt(a.uid);
    case 'activate': return isInt(a.uid) && isInt(a.effectIndex);
    case 'attack': return isInt(a.attacker) && (a.target === null || isInt(a.target));
    case 'nextPhase': return a.to === undefined || a.to === 'end';
    case 'pass': return true;
    case 'respond': return isInt(a.promptId) && intArr(a.choice);
    case 'placePendulum': return isInt(a.uid) && (a.index === 0 || a.index === 4);
    case 'pendulumSummon': return true;
    case 'extraSummon': return isInt(a.uid) && (a.method === 'synchro' || a.method === 'xyz' || a.method === 'xyzAlt' || a.method === 'link' || a.method === 'contactFusion');
    default: return false;
  }
}

const isDeck = (d: unknown): d is DeckList => isObj(d) && strArr(d.main, MAX_DECK) && strArr(d.extra, MAX_DECK);

/** Trả về message hợp lệ, hoặc null nếu hỏng/lạ/khác phiên bản. Lá tự tạo hỏng làm cả hello bị từ chối. */
export function parseMsg(raw: unknown): Msg | null {
  if (!isObj(raw) || raw.v !== PROTOCOL_VERSION) return null;
  const m = raw;
  switch (m.t) {
    case 'hello': {
      if (!isStr(m.name, 40) || !isDeck(m.deck) || !Array.isArray(m.custom) || m.custom.length > MAX_CUSTOM) return null;
      const custom: CardDef[] = [];
      for (const c of m.custom) {
        const r = validateCard(c);
        if (!r.ok) return null;
        custom.push(r.card);
      }
      return { v: 1, t: 'hello', name: m.name, deck: { main: m.deck.main, extra: m.deck.extra }, custom };
    }
    case 'verdict': return typeof m.accept === 'boolean' ? { v: 1, t: 'verdict', accept: m.accept } : null;
    case 'action': return isAction(m.action) ? { v: 1, t: 'action', action: m.action } : null;
    case 'view': {
      // Host là trọng tài (spec mục 5), nên khách chỉ kiểm hình dạng chính, không kiểm từng trường.
      const view = m.view;
      if (!isObj(view) || !Array.isArray(view.players) || view.players.length !== 2 || !isObj(view.cards)) return null;
      if (!isStr(m.matchId, 64) || !Array.isArray(m.legal) || !m.legal.every(isAction) || !Array.isArray(m.events) || !isObj(m.stats)) return null;
      return { v: 1, t: 'view', matchId: m.matchId, view: view as unknown as PlayerView, legal: m.legal, events: m.events as GameEvent[], stats: m.stats as Record<number, { atk: number; def: number }> };
    }
    case 'reject': case 'error': {
      const text = m.t === 'reject' ? m.reason : m.message;
      if (!isStr(text, 500)) return null;
      return m.t === 'reject' ? { v: 1, t: 'reject', reason: text } : { v: 1, t: 'error', message: text };
    }
    case 'ping': case 'pong': return isInt(m.at) ? { v: 1, t: m.t, at: m.at } : null;
    case 'resign': return { v: 1, t: 'resign' };
    default: return null;
  }
}

/** Kênh hai chiều tối giản; peer.ts bọc PeerJS DataConnection, test dùng cặp trong bộ nhớ. */
export interface Conn {
  send(msg: Msg): void;
  onMessage(cb: (msg: Msg) => void): void;
  onClose(cb: (reason: string) => void): void;
  close(): void;
}

/** Cặp Conn nối nhau trong bộ nhớ (test). Gửi bất đồng bộ như mạng thật; raw đi qua parseMsg như qua dây. */
export function memoryPair(): [Conn & { sendRaw(raw: unknown): void }, Conn & { sendRaw(raw: unknown): void }] {
  const mk = () => ({ msg: [] as ((m: Msg) => void)[], close: [] as ((r: string) => void)[], open: true });
  const a = mk(), b = mk();
  const end = (me: ReturnType<typeof mk>, other: ReturnType<typeof mk>) => {
    const deliver = (raw: unknown) => queueMicrotask(() => {
      if (!other.open) return;
      const m = parseMsg(JSON.parse(JSON.stringify(raw)));
      if (m) other.msg.forEach(f => f(m));
    });
    return {
      send: (m: Msg) => deliver(m),
      sendRaw: deliver,
      onMessage: (cb: (m: Msg) => void) => { me.msg.push(cb); },
      onClose: (cb: (r: string) => void) => { me.close.push(cb); },
      close: () => {
        // Đóng sau các message đã gửi trước đó, như kênh tin cậy thật.
        queueMicrotask(() => {
          if (!me.open) return;
          me.open = other.open = false;
          other.close.forEach(f => f('Đối thủ đã ngắt kết nối.'));
          me.close.forEach(f => f('Bạn đã rời phòng.'));
        });
      },
    };
  };
  return [end(a, b), end(b, a)];
}

/**
 * Ping mỗi 2 giây, tự trả pong, báo độ trễ khứ hồi. Không nghe được gì trong `timeout` ms thì coi như rớt
 * (kênh WebRTC có thể mất tới ~30 giây mới tự báo đóng). Trả hàm dừng.
 */
export function heartbeat(conn: Conn, onRtt: (ms: number) => void, onDead: () => void, timeout = 10000, every = 2000): () => void {
  let last = Date.now();
  let stopped = false;
  conn.onMessage(m => {
    last = Date.now();
    if (m.t === 'ping') conn.send({ v: 1, t: 'pong', at: m.at });
    else if (m.t === 'pong') onRtt(Date.now() - m.at);
  });
  const id = setInterval(() => {
    if (stopped) return;
    if (Date.now() - last > timeout) { stop(); onDead(); return; }
    conn.send({ v: 1, t: 'ping', at: Date.now() });
  }, every);
  const stop = () => { stopped = true; clearInterval(id); };
  conn.onClose(stop);
  return stop;
}
