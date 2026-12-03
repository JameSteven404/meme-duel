import type { Condition } from '../../cards/schema';
import type { GameState, PlayerId } from '../types';
import { willTakeBattleDamage } from '../battle';
import { effectUseKey } from '../activate';
import { canPayLp, currentAtk, currentDef } from '../continuous';
import { lethalDirectAttack } from '../damage';
import { monstersOf, openMmz } from '../zones';
import { currentName, defOf, matches, materialGroups } from './filter';
import { counterHolders, counterTotal } from './counters';

const comparingAtk = new Set<number>();

const count = (s: GameState, p: PlayerId, f: Parameters<typeof matches>[3], sourceUid: number) =>
  Object.values(s.cards).filter(c => matches(s, p, c.uid, f, sourceUid)).length;

/** Mọi trường trong condition phải cùng đúng (AND). Không có condition thì đúng. roll: kết quả coinFlip/dieRoll gần nhất. */
export function evalCondition(s: GameState, p: PlayerId, c: Condition | undefined, sourceUid: number, roll?: number, eventCards?: number[]): boolean {
  if (!c) return true;
  const me = s.players[p], opp = s.players[1 - p];
  if (c.inDamageCalculation && s.damageStep !== 'calc') return false;
  if (c.inDamageStep && !s.damageStep) return false;
  if (c.chainLinksAtLeast !== undefined && s.chain.length < c.chainLinksAtLeast) return false;
  if (c.lastChainLink && s.resolving?.chainRecord?.links !== s.chain.length) return false;
  if (c.respondedTarget && !s.chain.at(-2)?.targets.some(uid => matches(s, p, uid, c.respondedTarget!, sourceUid))) return false;
  if (c.takingBattleDamage && (s.damageStep !== 'beforeCalc' || !willTakeBattleDamage(s, p))) return false;
  if (c.sourceEquipped && (s.cards[sourceUid]?.equippedTo == null || s.cards[sourceUid].zone !== 'stz')) return false;
  if (c.fieldSinceBeforeTurn && (!s.cards[sourceUid] || (s.cards[sourceUid].summonedTurn ?? -1) >= s.turn)) return false;
  if (c.battleStart && (s.phase !== 'battle' || s.battleStep !== 'start' || s.attack)) return false;
  if (c.battleOpen && (s.phase !== 'battle' || s.attack || s.battleStep === 'end')) return false;
  if (c.noAttacksThisTurn && me.battleDeclarations) return false;
  if (c.opponentNoAttacksThisTurn && opp.battleDeclarations) return false;
  if (c.opponentAttackNumber !== undefined && (opp.battleDeclarations ?? 0) !== c.opponentAttackNumber) return false;
  if (c.enteredBattlePhaseThisTurn !== undefined && !!s.visitedBattlePhase !== c.enteredBattlePhaseThisTurn) return false;
  if (c.sourceAttackedThisTurn !== undefined && (s.cards[sourceUid]?.lastAttackTurn === s.turn) !== c.sourceAttackedThisTurn) return false;
  if ((c.gankedThisTurn || c.attackedAfterGank) && s.cards[sourceUid]?.gankedTurn !== s.turn) return false;
  if (c.attackedAfterGank && s.cards[sourceUid].attacksThisTurn === 0) return false;
  if (c.battleKills) {
    const { tag, min, max } = c.battleKills;
    const n = me.battleKills && Object.hasOwn(me.battleKills, tag) ? me.battleKills[tag] : 0;
    if (n < min || n > (max ?? Infinity)) return false;
  }
  if (c.activatedCardThisTurn && !me.activatedCardsThisTurn?.includes(c.activatedCardThisTurn)) return false;
  if (c.activatedCardThisDuel) {
    const { id, value } = c.activatedCardThisDuel;
    if (!!me.activatedCardsThisDuel?.includes(id) !== (value ?? true)) return false;
  }
  if (c.lowerAtkThanOtherMonster) {
    if (comparingAtk.has(sourceUid)) return false;
    comparingAtk.add(sourceUid);
    try {
      const atk = currentAtk(s, sourceUid);
      if (!monstersOf(s, p).some(uid => uid !== sourceUid && s.cards[uid].faceUp && currentAtk(s, uid) > atk)) return false;
    } finally { comparingAtk.delete(sourceUid); }
  }
  if (c.activatedTagThisTurn && !me.activatedTagsThisTurn?.includes(c.activatedTagThisTurn)) return false;
  if (c.trapTagResolvedThisTurn && !me.resolvedTrapTags?.includes(c.trapTagResolvedThisTurn)) return false;
  if (c.ownAtkAboveDef && currentAtk(s, sourceUid) <= currentDef(s, sourceUid)) return false;
  if (c.previousFusionGroups !== undefined) {
    const host = s.resolving?.previousActionEvents?.find(e => e.type === 'fusionSummoned')?.card;
    if (host === undefined || materialGroups(s, s.cards[host]?.summonMaterials ?? []).size < c.previousFusionGroups) return false;
  }
  if (c.revivalDue && (s.cards[sourceUid]?.zone !== 'gy' || s.cards[sourceUid].revivalTurn !== s.turn)) return false;
  if (c.deckCountAtLeast !== undefined && me.deck.length < c.deckCountAtLeast) return false;
  if (c.freeSpellTrapZones !== undefined && me.stz.filter(uid => uid === null).length < c.freeSpellTrapZones) return false;
  if (c.freeMonsterZones !== undefined && openMmz(s, p).length < c.freeMonsterZones) return false;
  if (c.usedOwnEffectThisTurn !== undefined) {
    const eff = defOf(s, sourceUid).effects[c.usedOwnEffectThisTurn];
    if (!eff || !me.usedOnce.includes(effectUseKey(s, sourceUid, c.usedOwnEffectThisTurn, eff))) return false;
  }
  if (c.previousEventCard) {
    const previous = c.previousEventCard;
    if (!s.resolving?.previousActionEvents?.some(e => e.type === previous.event && e.card !== undefined
      && matches(s, p, e.card, previous.filter, sourceUid))) return false;
  }
  if (c.lpLostThisTurn && ((c.lpLostThisTurn.side === 'self' ? me : opp).lpLostThisTurn ?? 0) < c.lpLostThisTurn.min) return false;
  if (c.previousDamageTakenAtLeast !== undefined && (me.previousDamageTaken ?? 0) < c.previousDamageTakenAtLeast) return false;
  if (c.noAttackLastOwnTurn && me.lastOwnTurnAttackCount !== 0) return false;
  if (c.previousTurnLostLp !== undefined && (me.lastLpLossTurn === s.turn - 1) !== c.previousTurnLostLp) return false;
  if (c.lethalDirectAttack && !lethalDirectAttack(s, p)) return false;
  if (c.battleDamageTaken && ((c.battleDamageTaken.side === 'self' ? me : opp).battleDamageTakenThisTurn ?? 0)
    < c.battleDamageTaken.min) return false;
  if (c.opponentDealtBattleDamageThisTurn !== undefined
    && (opp.lastBattleDamageDealtTurn === s.turn) !== c.opponentDealtBattleDamageThisTurn) return false;
  if (c.normalSummonedThisTurn && !me.normalSummonedThisTurn) return false;
  if (c.opponentHasMoreMonsters && monstersOf(s, p).length >= monstersOf(s, (1 - p) as PlayerId).length) return false;
  if (c.attackNumber !== undefined && (s.attack?.attacker !== sourceUid || s.cards[sourceUid]?.attacksThisTurn !== c.attackNumber)) return false;
  if (c.lpLowerThanOpponent && !(me.lp < opp.lp)) return false;
  if (c.lpHigherThanOpponent && me.lp <= opp.lp) return false;
  if (c.lpAtLeastOpponent && me.lp < opp.lp) return false;
  if (c.lpAtMost !== undefined && me.lp > c.lpAtMost) return false;
  if (c.distinctOverlayNamesAtLeast !== undefined && new Set((s.cards[sourceUid]?.overlay ?? [])
    .filter(uid => !!s.cards[uid]).map(uid => currentName(s, uid))).size < c.distinctOverlayNamesAtLeast) return false;
  if (c.opponentCanPayLp !== undefined && !canPayLp(s, (1 - p) as PlayerId, c.opponentCanPayLp)) return false;
  if (c.opponentLpAtMost !== undefined && opp.lp > c.opponentLpAtMost) return false;
  if (c.lpAtMostHalfOpponent && !(me.lp * 2 <= opp.lp)) return false;
  if (c.lpDiffAtLeast !== undefined && Math.abs(me.lp - opp.lp) < c.lpDiffAtLeast) return false;
  if (c.control) {
    const n = c.control.distinctNames
      ? new Set(Object.values(s.cards).filter(x => matches(s, p, x.uid, c.control!.filter, sourceUid)).map(x => currentName(s, x.uid))).size
      : count(s, p, c.control.filter, sourceUid);
    if (n < c.control.min || n > (c.control.max ?? Infinity)) return false;
  }
  if (c.controlNone && count(s, p, c.controlNone, sourceUid) !== 0) return false;
  if (c.turnsSinceSummon !== undefined) {
    const turn = s.cards[sourceUid]?.summonedTurn;
    if (turn == null || s.turn - turn !== c.turnsSinceSummon) return false;
  }
  if (c.turnsSinceActivation !== undefined) {
    const turn = s.cards[sourceUid]?.activatedTurn;
    if (turn === undefined || s.turn - turn !== c.turnsSinceActivation) return false;
  }
  if (c.ownTurnsSinceSet !== undefined) {
    const set = s.cards[sourceUid]?.setTurn;
    if (set == null) return false;
    const elapsed = s.turn - set;
    const ownTurns = Math.floor(elapsed / 2) + Number(elapsed % 2 === 1 && s.turnPlayer === p);
    if (ownTurns < c.ownTurnsSinceSet) return false;
  }
  if (c.allOf && !c.allOf.every(part => evalCondition(s, p, part, sourceUid, roll, eventCards))) return false;
  if (c.anyOf && !c.anyOf.some(part => evalCondition(s, p, part, sourceUid, roll, eventCards))) return false;
  if (c.countersSpent) {
    const { name, min, max } = c.countersSpent;
    const spent = me.countersSpent;
    const total = spent && Object.hasOwn(spent, name) ? spent[name] : 0;
    if (total < (min ?? 0) || total > (max ?? Infinity)) return false;
  }
  if (c.overlayAtLeast !== undefined && (s.cards[sourceUid]?.overlay.length ?? 0) < c.overlayAtLeast) return false;
  if (c.gyCount && count(s, p, { zone: 'gy', ...c.gyCount.filter }, sourceUid) < c.gyCount.min) return false;
  if (c.handHasAll && !c.handHasAll.every(id => me.hand.some(u => s.cards[u].defId === id))) return false;
  if (c.oppActivationsThisTurnAtLeast !== undefined && opp.activationsThisTurn < c.oppActivationsThisTurnAtLeast) return false;
  if (c.oppActivationsThisTurnExactly !== undefined && opp.activationsThisTurn !== c.oppActivationsThisTurnExactly) return false;
  if (c.summonsThisTurnAtLeast) {
    const { side, n, monsters } = c.summonsThisTurnAtLeast;
    const player = side === 'self' ? me : opp;
    if ((monsters ? player.specialSummonFacts?.length ?? 0 : player.specialSummonsThisTurn) < n) return false;
  }
  if (c.roll && (roll === undefined || !c.roll.includes(roll))) return false;
  if (c.turnPlayer !== undefined && (s.turnPlayer === p) !== (c.turnPlayer === 'self')) return false;
  if (c.phase !== undefined && s.phase !== c.phase) return false;
  if (c.minCounters) {
    const { name, min, max, filter } = c.minCounters;
    const n = counterTotal(counterHolders(s, p, sourceUid, { select: 'all', filter }), name);
    if (n < min || n > (max ?? Infinity)) return false;
  }
  if (c.eventCardCount) {
    const n = eventCards?.length ?? 0;
    if (n < c.eventCardCount.min || n > (c.eventCardCount.max ?? Infinity)) return false;
  }
  // Nguyên liệu đã rời sân (mộ, Extra Deck, overlay): xét tại vùng hiện tại của nó nếu filter không chỉ định vùng.
  if (c.materialsInclude && !(s.cards[sourceUid]?.summonMaterials ?? []).some(u => s.cards[u] && matches(s, p, u, { zone: s.cards[u].zone, ...c.materialsInclude })))
    return false;
  return true;
}
