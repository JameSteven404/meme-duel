import type { ActionDef, TargetSpec } from '../../cards/schema';
import { hasStatic } from '../continuous';
import type { CardInst, GameState, PlayerId } from '../types';
import { defOf, isNegated, matches } from './filter';

const isHolder = (c: CardInst) => c.faceUp && ['mmz', 'emz', 'stz', 'field'].includes(c.zone);

export function countersOn(c: CardInst | undefined, name?: string): number {
  if (name === undefined) return c?.counters ?? 0;
  const counts = c?.namedCounters;
  return counts && Object.hasOwn(counts, name) ? counts[name] : 0;
}

export function setCounters(c: CardInst, value: number, name?: string): void {
  if (name === undefined) c.counters = value;
  else (c.namedCounters ??= {})[name] = value;
}

export function counterHolders(s: GameState, p: PlayerId, source: number, target?: TargetSpec, controller = p, counter?: string): CardInst[] {
  const cards = target?.select === 'all' ? Object.values(s.cards) : [s.cards[source]];
  return cards.filter(c => c && c.controller === controller
    && (counter === 'c4' ? ['mmz', 'emz', 'stz', 'field'].includes(c.zone) : isHolder(c))
    && matches(s, p, c.uid, target?.filter ?? {}, source));
}

export function counterTotal(cards: CardInst[], name?: string): number {
  return cards.reduce((sum, c) => sum + countersOn(c, name), 0);
}

export function canPayCounters(s: GameState, p: PlayerId, source: number, action: ActionDef): boolean {
  const controller = action.side === 'opponent' ? (1 - p) as PlayerId : p;
  return counterTotal(counterHolders(s, p, source, action.target, controller, action.counter), action.counter) >= (action.count ?? 1);
}

export function removeCounters(s: GameState, p: PlayerId, source: number, action: ActionDef,
  controller = action.side === 'opponent' ? (1 - p) as PlayerId : p): number {
  const cards = counterHolders(s, p, source, action.target, controller, action.counter);
  const total = counterTotal(cards, action.counter);
  const count = action.allCounters ? total : action.count ?? 1;
  if (count === 0 || total < count) return 0;
  let remaining = count;
  if (action.counter) {
    const spent = (s.players[p].countersSpent ??= {});
    const old = Object.hasOwn(spent, action.counter) ? spent[action.counter] : 0;
    spent[action.counter] = old + remaining;
  }
  for (const c of cards) {
    const before = countersOn(c, action.counter);
    const paid = Math.min(remaining, before);
    if (paid) setCounters(c, before - paid, action.counter);
    remaining -= paid;
    if (!remaining) break;
  }
  return count;
}

export function replaceDestruction(s: GameState, uid: number, cause: 'effect' | 'battle' = 'effect'): boolean {
  const c = s.cards[uid];
  if (c.destructionShield) {
    delete c.destructionShield;
    return true;
  }
  if (c.destructionPreventedTurn !== s.turn && (cause === 'effect' || !defOf(s, uid).effectDestructionOnly)
    && hasStatic(s, uid, 'cannotBeDestroyedOncePerTurn')) {
    c.destructionPreventedTurn = s.turn;
    return true;
  }
  const rule = defOf(s, uid).destructionCounter ?? (countersOn(c, 'mang') > 0 ? { name: 'mang' } : undefined);
  if (!rule || !isHolder(c) || isNegated(s, uid)) return false;
  if (rule.oncePerTurn && c.destructionCounterTurn === s.turn) return false;
  const n = countersOn(c, rule.name);
  if (n === 0) return false;
  setCounters(c, n - 1, rule.name);
  c.destructionCounterTurn = s.turn;
  s.log.push(`${defOf(s, uid).name} bỏ 1 counter ${rule.name} thay cho việc bị phá.`);
  return true;
}
