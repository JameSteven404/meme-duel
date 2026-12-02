// Tiện ích chung cho test luật (tests/rules). Nguồn luật ghi ở từng test; mã nguồn viết tắt:
//   [PR]  Konami, Official Rulebook v10 (Master Rule 2020) – https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf
//   [YP]  Yugipedia – https://yugipedia.com/wiki/<trang>
//   [MD]  Cách Yu-Gi-Oh! Master Duel xử lý thực tế (khi khác bản giấy, MD là chuẩn của dự án)
import type { CardDef } from '../../src/cards/schema';
import { applyAction } from '../../src/engine/apply';
import type { Action, GameState, PlayerId } from '../../src/engine/types';
import { CARDS } from '../fixtures/cards';

export const act = (s: GameState, p: PlayerId, a: Action) => applyAction(s, p, a).state;
export const pass = (s: GameState, p: PlayerId) => act(s, p, { type: 'pass' });
export const next = (s: GameState) => act(s, s.turnPlayer, { type: 'nextPhase' });
export const pick = (s: GameState, p: PlayerId, ...choice: number[]) => act(s, p, { type: 'respond', promptId: s.prompt!.id, choice });
export const activate = (s: GameState, p: PlayerId, uid: number, effectIndex = 0) => act(s, p, { type: 'activate', uid, effectIndex });
export const lp = (s: GameState) => [s.players[0].lp, s.players[1].lp];
/** Pass liên tục (ai đang giữ priority thì người đó pass) tới khi hết prompt priority. */
export function passAll(s: GameState, max = 10): GameState {
  for (let i = 0; i < max && s.prompt?.kind === 'priority'; i++) s = pass(s, s.prompt.player);
  return s;
}

const m = (id: string, level: number, atk: number, def: number, extra: Partial<CardDef> = {}): CardDef =>
  ({ id, name: id, kind: 'monster', monsterType: 'normal', level, atk, def, tags: [], effects: [], ...extra });

/** Lá chỉ dùng cho test luật. */
export const RULE_CARDS: CardDef[] = [
  m('r-l5', 5, 2000, 1000),
  m('r-l7', 7, 2500, 2000),
  { id: 'r-after-calc', name: 'r-after-calc', kind: 'trap', subtype: 'counter', tags: [],
    effects: [{ type: 'activate', when: { event: 'battleDamage' }, actions: [{ type: 'heal', amount: 100 }] }] },
  m('r-zero', 4, 0, 0),
  // Phép Nhanh phá 1 quái đối thủ (dùng để lấy mục tiêu của link dưới).
  { id: 'r-destroy-quick', name: 'r-destroy-quick', kind: 'spell', subtype: 'quickplay', tags: [],
    effects: [{ type: 'activate', speed: 2, target: { select: 'chosen', count: 1, filter: { side: 'opponent', zone: 'mmz', kind: 'monster' } },
      actions: [{ type: 'destroy', target: { select: 'chosen' } }] }] },
  // Bẫy thường phá 1 quái bất kỳ.
  { id: 'r-destroy-trap', name: 'r-destroy-trap', kind: 'trap', subtype: 'normal', tags: [],
    effects: [{ type: 'activate', speed: 2, target: { select: 'chosen', count: 1, filter: { side: 'any', zone: 'mmz', kind: 'monster' } },
      actions: [{ type: 'destroy', target: { select: 'chosen' } }] }] },
  // Phép thường: gửi 1 quái của mình xuống mộ rồi bốc 1 (để thử lỡ thời điểm).
  { id: 'r-send-draw', name: 'r-send-draw', kind: 'spell', subtype: 'normal', tags: [],
    effects: [{ type: 'activate', target: { select: 'chosen', count: 1, filter: { side: 'self', zone: 'mmz', kind: 'monster' } },
      actions: [{ type: 'sendToGrave', target: { select: 'chosen' } }, { type: 'draw', amount: 1, side: 'self' }] }] },
  m('r-opt-when', 4, 1000, 1000, { monsterType: 'effect', effects: [{ type: 'trigger', timing: 'when', optional: true,
    when: { event: 'sentToGrave', card: 'self' }, actions: [{ type: 'damage', amount: 300, side: 'opponent' }] }] }),
  m('r-opt-if', 4, 1000, 1000, { monsterType: 'effect', effects: [{ type: 'trigger', timing: 'if', optional: true,
    when: { event: 'sentToGrave', card: 'self' }, actions: [{ type: 'damage', amount: 300, side: 'opponent' }] }] }),
  // Phép Trang bị +500 ATK cho quái được trang bị.
  { id: 'r-equip', name: 'r-equip', kind: 'spell', subtype: 'equip', tags: [],
    effects: [{ type: 'activate', target: { select: 'chosen', count: 1, filter: { side: 'any', zone: 'mmz', kind: 'monster', faceUp: true } },
      actions: [{ type: 'changeStat', stat: 'atk', amount: 500, target: { select: 'chosen' } }] }] },
  // Phép thường: mỗi bên nhận 8000 sát thương (thử hoà).
  { id: 'r-both-burn', name: 'r-both-burn', kind: 'spell', subtype: 'normal', tags: [],
    effects: [{ type: 'activate', actions: [{ type: 'damage', amount: 8000, side: 'both' }] }] },
  // Phép thường: bỏ 1 lá trên tay (không nói "ngẫu nhiên" → người chơi chọn).
  { id: 'r-discard', name: 'r-discard', kind: 'spell', subtype: 'normal', tags: [],
    effects: [{ type: 'activate', actions: [{ type: 'discard', count: 1, side: 'self' }] }] },
  // Quái hiệu ứng Ignition: bốc 1.
  m('r-ignition', 4, 1000, 1000, { monsterType: 'effect', effects: [{ type: 'ignition', actions: [{ type: 'draw', amount: 1, side: 'self' }] }] }),
  // Quick effect tăng ATK của chính nó (dùng được ở Damage Step trước khi tính sát thương).
  m('r-quick-atk', 4, 1000, 1000, { monsterType: 'effect', effects: [{ type: 'quick', speed: 2,
    actions: [{ type: 'changeStat', stat: 'atk', amount: 1000, duration: 'turn', target: { select: 'self' } }] }] }),
  // Trigger "khi quái đối thủ tấn công" của bẫy duy trì? Không; dùng Phép Duy trì có trigger khi Standby của mình.
  { id: 'r-standby', name: 'r-standby', kind: 'spell', subtype: 'continuous', tags: [],
    effects: [{ type: 'activate' }, { type: 'trigger', timing: 'if', when: { event: 'standby', by: 'self' },
      actions: [{ type: 'heal', amount: 100, side: 'self' }] }] },
];

export const DB = [...CARDS, ...RULE_CARDS];

/** Kho đủ 14 quái thường khác tên để dựng Main Deck 42 lá cho createGame. */
export const FILLERS: CardDef[] = Array.from({ length: 14 }, (_, i) => m(`f${i}`, 4, 1000, 1000));
export const fillerDeck = () => ({ main: FILLERS.flatMap(c => [c.id, c.id, c.id]), extra: [] as string[] });
