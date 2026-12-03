import type { CardDef } from '../cards/schema';
import { defOf, matches } from './effects/filter';
import type { GameEvent, GameState } from './types';
import { moveCard } from './zones';

/** Số sao của quái; quái Xyz (có rank) và Link không có sao nên mọi điều kiện theo sao bỏ qua chúng. */
export const levelOf = (def: CardDef): number | null =>
  def.monsterType === 'xyz' || def.monsterType === 'link' ? null : def.level ?? null;

/** Quái Xyz đang giữ lá uid làm nguyên liệu, nếu có. */
export const hostOf = (s: GameState, uid: number): number | undefined =>
  Object.values(s.cards).find(h => h.overlay.includes(uid))?.uid;

/** Gắn các lá làm nguyên liệu dưới quái Xyz. Lá là quái Xyz có nguyên liệu (xyzAlt) thì nguyên liệu của nó chuyển theo. */
export function attach(s: GameState, xyzUid: number, uids: number[]): GameEvent[] {
  const host = s.cards[xyzUid];
  const events: GameEvent[] = [];
  for (const u of uids) {
    if (u === xyzUid || !s.cards[u]) continue;
    const inherited = s.cards[u].overlay;
    s.cards[u].overlay = []; // gỡ trước để moveCard không gửi chúng vào mộ khi lá u rời sân
    events.push(...moveCard(s, u, 'overlay'));
    if (!s.cards[u]) continue; // token rời sân thì biến mất
    host.overlay.push(u, ...inherited);
  }
  return events;
}

/** Tháo nguyên liệu khỏi quái Xyz: vào mộ, phát detached (card = nguyên liệu, host = quái Xyz) rồi sentToGrave. */
export function detach(s: GameState, xyzUid: number, uids: number[]): GameEvent[] {
  const events: GameEvent[] = [];
  for (const u of uids) {
    if (!s.cards[xyzUid]?.overlay.includes(u)) continue;
    const owner = s.cards[u].owner;
    const toHand = defOf(s, u).detachedToHand;
    events.push({ type: 'detached', player: owner, card: u, host: xyzUid, from: 'overlay' });
    events.push(...moveCard(s, u, toHand && matches(s, owner, xyzUid, toHand, u) ? 'hand' : 'gy'));
  }
  return events;
}
