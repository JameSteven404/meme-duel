// Tạo/vào phòng bằng mã 6 ký tự qua PeerJS (máy chủ báo hiệu công khai 0.peerjs.com, miễn phí).
// Mã phòng = PeerJS id có tiền tố, nên không cần backend riêng.
import Peer, { type DataConnection } from 'peerjs';
import { ICE_SERVERS } from './ice';
import { parseMsg, type Conn, type Msg } from './protocol';

export { heartbeat } from './protocol';

const PREFIX = 'meme-duel-v1-';
// Bỏ 0/O, 1/I/L để đọc mã qua điện thoại không nhầm.
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const CONNECT_TIMEOUT = 15000;

export const normalizeCode = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, '');
export const isRoomCode = (s: string) => s.length === 6 && [...s].every(ch => ALPHABET.includes(ch));

export function randomCode(): string {
  // Bỏ phần dư của 2^32 để mọi ký tự có xác suất bằng nhau (tránh lệch do phép %).
  const limit = 2 ** 32 - (2 ** 32 % ALPHABET.length);
  let code = '';
  while (code.length < 6) {
    for (const n of crypto.getRandomValues(new Uint32Array(6))) if (n < limit && code.length < 6) code += ALPHABET[n % ALPHABET.length];
  }
  return code;
}

const PEER_ERRORS: Record<string, string> = {
  'peer-unavailable': 'Không tìm thấy phòng. Kiểm tra lại mã, hoặc chủ phòng đã đóng tab.',
  'unavailable-id': 'Mã phòng đang được dùng, thử tạo lại.',
  network: 'Không kết nối được máy chủ báo hiệu. Kiểm tra mạng.',
  'server-error': 'Máy chủ báo hiệu đang lỗi, thử lại sau.',
  'browser-incompatible': 'Trình duyệt không hỗ trợ WebRTC.',
  webrtc: 'Không nối được trực tiếp với đối thủ (có thể TURN miễn phí đã hết hạn mức).',
};
const peerError = (e: { type?: string; message?: string }) => PEER_ERRORS[e.type ?? ''] ?? `Lỗi kết nối: ${e.message ?? e.type}`;

const newPeer = (id?: string) => new Peer(id as string, { config: { iceServers: ICE_SERVERS } });

function wrap(dc: DataConnection, peer: Peer): Conn {
  const msgCbs: ((m: Msg) => void)[] = [];
  const closeCbs: ((r: string) => void)[] = [];
  let closed = false;
  const fireClose = (reason: string) => {
    if (closed) return;
    closed = true;
    closeCbs.forEach(f => f(reason));
    peer.destroy();
  };
  dc.on('data', raw => {
    const m = parseMsg(raw);
    if (m) msgCbs.forEach(f => f(m));
    else console.warn('[net] bỏ qua message hỏng/lạ', raw);
  });
  dc.on('close', () => fireClose('Đối thủ đã ngắt kết nối.'));
  dc.on('error', e => fireClose(`Mất kết nối: ${e.message}`));
  // Báo hiệu rớt không làm hỏng kênh dữ liệu đang mở; chỉ đóng khi kênh WebRTC đóng (hoặc heartbeat hết hạn).
  return {
    send: m => { if (!closed) dc.send(m); },
    onMessage: cb => { msgCbs.push(cb); },
    onClose: cb => { closeCbs.push(cb); },
    close: () => { dc.close(); fireClose('Bạn đã rời phòng.'); },
  };
}

/** Chủ phòng: đăng ký mã, chờ một khách. Khách thứ hai trở đi bị từ chối. */
export function createRoom(): Promise<{ code: string; guest: Promise<Conn>; close(): void }> {
  return new Promise((resolve, reject) => {
    const code = randomCode();
    const peer = newPeer(PREFIX + code);
    let taken = false;
    const guest = new Promise<Conn>((res, rej) => {
      peer.on('connection', dc => {
        if (taken) { dc.on('open', () => { dc.send({ v: 1, t: 'error', message: 'Phòng đã đủ người.' }); setTimeout(() => dc.close(), 500); }); return; }
        taken = true;
        dc.on('open', () => res(wrap(dc, peer)));
      });
      peer.on('error', e => (peer.open ? rej : reject)(new Error(peerError(e))));
    });
    guest.catch(() => {}); // người gọi tự await; tránh unhandled rejection khi chưa ai await
    peer.on('open', () => resolve({ code, guest, close: () => peer.destroy() }));
  });
}

/** Khách: vào phòng theo mã. */
export function joinRoom(code: string): Promise<Conn> {
  return new Promise((resolve, reject) => {
    const peer = newPeer();
    const timer = setTimeout(() => { peer.destroy(); reject(new Error('Hết thời gian chờ kết nối. Mạng có thể chặn WebRTC.')); }, CONNECT_TIMEOUT);
    const fail = (msg: string) => { clearTimeout(timer); peer.destroy(); reject(new Error(msg)); };
    peer.on('error', e => fail(peerError(e)));
    peer.on('open', () => {
      const dc = peer.connect(PREFIX + code, { reliable: true, serialization: 'json' });
      dc.on('open', () => { clearTimeout(timer); resolve(wrap(dc, peer)); });
    });
  });
}
