import { defOf } from './effects/filter';
import type { CardDef, MonsterType, SpecialSummonMethod, SummonLimit, Zone } from '../cards/schema';
import { effectAt } from './pendulum';
import type { GameState, PlayerId } from './types';

export interface SpecialSummonFact {
  method: SpecialSummonMethod;
  from?: Zone;
  monsterType?: MonsterType;
  tags: readonly string[];
}

function blocked(rule: SummonLimit, fact: SpecialSummonFact): boolean {
  if (rule.from && fact.from !== rule.from) return false;
  if (rule.method && fact.method !== rule.method) return false;
  const allowed = rule.except;
  return !allowed || (!!allowed.monsterType && allowed.monsterType !== fact.monsterType)
    || (!!allowed.tag && !fact.tags.includes(allowed.tag));
}

export function canSpecialSummon(s: GameState, p: PlayerId, def: CardDef, method: SpecialSummonMethod, from?: Zone): boolean {
  const fact = { method, from, monsterType: def.monsterType, tags: def.tags };
  if (from === 'gy' && (s.players[p].graveLockedUntil ?? -1) >= s.turn) return false;
  if (s.players[p].summonLimits?.some(rule => blocked(rule, fact))) return false;
  return !s.chain.some(link => {
    if (link.controller !== p || link.negated || !s.cards[link.uid]) return false;
    const source = s.cards[link.uid];
    const rule = effectAt(source.tokenDef ?? s.db[source.defId], link.effectIndex)?.summonLimit;
    return !!rule && blocked(rule, fact);
  });
}

export function violatesSummonLimit(s: GameState, p: PlayerId, rule: SummonLimit): boolean {
  return s.players[p].specialSummonFacts?.some(fact => blocked(rule, fact)) ?? false;
}

export function registerSpecialSummon(
  s: GameState, p: PlayerId, summoned: { uid: number; method: SpecialSummonMethod; from?: Zone }[],
): void {
  if (!summoned.length) return;
  const pl = s.players[p];
  pl.specialSummonsThisTurn++;
  const ledger = pl.specialSummonFacts ??= [];
  for (const { uid, method, from } of summoned) {
    const def = defOf(s, uid);
    s.cards[uid].specialSummonedTurn = s.turn;
    ledger.push({ method, from, monsterType: def.monsterType, tags: def.tags });
  }
}
