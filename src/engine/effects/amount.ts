import type { Amount } from '../../cards/schema';
import { currentAtk } from '../continuous';
import type { GameState, PlayerId } from '../types';
import { monstersOf } from '../zones';
import type { EffectCtx } from './actions';
import { currentName, defOf, hasTag, matches, materialGroups } from './filter';
import { counterHolders, countersOn, counterTotal } from './counters';

/** Tính amount từ phía p. side: 'opponent' đếm bên đối thủ của p. */
export function evalAmount(s: GameState, p: PlayerId, a: Amount, ctx: EffectCtx): number {
  if (typeof a === 'number') return a;
  const side = (a.side === 'opponent' ? 1 - p : p) as PlayerId;
  const pl = s.players[side];
  let n: number;
  switch (a.per) {
    case 'eventAmount': n = a.battleDeclarations ? pl.battleDeclarations ?? 0 : ctx.eventAmount ?? 0; break;
    case 'cardsInHand': n = pl.hand.length; break;
    case 'monstersOnMyField': n = monstersOf(s, side).length; break;
    case 'cardsInMyGY': n = pl.gy.length; break;
    case 'counters': n = countersOn(s.cards[ctx.source], a.counter); break;
    case 'countersOnMyField': n = counterTotal(counterHolders(s, side, ctx.source, { select: 'all' }), a.counter); break;
    case 'playerCounters': n = s.players[side].playerCounters?.[a.counter ?? '']?.count ?? 0; break;
    case 'overlayCount': n = s.cards[ctx.source]?.overlay.length ?? 0; break;
    case 'targetOverlayCount': n = s.cards[ctx.targets[0] ?? ctx.eventCard ?? -1]?.overlay.length ?? 0; break;
    case 'previousCounterSpend': n = (a.anyPriorCounterSpend ? s.resolving?.spentByAction : s.resolving?.previousActionEvents)
      ?.filter(e => e.type === 'counterSpent' && (a.counter === undefined || e.counter === a.counter))
      .reduce((sum, e) => sum + (e.amount ?? 0), 0) ?? 0; break;
    case 'attackerAtk': n = s.attack && s.cards[s.attack.attacker] ? currentAtk(s, s.attack.attacker) : 0; break;
    case 'summonMaterials': {
      const card = s.cards[ctx.source];
      if (a.materialStandbys || a.materialCounter) {
        n = a.materialStandbys ? card?.summonMaterialStandbys ?? 0 : card?.summonMaterialCounters?.[a.materialCounter!] ?? 0;
        break;
      }
      const materials = s.cards[ctx.source]?.summonMaterials ?? [];
      n = a.filter ? materials.filter(uid => s.cards[uid] && matches(s, p, uid, { zone: s.cards[uid].zone, ...a.filter }, ctx.source)).length
        : materials.length;
      break;
    }
    case 'eventCards': n = (ctx.eventCards ?? []).filter(u => matches(s, p, u, a.filter ?? {}, ctx.source)).length; break;
    case 'previousEventCards': {
      const events = s.resolving?.previousActionEvents ?? [];
      if (a.previousEventTotal) {
        n = events.filter(event => event.type === a.event).reduce((sum, event) => sum + (event.amount ?? 0), 0);
        break;
      }
      const cards = new Set(events.filter(e => e.type === a.event).flatMap(e => e.cards ?? (e.card === undefined ? [] : [e.card])));
      n = [...cards].filter(u => matches(s, p, u, a.filter ?? {}, ctx.source)).length;
      break;
    }
    case 'matchingCards': {
      const cards = Object.values(s.cards).filter(c => matches(s, p, c.uid, a.filter ?? {}, ctx.source));
      n = a.distinctTagsFrom ? a.distinctTagsFrom.filter(tag => cards.some(c => hasTag(s, c.uid, tag))).length
        : a.distinctGroups ? materialGroups(s, cards.map(c => c.uid)).size
        : a.distinctNames ? new Set(cards.map(c => currentName(s, c.uid))).size : cards.length;
      break;
    }
    case 'targetAtk': {
      if (a.chosenAtk && ctx.targets.length) {
        const values = ctx.targets.filter((u, i) => s.cards[u]?.moveSeq === ctx.targetSeqs[i]).map(u => currentAtk(s, u));
        n = values.length ? (a.chosenAtk === 'lowest' ? Math.min(...values) : Math.max(...values)) : 0;
        break;
      }
      const t = ctx.targets[0] ?? ctx.eventCard;
      n = t !== undefined && s.cards[t] ? currentAtk(s, t) : 0;
      if (a.battleAtkGap && t !== undefined) {
        const battle = s.attack;
        const other = battle?.attacker === t ? battle.target : battle?.target === t ? battle.attacker : null;
        n = other !== null && s.cards[other] ? Math.max(0, currentAtk(s, other) - n) : 0;
      }
      break;
    }
    case 'printedTargetAtk': {
      const target = ctx.targets[0] ?? ctx.eventCard;
      n = target !== undefined && s.cards[target] ? defOf(s, target).atk ?? 0 : 0;
      break;
    }
  }
  const v = (a.groupSize === undefined ? n : Math.floor(n / a.groupSize)) * a.value + (a.offset ?? 0);
  return Math.max(a.min ?? -Infinity, Math.min(a.max ?? Infinity, a.half ? Math.ceil(v / 2) : v));
}
