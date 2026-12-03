import type { Condition } from '../../cards/schema';
import type { GameState, PlayerId } from '../types';
import { matches } from './filter';
import { counterHolders, counterTotal } from './counters';

const count = (s: GameState, p: PlayerId, f: Parameters<typeof matches>[3], sourceUid: number) =>
  Object.values(s.cards).filter(c => matches(s, p, c.uid, f, sourceUid)).length;

/** Mọi trường trong condition phải cùng đúng (AND). Không có condition thì đúng. roll: kết quả coinFlip/dieRoll gần nhất. */
export function evalCondition(s: GameState, p: PlayerId, c: Condition | undefined, sourceUid: number, roll?: number): boolean {
  if (!c) return true;
  const me = s.players[p], opp = s.players[1 - p];
  if (c.lpLowerThanOpponent && !(me.lp < opp.lp)) return false;
  if (c.lpAtMostHalfOpponent && !(me.lp * 2 <= opp.lp)) return false;
  if (c.lpDiffAtLeast !== undefined && Math.abs(me.lp - opp.lp) < c.lpDiffAtLeast) return false;
  if (c.control) {
    const n = count(s, p, c.control.filter, sourceUid);
    if (n < c.control.min || n > (c.control.max ?? Infinity)) return false;
  }
  if (c.controlNone && count(s, p, c.controlNone, sourceUid) !== 0) return false;
  if (c.overlayAtLeast !== undefined && (s.cards[sourceUid]?.overlay.length ?? 0) < c.overlayAtLeast) return false;
  if (c.gyCount && count(s, p, { zone: 'gy', ...c.gyCount.filter }, sourceUid) < c.gyCount.min) return false;
  if (c.handHasAll && !c.handHasAll.every(id => me.hand.some(u => s.cards[u].defId === id))) return false;
  if (c.oppActivationsThisTurnAtLeast !== undefined && opp.activationsThisTurn < c.oppActivationsThisTurnAtLeast) return false;
  if (c.summonsThisTurnAtLeast) {
    const { side, n } = c.summonsThisTurnAtLeast;
    if ((side === 'self' ? me : opp).specialSummonsThisTurn < n) return false;
  }
  if (c.roll && (roll === undefined || !c.roll.includes(roll))) return false;
  if (c.turnPlayer !== undefined && (s.turnPlayer === p) !== (c.turnPlayer === 'self')) return false;
  if (c.phase !== undefined && s.phase !== c.phase) return false;
  if (c.minCounters) {
    const { name, min, filter } = c.minCounters;
    if (counterTotal(counterHolders(s, p, sourceUid, { select: 'all', filter }), name) < min) return false;
  }
  // Nguyên liệu đã rời sân (mộ, Extra Deck, overlay): xét tại vùng hiện tại của nó nếu filter không chỉ định vùng.
  if (c.materialsInclude && !(s.cards[sourceUid]?.summonMaterials ?? []).some(u => s.cards[u] && matches(s, p, u, { zone: s.cards[u].zone, ...c.materialsInclude })))
    return false;
  return true;
}
