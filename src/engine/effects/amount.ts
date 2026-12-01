import type { Amount } from '../../cards/schema';
import type { GameState, PlayerId } from '../types';
import type { EffectCtx } from './actions';
import { defOf } from './filter';

/** Tính amount từ phía p. side: 'opponent' đếm bên đối thủ của p. */
export function evalAmount(s: GameState, p: PlayerId, a: Amount, ctx: EffectCtx): number {
  if (typeof a === 'number') return a;
  const pl = s.players[a.side === 'opponent' ? 1 - p : p];
  let n: number;
  switch (a.per) {
    case 'cardsInHand': n = pl.hand.length; break;
    case 'monstersOnMyField': n = pl.mmz.filter(u => u !== null).length; break;
    case 'cardsInMyGY': n = pl.gy.length; break;
    case 'counters': n = s.cards[ctx.source]?.counters ?? 0; break;
    case 'targetAtk': {
      const t = ctx.targets[0] ?? ctx.eventCard;
      // shortcut: ATK gốc; đổi sang currentAtk khi có Task 9.
      n = t !== undefined && s.cards[t] ? defOf(s, t).atk ?? 0 : 0;
      break;
    }
  }
  const v = n * a.value;
  return a.half ? Math.ceil(v / 2) : v; // làm tròn lên như luật gốc
}
