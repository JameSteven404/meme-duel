import type { ActionDef, CardDef, PhaseDelay } from '../../cards/schema';
import { runSpellCopy } from '../spellCopy';
import { counterKinds, expireCard } from '../timedCards';
import { respondToLink } from '../responseLinks';
import { runEffectTribute } from '../summon';
import { beginEffectBattle, endAttack, redirectAttack } from '../battle';
import { resolveChain } from '../chain';
import { applyIdentity } from '../identity';
import { canEquipStand, equipStand, equippedStand } from '../standUnion';
import { detonate } from '../c4';
import { destructionPrevention, destructionDestination, moveDestroyed } from '../destruction';
import { effectLpFrozen, gainEffectLp, payEffectLp, resolveDamage } from '../damage';
import { hasDestructionOffer, tryDestructionOffer, tryDestructionSubstitute, tryParallelStandReplacement } from '../substitution';
import { collectAtkChangeTriggers, collectCoinHeads, collectLpLossTriggers, watchesAtkChange } from '../triggers';
import { canUseMaterial, restrictMaterials } from '../materials';
import { canBanish, canPayLp, currentAtk, currentDef, currentLevel, handProtectedFromDiscard, hasStatic, isUnaffected, liveContinuous, originalStat, protectedFromOpponentAction, setStatValue, unclampedAtk } from '../continuous';
import { applyElement } from '../elements';
import { nextRandom, shuffle } from '../rng';
import { newCard } from '../setup';
import type { GameEvent, GameState, PlayerId, Zone } from '../types';
import { runFusion } from '../fusion';
import { attach, detach, hostOf, levelOf } from '../overlay';
import { extraZones, pointedCells } from '../link';
import { inPendulumZone, PENDULUM_ZONES } from '../pendulum';
import { runRitual } from '../ritual';
import { runXyzEffect } from '../xyz';
import { scrollDeck } from '../scroll';
import { inspectTop, revealCards } from '../cardReveals';
import { canSpecialSummon, registerSpecialSummon } from '../summonLimits';
import { banishForReturn, returnBanished } from '../temporaryBanish';
import { checkWin } from '../win';
import { drawCards, eventOrigin, isExtraDeckMonster, monstersOf, moveCard, openMmz, setPlayerLp, turnFaceDown } from '../zones';
import { evalAmount } from './amount';
import { evalCondition } from './condition';
import { canPayCounters, counterHolders, countersOn, counterTotal, removeCounters, replaceDestruction, setCounters } from './counters';
import { canSummonByEffect, currentName, defOf, faceUpGroupOpen, hasTag, isNegated, kindOf, matches, resolutionOptions, targetCapacity } from './filter';

/**
 * Ngữ cảnh khi chạy một hiệu ứng.
 * - targets: mục tiêu chọn lúc kích hoạt; targetSeqs[i] = moveSeq của targets[i] lúc chọn (seqsOf).
 *   Lá đã đổi vùng từ lúc chọn (kể cả rời rồi quay lại) bị bỏ qua.
 * - chainIndex: vị trí (từ 0) của link đang resolve; `chainLink` trỏ tới link ngay dưới nó (chainIndex - 1).
 * - roll: kết quả coinFlip/dieRoll gần nhất, các action sau đọc qua condition.roll.
 */
export interface EffectCtx {
  source: number; controller: PlayerId; targets: number[]; eventCard?: number; eventCards?: number[]; eventHost?: number; eventAmount?: number;
  chainIndex?: number; isCost?: boolean;
  targetSeqs: number[]; roll?: number;
}

/** Chụp moveSeq của các mục tiêu lúc chọn; lưu vào ChainLink.targetSeqs. */
export const seqsOf = (s: GameState, uids: number[]): number[] => uids.map(u => s.cards[u]?.moveSeq ?? -1);

function scheduleAction(s: GameState, ctx: EffectCtx, delay: PhaseDelay, action: ActionDef): void {
  const ownTurn = s.turnPlayer === ctx.controller;
  const offset = delay === 'end' ? 0 : delay === 'nextEnd' ? 1
    : delay === 'standby' ? (s.phase === 'draw' ? 0 : 1)
      : delay === 'nextOwnStandby' ? (ownTurn ? 2 : 1) : (ownTurn ? 1 : 0);
  const phase = delay === 'nextOwnStandby' || delay === 'standby' ? 'standby' : 'end';
  const interval = delay === 'opponentEnd' || delay === 'nextOwnStandby' ? 2 : 1;
  const turn = s.turn + offset + interval * ((action.delayOccurrence ?? 1) - 1);
  const sourceSeq = action.whileSourceRemains ? s.cards[ctx.source]?.moveSeq : undefined;
  (s.delayedActions ??= []).push({ turn, phase, action, ctx, sourceSeq });
}

export function runDueActions(s: GameState, phase: 'end' | 'standby'): GameEvent[] {
  if (!s.delayedActions?.length) return [];
  const due = s.delayedActions.filter(entry => entry.turn === s.turn && entry.phase === phase);
  const events: GameEvent[] = [];
  for (const entry of due) {
    checkWin(s);
    if (s.winner !== null) break;
    const source = s.cards['link' in entry ? entry.link.uid : entry.ctx.source];
    const continuing = s.delayedResolution?.entry === entry;
    if (continuing || (('action' in entry || source) && (entry.sourceSeq === undefined
      || (source?.faceUp && FIELD.includes(source.zone) && source.moveSeq === entry.sourceSeq)))) {
      const progress = (s.delayedResolution ??= { entry, pick: {}, events: [] });
      if ('link' in entry) {
        if (!s.resolving) s.chain.push(entry.link);
        events.push(...resolveChain(s, true));
        if (s.prompt) return events;
      } else {
        progress.events.push(...runAction(s, entry.ctx, entry.action));
        if (s.prompt) return events;
        events.push(...progress.events);
      }
      delete s.delayedResolution;
    }
    s.delayedActions = s.delayedActions.filter(queued => queued !== entry);
  }
  if (!s.delayedActions.length) delete s.delayedActions;
  return events;
}

const who = (p: PlayerId) => `Người chơi ${p + 1}`;
const FIELD: Zone[] = ['mmz', 'stz', 'field', 'emz'];

function sides(ctx: EffectCtx, side: ActionDef['side'], dflt: 'self' | 'opponent'): PlayerId[] {
  const sd = side ?? dflt;
  const opp = (1 - ctx.controller) as PlayerId;
  return sd === 'both' ? [0, 1] : sd === 'self' ? [ctx.controller] : [opp];
}

function resolveTargets(s: GameState, ctx: EffectCtx, a: ActionDef): number[] {
  const spec = a.target;
  if (a.usePriorMovedCard) return (s.resolving?.previousActionEvents ?? []).flatMap(event =>
    event.type === a.usePriorMovedCard && event.card !== undefined && s.cards[event.card]
      && matches(s, ctx.controller, event.card, spec?.filter ?? {}, ctx.source) ? [event.card] : []);
  if (a.returnPriorBanished) return (s.resolving?.previousActionEvents ?? [])
    .flatMap(e => e.type === 'banished' && e.card !== undefined && s.cards[e.card]?.zone === 'banished' ? [e.card] : []);
  if (a.negatedBattleTargets) {
    const negated = s.resolving?.previousActionEvents?.find(e => e.type === 'attackNegated');
    return [negated?.card, negated?.battleOpponent].filter((uid): uid is number => uid !== undefined && !!s.cards[uid]);
  }
  const chosen = () => {
    const cards = ctx.targets.filter((u, i) => s.cards[u]?.moveSeq === ctx.targetSeqs[i]);
    if (!a.pickByAtk) return cards;
    if (cards.length !== 2 || cards.some(u => !['mmz', 'emz'].includes(s.cards[u].zone))) return [];
    const [first, second] = cards;
    const delta = currentAtk(s, first) - currentAtk(s, second);
    return delta === 0 ? [] : [(delta > 0) === (a.pickByAtk === 'higher') ? first : second];
  };
  if (!spec || spec.select === 'chosen') return chosen();
  switch (spec.select) {
    case 'self': return s.cards[ctx.source] && (!spec.filter || matches(s, ctx.controller, ctx.source, spec.filter, ctx.source)) ? [ctx.source] : [];
    case 'eventCard': return ctx.eventCard !== undefined && matches(s, ctx.controller, ctx.eventCard, spec.filter ?? {}, ctx.source) ? [ctx.eventCard] : [];
    case 'attacker': return s.attack && s.cards[s.attack.attacker] ? [s.attack.attacker] : [];
    case 'battleOpponent': {
      const attack = s.attack;
      if (!attack) return [];
      const card = ctx.eventCard ?? ctx.source;
      const other = attack.attacker === card ? attack.target : attack.target === card ? attack.attacker : null;
      return other !== null && s.cards[other] ? [other] : [];
    }
    case 'summonedWithMaterial': {
      const host = ctx.eventHost ?? (ctx.eventCard === undefined ? undefined : hostOf(s, ctx.eventCard));
      return host !== undefined && s.cards[host] && matches(s, ctx.controller, host, spec.filter ?? {}, ctx.source) ? [host] : [];
    }
    case 'chainLink': {
      const link = s.chain[(ctx.chainIndex ?? s.chain.length) - 1];
      return link && s.cards[link.uid] ? [link.uid] : [];
    }
    case 'chainLinkTargets': {
      const link = s.chain[(ctx.chainIndex ?? s.chain.length) - 1];
      return link?.targets.filter((u, i) => s.cards[u]?.moveSeq === link.targetSeqs[i]
        && matches(s, ctx.controller, u, spec.filter ?? {}, ctx.source)).slice(0, spec.count ?? Infinity) ?? [];
    }
    case 'all':
    case 'random': {
      const choices = a.eventGroupOnly ? ctx.eventCards ?? [] : Object.values(s.cards).map(c => c.uid);
      const pool = choices.filter(uid => matches(s, ctx.controller, uid, spec.filter ?? {}, ctx.source));
      if (spec.select === 'all') return pool;
      const progress = s.resolving ?? s.delayedResolution;
      if (progress?.pick?.randomTargets) return [...progress.pick.randomTargets];
      const out: number[] = [];
      const count = a.halfRandomPerSide ? Math.floor(pool.length / 2) : spec.count ?? 1;
      for (let k = 0; k < count && pool.length; k++) {
        const [r, n] = nextRandom(s.rng);
        s.rng = n;
        out.push(...pool.splice(Math.floor(r * pool.length), 1));
      }
      if (progress) (progress.pick ??= {}).randomTargets = [...out];
      return out;
    }
  }
}

function shuffleDeck(s: GameState, p: PlayerId): void {
  const [d, rng] = shuffle(s.players[p].deck, s.rng);
  s.players[p].deck = d;
  s.rng = rng;
}

/** Chạy một action. Sửa s tại chỗ, trả về event phát sinh. Action có condition sai thì không làm gì. */
export function runAction(s: GameState, ctx: EffectCtx, a: ActionDef): GameEvent[] {
  if (a.conditionCostEvent) {
    const { event, filter } = a.conditionCostEvent;
    if (!s.chain[ctx.chainIndex ?? -1]?.costEvents?.some(entry => entry.type === event && entry.card !== undefined
      && matches(s, ctx.controller, entry.card, filter, ctx.source))) return [];
  }
  if (a.respondedLink) return respondToLink(s, ctx, a.respondedLink);
  if (a.copyNormalSpell) return runSpellCopy(s, ctx);
  if (a.condition?.initialTarget && !ctx.targets.some(uid => matches(s, ctx.controller, uid, a.condition!.initialTarget!, ctx.source))) return [];
  if (a.condition && !evalCondition(s, ctx.controller, a.condition, ctx.source, ctx.roll, ctx.eventCards)) return [];
  const attachment = a.attachment;
  const pickedOnActivation = attachment || a.requiresChosen
    ? ctx.targets.find((u, i) => s.cards[u]?.moveSeq === ctx.targetSeqs[i]) : undefined;
  if (a.requiresChosen && pickedOnActivation === undefined) return [];
  const resolving = s.resolving;
  const destructionProgress = resolving ?? s.delayedResolution;
  const pick = destructionProgress?.pick;
  if (attachment?.host && pick?.attachmentHost === undefined) {
    if (!resolving) return [];
    const filter = attachment.host;
    const options = Object.values(s.cards).filter(c => matches(s, ctx.controller, c.uid, filter, ctx.source)
      && !isUnaffected(s, c.uid, ctx.source)).map(c => c.uid);
    if (options.length) s.prompt = { id: s.nextUid++, player: ctx.controller, kind: 'target', options,
      min: 1, max: 1, context: { attachmentHost: true } };
    return [];
  }
  const attachmentHost = attachment?.host ? pick?.attachmentHost : attachment?.fromSummoned
    ? resolving?.previousActionEvents?.find(e => e.type === 'xyzSummoned')?.card : pickedOnActivation;
  if (a.attachment && (attachmentHost === undefined || !['mmz', 'emz'].includes(s.cards[attachmentHost].zone)
    || !s.cards[attachmentHost].faceUp || defOf(s, attachmentHost).monsterType !== 'xyz'
    || isUnaffected(s, attachmentHost, ctx.source))) return [];
  const spec = a.target;
  if (a.type === 'placeInPendulumZone' && !PENDULUM_ZONES.some(i => s.players[ctx.controller].stz[i] === null)) return [];
  if (a.chooseOnResolve && spec?.select === 'chosen' && s.resolving && !ctx.isCost) {
    const targets = s.resolving.pick?.targets;
    if (targets === undefined) {
      const overlay = attachment?.fromTargetOverlay && pickedOnActivation !== undefined ? s.cards[pickedOnActivation].overlay : [];
      const reference = a.sameLevelAsChosen ? ctx.targets.find((u, i) => s.cards[u]?.moveSeq === ctx.targetSeqs[i]) : undefined;
      const bounce = a.matchReturnedLevel ? s.resolving.previousActionEvents?.find(e => e.type === 'addedToHand'
        && e.card !== undefined && e.amount !== undefined) : undefined;
      const level = bounce?.amount ?? (reference === undefined ? null : currentLevel(s, reference));
      const priorKind = a.differentKindFromPreviousEvent && s.resolving.previousActionEvents
        ?.find(event => event.type === a.differentKindFromPreviousEvent)?.card;
      const excludedKind = typeof priorKind === 'number' && s.cards[priorKind] ? defOf(s, priorKind).kind : undefined;
      const priorCard = a.lowerLevelThanPriorCard ? s.resolving.previousActionEvents
        ?.find(event => event.type === 'sentToGrave' && event.card !== undefined)?.card : undefined;
      const priorLevel = priorCard === undefined || !s.cards[priorCard] ? null : currentLevel(s, priorCard);
      const actionCards = a.choosePriorCardOptionally ? resolveTargets(s, ctx, a) : undefined;
      const eventLevel = a.levelAtMostEvent && ctx.eventCard !== undefined && s.cards[ctx.eventCard]
        ? ctx.eventAmount ?? currentLevel(s, ctx.eventCard) : null;
      const handLevels = a.sameLevelAsOpponentHand && new Set(s.players[1 - ctx.controller].hand
        .filter(uid => defOf(s, uid).kind === 'monster').map(uid => currentLevel(s, uid)).filter(level => level !== null));
      const options = resolutionOptions(s, ctx.controller, ctx.source, a, ctx.eventCards)
        .filter(u => (!actionCards || actionCards.includes(u))
          && (!a.lowerLevelThanPriorCard || (priorLevel !== null && (currentLevel(s, u) ?? Infinity) < priorLevel))
          && (!a.identity?.fromOther || u !== pickedOnActivation)
          && (!a.levelAtMostEvent || (eventLevel !== null && (currentLevel(s, u) ?? Infinity) <= eventLevel))
          && (!handLevels || handLevels.has(currentLevel(s, u) ?? -1))
          && (!a.differentKindFromPreviousEvent || (excludedKind && defOf(s, u).kind !== excludedKind))
          && (!attachment?.fromTargetOverlay || overlay.includes(u))
          && (!a.sameLevelAsChosen || (level !== null && currentLevel(s, u) === level))
          && (!a.matchReturnedLevel || (u !== bounce?.card && level !== null && currentLevel(s, u) === level)));
      const requested = spec.count ?? 1;
      const room = a.type === 'specialSummon' && options.every(u => s.cards[u].zone !== 'extra')
        ? openMmz(s, a.summonToOpponent ? (1 - ctx.controller) as PlayerId : ctx.controller).length : Infinity;
      const available = Math.min(room, targetCapacity(s, options, spec));
      const max = Math.min(requested, available);
      const min = spec.asManyAsPossible ? max : spec.min ?? requested;
      if (available && available >= min) {
        s.prompt = {
          id: s.nextUid++, player: a.chooser === 'opponent' ? (1 - ctx.controller) as PlayerId : ctx.controller, kind: 'target',
          options, min, max, context: spec.distinctNames || spec.sameLevel ? { distinctNames: spec.distinctNames, sameLevel: spec.sameLevel } : undefined,
        };
      }
      return [];
    }
    ctx = { ...ctx, targets, targetSeqs: seqsOf(s, targets) };
  }
  const amount = () => {
    const override = a.amountWhen && evalCondition(s, ctx.controller, a.amountWhen.condition, ctx.source, ctx.roll, ctx.eventCards);
    return evalAmount(s, ctx.controller, override ? a.amountWhen!.amount : a.amount ?? a.count ?? 1, ctx);
  };
  if (a.delay && !ctx.isCost) {
    const targets = resolveTargets(s, ctx, a);
    if (a.target && !targets.length) return [];
    scheduleAction(s, { ...ctx, targets, targetSeqs: seqsOf(s, targets), chainIndex: undefined }, a.delay, {
      ...a, delay: undefined, condition: a.dueCondition, chooseOnResolve: undefined,
      target: a.target ? { select: 'chosen' } : undefined,
      amount: a.snapshotAmount ? amount() : a.amount,
    });
    return [];
  }
  if (a.choosePriorCardOptionally && !ctx.targets.length) return [];
  if (a.requiresTarget && !resolveTargets(s, ctx, { type: a.type, target: { select: a.requiresTarget.select } })
    .some(uid => matches(s, ctx.controller, uid, a.requiresTarget!.filter, ctx.source) && !isUnaffected(s, uid, ctx.source))) return [];
  const untilTurn = a.duration === 'nextTurn' ? s.turn + 1
    : a.duration === 'nextOwnTurn' ? s.turn + (s.turnPlayer === ctx.controller ? 2 : 1)
    : a.duration === 'nextOpponentTurn' ? s.turn + (s.turnPlayer === ctx.controller ? 1 : 2)
      : a.duration === 'turn' || a.duration === 'battle' || a.duration === 'attack' ? s.turn : null;
  // Lá miễn nhiễm không chịu hiệu ứng; cost không phải hiệu ứng, còn negate nhắm vào link chứ không vào lá.
  const targets = resolveTargets(s, ctx, a).filter(u => (ctx.isCost || a.type === 'negate' || (!isUnaffected(s, u, ctx.source) && !protectedFromOpponentAction(s, u, ctx.controller, a.type)))
    && (!a.excludeChosen || !ctx.targets.includes(u)));
  const onField = targets.filter(u => FIELD.includes(s.cards[u].zone));
  if (a.requiresHigherOpponentChosen) {
    const ours = onField.find(uid => s.cards[uid].controller === ctx.controller);
    const theirs = onField.find(uid => s.cards[uid].controller !== ctx.controller);
    if (ours === undefined || theirs === undefined || currentAtk(s, theirs) <= currentAtk(s, ours)) return [];
  }
  if (s.cards[ctx.source] && defOf(s, ctx.source).id === 'rickroll') {
    const opponent = (1 - ctx.controller) as PlayerId;
    if (liveContinuous(s).some(({ src, eff }) => s.cards[src].controller === opponent && eff.ignoresNamedEffects === 'rickroll')) return [];
  }
  const events: GameEvent[] = [];

  switch (a.type) {
    case 'damage':
    case 'loseLP':
    case 'payLP': {
      if (a.exchangeLpThisTurn) { s.lpExchangeTurn = s.turn; break; }
      let n = amount();
      if (a.payOrDestroySelf && resolving) {
        if (canPayLp(s, ctx.controller, n) && pick?.upkeepChoice === undefined) {
          s.log.push('Chọn 1 trả ' + n + ' LP hoặc 2 phá lá trang bị.');
          s.prompt = { id: s.nextUid++, player: ctx.controller, kind: 'mode', options: [0, 1], min: 1, max: 1,
            context: { upkeepChoice: true } };
          return [];
        }
        if (pick?.upkeepChoice !== 0 || !canPayLp(s, ctx.controller, n))
          return runAction(s, ctx, { type: 'destroy', target: { select: 'self' } });
      }
      const source = s.cards[ctx.source];
      const cap = a.type === 'damage' ? a.damageCapFromSource : a.type === 'loseLP' ? a.lpLossCapFromSource : undefined;
      if (cap !== undefined && source) {
        const prior = source.cappedDamage?.turn === s.turn ? source.cappedDamage.amount : 0;
        n = Math.min(n, Math.max(0, cap - prior));
        source.cappedDamage = { turn: s.turn, amount: prior + n };
      }
      if (n <= 0) break; // 0 sát thương = không gây sát thương, không phát event
      const link = s.chain[ctx.chainIndex ?? -1];
      if (a.type === 'damage' && link?.healDamageFor !== undefined) {
        events.push(...gainEffectLp(s, link.healDamageFor, n));
        break;
      }
      for (const p of sides(ctx, a.side, a.type === 'damage' ? 'opponent' : 'self')) {
        if (a.type === 'damage') {
          const redirect = link?.redirectDamage;
          const recipient = redirect?.from === p ? redirect.to : p;
          events.push(...resolveDamage(s, recipient, n, 'effect', ctx.controller, ctx.source, false, a.side === 'both'));
        } else if (a.type === 'payLP' || !effectLpFrozen(s, p)) {
          const before = s.players[p].lp;
          if (a.type === 'payLP') events.push(...payEffectLp(s, p, n));
          else setPlayerLp(s, p, Math.max(0, before - n));
          collectLpLossTriggers(s, p, ctx.controller, before - s.players[p].lp, a.type === 'payLP' || !!ctx.isCost);
          s.log.push(`${who(p)} ${a.type === 'loseLP' ? 'mất' : 'trả'} ${n} LP.`);
        }
      }
      break;
    }
    case 'heal': {
      const n = amount();
      if (n <= 0) break;
      for (const p of sides(ctx, a.side, 'self')) events.push(...gainEffectLp(s, p, n));
      break;
    }
    case 'swapLP': {
      if (effectLpFrozen(s, 0) || effectLpFrozen(s, 1)) break;
      const first = s.players[0].lp, second = s.players[1].lp;
      setPlayerLp(s, 0, second);
      setPlayerLp(s, 1, first);
      if (first !== second) collectLpLossTriggers(s, first > second ? 0 : 1, ctx.controller, Math.abs(first - second), false);
      s.log.push('Hai bên đổi LP cho nhau.');
      break;
    }
    case 'blockAttacks':
      for (const p of sides(ctx, a.side, 'self')) s.players[p].attacksLockedTurn = s.turn;
      break;
    case 'blockTraps':
      if (a.lockMonsterBelowAtk) {
        const from = s.cards[ctx.source];
        if (from) s.players[1 - ctx.controller].lowerAtkActivationLock = {
          turn: s.turn, source: from.uid, seq: from.moveSeq, atk: currentAtk(s, from.uid),
        };
      } else if (a.lockManualPosition) for (const p of sides(ctx, a.side, 'opponent')) s.players[p].manualPositionLockedTurn = s.turn;
      else if (a.skipNextDraw) for (const p of sides(ctx, a.side, 'opponent')) s.players[p].skipNextDraw = true;
      else if (a.lockName) for (const uid of targets) {
        const p = s.cards[uid].controller;
        (s.players[p].nameActivationLocks ??= []).push({ name: currentName(s, uid), untilTurn: untilTurn ?? s.turn });
      } else if (a.lockActivationKinds) for (const p of sides(ctx, a.side, 'opponent')) {
        const pl = s.players[p];
        const kinds = a.lockUntilBattleEnds ? (pl.battleActivationLocks ??= []) : (pl.blockedActivationKinds ??= []);
        kinds.push(...a.lockActivationKinds);
      }
      else if (a.blockTrapsWhileAttacking) s.players[ctx.controller].attackerTrapLockTurn = s.turn;
      else for (const p of sides(ctx, a.side, 'opponent')) s.players[p].trapsLockedTurn = s.turn;
      break;
    case 'scheduleRevival':
      for (const u of targets) {
        const c = s.cards[u];
        if (c.zone === 'gy')
          c.revivalTurn = s.turn + (s.turnPlayer !== c.owner ? 1 : s.phase === 'draw' ? 0 : 2);
      }
      break;
    case 'draw':
      if (a.drawOnDestruction) {
        s.players[ctx.controller].drawOnDestruction = { turn: s.turn, remaining: amount(), source: ctx.source };
        break;
      }
      if (a.secretPair) {
        const pair = s.secretPair ??= { source: ctx.source };
        if (pair.first === undefined || pair.second === undefined) {
          const player = pair.first === undefined ? ctx.controller : (1 - ctx.controller) as PlayerId;
          s.log.push(defOf(s, pair.source).name + ': chọn kín. Lựa chọn 1 Có, lựa chọn 2 Không.');
          s.prompt = { id: s.nextUid++, player, kind: 'mode', options: [0, 1], min: 1, max: 1, context: { secretPair: true } };
          return [];
        }
        delete s.secretPair;
        s.log.push(pair.first === pair.second ? 'Hai người đã chọn giống nhau.' : 'Hai người đã chọn khác nhau.');
        if (pair.first !== pair.second) break;
      }
      if (s.chain[ctx.chainIndex ?? -1]?.suppressDraw) break;
      for (const p of sides(ctx, a.side, 'self')) {
        const drew = drawCards(s, p, amount(), ctx.isCost ? undefined : ctx.source);
        events.push(...drew);
        s.log.push(`${who(p)} bốc ${drew.length} lá.`);
      }
      break;
    case 'mill':
      for (const p of sides(ctx, a.side, 'self'))
        for (const u of s.players[p].deck.slice(0, amount())) events.push(...moveCard(s, u, 'gy'));
      break;
    case 'sortTopCard': {
      if (a.compareTopLevels) {
        const top = s.players.map(p => p.deck[0]);
        if (top.some(uid => uid === undefined)) break;
        revealCards(s, top, 'both');
        const levels = top.map(uid => defOf(s, uid).kind === 'monster' ? currentLevel(s, uid) ?? 0 : 0);
        if (levels[0] !== levels[1]) {
          const loser = levels[0] < levels[1] ? 0 : 1;
          events.push(...runAction(s, ctx, { type: 'loseLP', amount: a.amount, side: loser === ctx.controller ? 'self' : 'opponent' }));
        }
        for (const p of [0, 1] as const) moveCard(s, top[p], 'deck', { index: s.players[p].deck.length - 1 });
        events.push({ type: 'scrolledTo', player: ctx.controller, card: top[ctx.controller], source: ctx.source, from: 'deck' });
        break;
      }
      const p = sides(ctx, a.side, 'self')[0];
      const deck = s.players[p].deck;
      const u = deck[0];
      if (u === undefined) break;
      if (a.privateTopPlacement && resolving) {
        if (pick?.topPlacement === undefined) {
          revealCards(s, [u], ctx.controller);
          if (s.privateReveals?.[ctx.controller])
            s.privateReveals[ctx.controller]!.message += ' Lựa chọn 1: giữ trên cùng. Lựa chọn 2: đưa xuống đáy.';
          s.prompt = { id: s.nextUid++, player: ctx.controller, kind: 'mode', options: [0, 1], min: 1, max: 1,
            context: { topPlacement: true } };
        } else if (pick.topPlacement === 1) moveCard(s, u, 'deck', { index: deck.length - 1 });
        break;
      }
      if (!pick?.targets) s.log.push(`${who(p)} lật ${defOf(s, u).name} trên cùng bộ bài.`);
      const hit = matches(s, ctx.controller, u, a.topFilter ?? {}, ctx.source);
      if (hit && a.topDuplicateHost) {
        const id = defOf(s, u).id;
        const options = monstersOf(s, ctx.controller).filter(host => s.cards[host].faceUp && defOf(s, host).monsterType === 'xyz'
          && matches(s, ctx.controller, host, a.topDuplicateHost!, ctx.source) && !isUnaffected(s, host, ctx.source)
          && s.cards[host].overlay.some(material => defOf(s, material).id === id));
        if (options.length > 1 && resolving && !pick?.targets) {
          s.prompt = { id: s.nextUid++, player: ctx.controller, kind: 'target', options, min: 1, max: 1 };
          break;
        }
        const host = options.length === 1 ? options[0] : pick?.targets?.find(h => options.includes(h));
        if (host !== undefined) { events.push(...attach(s, host, [u])); break; }
      }
      const result = hit ? a.topMatch ?? 'hand' : a.topMiss ?? 'gy';
      if (result === 'hand' || result === 'gy') events.push(...moveCard(s, u, result).map(e => ({ ...e, source: ctx.source })));
      if (result === 'bottom') moveCard(s, u, 'deck', { index: deck.length - 1 });
      if (result === 'millAndDraw') events.push(...moveCard(s, u, 'gy').map(e => ({ ...e, source: ctx.source })));
      if (result === 'millAndDraw' || result === 'keepAndDraw') events.push(...drawCards(s, ctx.controller, 1, ctx.isCost ? undefined : ctx.source));
      if (a.millAndReturnOnMatch && hit && s.cards[u]?.zone === 'gy') events.push(...moveCard(s, u, 'hand'));
      if (!hit && a.shuffleOnTopMiss) shuffleDeck(s, p);
      const after = hit ? a.afterTopMatch : a.afterTopMiss;
      if (after) events.push(...runAction(s, { ...ctx, eventCard: u }, after));
      break;
    }
    case 'reorderTop': {
      if (a.inspectTop) {
        events.push(...inspectTop(s, ctx, a.inspectTop, a.count ?? 1));
        break;
      }
      const p = sides(ctx, a.side, 'self')[0];
      const deck = s.players[p].deck;
      const top = deck.slice(0, a.count ?? 1);
      if (!resolving || !top.length) break;
      const order = pick?.targets;
      if (order) deck.splice(0, top.length, ...order);
      else {
        revealCards(s, top, ctx.controller);
        s.prompt = { id: s.nextUid++, player: ctx.controller, kind: 'target', options: top,
          min: top.length, max: top.length, context: { deckOrder: true } };
      }
      break;
    }
    case 'scrollDeck':
      events.push(...scrollDeck(s, ctx, a));
      break;
    case 'lockScroll':
      s.players[ctx.controller].scrollLockedTurn = s.turn;
      break;
    case 'grantContactMaterial':
      if (a.grantTributeSummon) s.players[ctx.controller].extraTributeSummon = { turn: s.turn, filter: a.grantTributeSummon };
      if (a.allowHandContact) s.players[ctx.controller].contactHandTurn = s.turn;
      for (const u of targets) if (s.cards[u].zone === 'gy' && s.cards[u].owner === ctx.controller)
        s.cards[u].contactMaterialTurn = s.turn;
      break;
    case 'repeatSummonEffects':
      for (const u of onField) if (s.cards[u].faceUp && ['mmz', 'emz'].includes(s.cards[u].zone))
        events.push({ type: 'repeatSummonEffects', player: s.cards[u].controller, card: u, from: s.cards[u].zone });
      break;
    case 'redirectAttack':
      if (onField.length) events.push(...redirectAttack(s, onField[0], !!a.allowFaceDownRedirect));
      break;
    case 'addNameAlias':
      if (a.alias) for (const u of onField) s.cards[u].nameAlias = { id: a.alias, untilTurn };
      break;
    case 'setLive': {
      if (a.live && s.players[ctx.controller].geminiLockedTurn === s.turn) break;
      for (const u of onField) {
        const c = s.cards[u];
        if (!c.faceUp || (c.zone !== 'mmz' && c.zone !== 'emz') || defOf(s, u).alwaysLive) continue;
        if (a.live) c.geminiLive = true;
        else delete c.geminiLive;
        s.log.push(`${defOf(s, u).name} ${a.live ? 'bật live' : 'tắt live'}.`);
      }
      if (a.lockLiveAfter) s.players[ctx.controller].geminiLockedTurn = s.turn;
      break;
    }
    case 'putOnTop':
      if (a.revealAndShuffle) {
        for (const u of targets) s.log.push(`${who(s.cards[u].owner)} cho xem ${defOf(s, u).name}.`);
        for (const owner of new Set(targets.map(u => s.cards[u].owner))) shuffleDeck(s, owner);
      }
      for (const u of targets) {
        const from = s.cards[u].zone;
        if (isExtraDeckMonster(defOf(s, u)) && s.cards[u].controller !== ctx.controller
          && hasStatic(s, u, 'cannotReturnToExtraByOpponent')) continue;
        events.push(...moveCard(s, u, 'deck'));
        if (s.cards[u]?.zone === 'deck') events.push({ type: 'returnedToDeck', card: u, player: s.cards[u].owner, from, source: ctx.source });
      }
      break;
    case 'placeFaceUpExtra': {
      const shuffles = new Set<PlayerId>();
      for (const u of targets) {
        const { owner, zone } = s.cards[u];
        if (s.cards[u].token || !defOf(s, u).pendulum || (zone !== 'hand' && zone !== 'deck')) continue;
        events.push(...moveCard(s, u, 'extra', { faceUp: true }));
        events.push({ type: 'movedToExtraFaceUp', player: owner, card: u, from: zone });
        if (zone === 'deck') shuffles.add(owner);
      }
      for (const owner of shuffles) shuffleDeck(s, owner);
      break;
    }
    case 'discard': {
      const gap = s.players[0].hand.length - s.players[1].hand.length;
      const recipients: PlayerId[] = a.balanceHandSizes ? gap === 0 ? [] : [gap > 0 ? 0 : 1]
        : a.target ? [...new Set(targets.map(uid => s.cards[uid].controller))] : sides(ctx, a.side, 'self');
      const players = recipients.filter(p => ctx.isCost || p === ctx.controller || !handProtectedFromDiscard(s, p));
      const discards = s.resolving?.pick?.discards;
      if (!a.target && s.resolving) {
        for (const p of players) {
          const hand = s.players[p].hand;
          const n = Math.min(hand.length, amount(), a.balanceHandSizes ? Math.abs(gap) : Infinity);
          if (n > 0 && !discards?.[p]) {
            s.prompt = { id: s.nextUid++, player: p, kind: 'discard', options: [...hand], min: n, max: n };
            return [];
          }
        }
      }
      for (const p of players) {
        const list = a.target ? targets.filter(u => s.cards[u].zone === 'hand' && s.cards[u].controller === p)
          : discards?.[p] ?? ctx.targets.filter(u => s.players[p].hand.includes(u));
        for (const u of list) events.push(...moveCard(s, u, 'gy'));
        if (list.length) s.log.push(`${who(p)} bỏ ${list.length} lá.`);
      }
      break;
    }
    case 'destroy': {
      const usingSubstitutes = !ctx.isCost && s.players.some((player, p) => player.destructionSubstitute?.turn === s.turn
        || hasDestructionOffer(s, p as PlayerId)
        || player.stz.some(uid => uid !== null && defOf(s, uid).parallelStandReplacement && s.cards[uid].equippedTo !== null));
      const processed = usingSubstitutes && destructionProgress ? ((destructionProgress.pick ??= {}).destructionProcessed ??= []) : undefined;
      for (const u of onField) {
        if (processed?.includes(u)) continue;
        const c = s.cards[u];
        const protectedByEffect = !ctx.isCost && (hasStatic(s, u, 'cannotBeDestroyedByEffect')
          || (s.cards[ctx.source] && kindOf(s, ctx.source) === 'spell' && hasStatic(s, u, 'cannotBeDestroyedBySpells'))
          || (c.controller !== ctx.controller && hasStatic(s, u, 'cannotBeDestroyedByOpponentEffect'))
          || (s.cards[ctx.source] && kindOf(s, ctx.source) === 'trap'
            && defOf(s, u).effects.some(effect => effect.protectedFromTrapDestruction)
            && liveContinuous(s).some(({ src, eff }) => src === u && eff.protectedFromTrapDestruction)));
        if (protectedByEffect || replaceDestruction(s, u)) { processed?.push(u); continue; }
        const protection = destructionPrevention(s, u, 'effect', undefined, 'beforeStand');
        if (protection) { processed?.push(u); events.push(...protection); continue; }
        const substitute = (processed ? tryDestructionOffer(s, u) ?? tryParallelStandReplacement(s, u) : undefined)
          ?? destructionPrevention(s, u, 'effect', undefined, 'standOnly')
          ?? (processed ? tryDestructionSubstitute(s, u) : undefined);
        if (s.prompt) break;
        processed?.push(u);
        if (substitute) { events.push(...substitute); continue; }
        const destination = destructionDestination(s, u, 'effect');
        const equipped = a.destroyEquipment ? Object.values(s.cards).filter(equip => equip.zone === 'stz'
          && equip.equippedTo === u && defOf(s, equip.uid).subtype === 'equip').map(equip => equip.uid) : [];
        const restricting = a.drawIfRestricting && liveContinuous(s).some(({ src, eff }) => src === u
          && (eff.stopOpponentHandMonsterEffects || eff.blockOpponentFieldSpells
            || eff.static?.some(rule => rule === 'oppCannotActivateFromGY' || rule === 'lockOppZonesInArrowColumns'
              || rule === 'limitOpponentAttacksToTwo')
            || ((eff.attackRule || eff.negateBoundTarget || eff.static?.some(rule => rule === 'cannotAttack' || rule === 'cannotActivateEffects'))
              && monstersOf(s, ctx.controller).some(uid => (eff.target?.filter !== undefined
                && matches(s, s.cards[src].controller, uid, eff.target.filter, src))
                || s.cards[src].boundTarget?.uid === uid && s.cards[src].boundTarget?.seq === s.cards[uid].moveSeq))));
        const damage = a.damageOnDestroy === undefined || defOf(s, u).kind !== 'monster'
          ? 0 : Math.ceil(currentAtk(s, u) * a.damageOnDestroy);
        events.push({ type: 'destroyed', player: c.controller, card: u, from: eventOrigin(s, u), source: ctx.source,
          ...(c.token && { tokenDestroyed: true }),
          ...(c.namedCounters && { countersBefore: { ...c.namedCounters } }),
          reason: ctx.isCost ? 'cost' : 'effect' });
        s.log.push(`${defOf(s, u).name} bị phá huỷ.`);
        events.push(...moveDestroyed(s, u, destination, ctx.controller).map(event => event.type === 'sentToGrave' && event.card === u
          ? { ...event, causedBy: ctx.controller, source: ctx.source, reason: ctx.isCost ? 'cost' as const : 'effect' as const } : event));
        for (const uid of equipped) if (s.cards[uid]?.zone === 'gy') {
          events.push(...moveCard(s, uid, 'banished'), { type: 'banished', player: s.cards[uid].owner, card: uid, from: 'gy' });
        }
        if (restricting) events.push(...drawCards(s, ctx.controller, 1, ctx.source));
        if (damage) events.push(...runAction(s, ctx, { type: 'damage', amount: damage }).map(e => ({ ...e, stepStart: undefined })));
      }
      if (a.forbidSpecialSummons && !s.prompt) for (const player of s.players)
        (player.summonLimits ??= []).push({});
      break;
    }
    case 'sendToGrave': {
      const shuffled = new Set<PlayerId>();
      for (const u of targets) {
        const c = s.cards[u];
        if (c.zone === 'gy' || (a.tribute && ((c.zone !== 'mmz' && c.zone !== 'emz') || !canUseMaterial(s, u, 'tribute')))) continue;
        if (a.tribute) events.push({ type: 'usedAsTribute', player: ctx.controller, card: u,
          from: c.zone, host: ctx.source, reason: ctx.isCost ? 'cost' : 'effect' });
        if (a.target?.select === 'chosen' && c.zone === 'deck') shuffled.add(c.owner);
        events.push(...moveCard(s, u, 'gy').map(event => event.type === 'sentToGrave' && event.card === u
          ? { ...event, causedBy: ctx.controller, source: ctx.source, reason: ctx.isCost ? 'cost' as const : 'effect' as const } : event));
        const moved = s.cards[u];
        if (a.afterSendStandby && moved && (moved.zone === 'gy' || (moved.zone === 'extra' && moved.faceUp))) {
          scheduleAction(s, { ...ctx, targets: [u], targetSeqs: [moved.moveSeq], chainIndex: undefined },
            'nextOwnStandby', a.afterSendStandby);
        }
      }
      shuffled.forEach(p => shuffleDeck(s, p));
      break;
    }
    case 'banish':
      for (const u of targets) {
        if (!canBanish(s, ctx.controller, u)) continue;
        const { zone: from, controller } = s.cards[u];
        if (from === 'banished') continue;
        events.push(...moveCard(s, u, 'banished', { faceUp: !a.banishFaceDown }));
        if (s.cards[u]?.zone === 'banished') {
          events.push({ type: 'banished', player: controller, card: u, from, source: ctx.source });
          if (a.banishHandUntilEnd && from === 'hand') scheduleAction(s,
            { ...ctx, targets: [u], targetSeqs: seqsOf(s, [u]), chainIndex: undefined },
            'end', { type: 'bounce', target: { select: 'chosen' } });
        }
      }
      break;
    case 'banishTemporary':
      for (const u of targets) {
        const perspective = a.returnStandbySide === 'self' ? (1 - ctx.controller) as PlayerId : ctx.controller;
        const reward = a.onReturn && { controller: ctx.controller, source: ctx.source, action: a.onReturn };
        events.push(...banishForReturn(s, u, perspective, a.returnAt, reward, a.temporaryTrapSpell).map(event => ({ ...event, source: ctx.source })));
      }
      break;
    case 'returnBanishedNow':
      for (const u of targets) events.push(...returnBanished(s, u));
      break;
    case 'bounce':
    case 'returnToDeck': {
      if (a.returnLinkedSource) {
        const link = s.chain[ctx.chainIndex ?? -1];
        const card = link && s.cards[link.uid];
        if (!link || !card) break;
        const name = currentName(s, card.uid);
        (s.players[link.controller].nameActivationLocks ??= []).push({ name, untilTurn: s.turn + 1 });
        if (card.moveSeq === link.sourceSeq && ['stz', 'field'].includes(card.zone))
          events.push(...moveCard(s, card.uid, 'hand'));
        break;
      }
      const shuffled = new Set<PlayerId>();
      for (const u of targets) {
        const d = defOf(s, u);
        const to: Zone = isExtraDeckMonster(d) ? 'extra' : a.type === 'bounce' ? a.to ?? 'hand' : 'deck';
        if (to === 'extra' && s.cards[u].controller !== ctx.controller && hasStatic(s, u, 'cannotReturnToExtraByOpponent')) continue;
        const { owner, zone: from, controller: formerController } = s.cards[u];
        const level = a.matchReturnedLevel ? currentLevel(s, u) : null;
        const stand = a.bounceWithEquippedStand ? equippedStand(s, u) : undefined;
        if (stand !== undefined) events.push(...moveCard(s, stand, 'hand'));
        const moved = moveCard(s, u, to, a.toDeckBottom ? { index: s.players[owner].deck.length } : {});
        events.push(...moved.map(e => e.type === 'addedToHand' ? { ...e, formerController, ...(level !== null && { amount: level }) } : e));
        if (to === 'deck' && s.cards[u]?.zone === 'deck') {
          if (!a.toDeckBottom) shuffled.add(owner);
          events.push({ type: 'returnedToDeck', player: owner, card: u, from });
        }
      }
      shuffled.forEach(p => shuffleDeck(s, p));
      break;
    }
    case 'search': {
      for (const u of targets) {
        const from = s.cards[u].zone;
        events.push(...moveCard(s, u, a.to ?? 'hand', a.takeToHand ? { handRecipient: ctx.controller } : {}));
        if (from === 'deck') shuffleDeck(s, s.cards[u].owner);
        if (a.oneTributeOnSearch && s.cards[u].zone === 'hand') s.cards[u].singleTributeTurn = s.turn;
        if (a.lockName && s.cards[u].zone === 'hand')
          (s.players[ctx.controller].nameActivationLocks ??= []).push({ name: currentName(s, u), untilTurn: untilTurn ?? s.turn });
        s.log.push(`${who(s.cards[u].controller)} thêm ${defOf(s, u).name} lên tay.`);
      }
      break;
    }
    case 'specialSummon': {
      if (a.tributeSummon) return runEffectTribute(s, ctx, a.tributeSummon);
      const recipient = a.summonToOpponent ? (1 - ctx.controller) as PlayerId : ctx.controller;
      const decks = new Set<PlayerId>();
      const summoned: { uid: number; method: 'effect'; from: Zone }[] = [];
      for (const u of targets) {
        const d = defOf(s, u);
        const from = s.cards[u].zone;
        if (a.revive && from !== 'gy') continue;
        // Từ Extra Deck đi qua extraZones (MR2020): Link và Pendulum ngửa chỉ vào EMZ hoặc ô được trỏ tới.
        let zones = from === 'extra' ? extraZones(s, ctx.controller, { arrowsOnly: d.monsterType === 'link' || !!d.pendulum }) : openMmz(s, recipient);
        if (a.summonAtEventLinkArrow) {
          const link = ctx.eventCard;
          const arrows = link === undefined || !s.cards[link] ? [] : pointedCells(s, link);
          zones = zones.filter(index => arrows.some(cell => cell.row === (ctx.controller === 0 ? 2 : 0)
            && cell.col === (ctx.controller === 0 ? index : 4 - index)));
        }
        if (a.chooseSummonZone && resolving && targets.length === 1 && zones.length > 1 && pick?.zone === undefined) {
          s.prompt = { id: s.nextUid++, player: ctx.controller, kind: 'zone', options: zones, min: 1, max: 1 };
          return [];
        }
        const z = a.chooseSummonZone && pick?.zone !== undefined ? zones.find(i => i === pick.zone) : zones[0];
        const fromPendulum = a.summonFromPendulumZone && inPendulumZone(s, u);
        const fromStand = a.summonFromEquippedStand && from === 'stz' && s.cards[u].equippedTo !== null;
        if ((FIELD.includes(from) && !fromPendulum && !fromStand) || (a.summonFromEquippedStand && !fromStand)
          || z === undefined || !canSummonByEffect(s, u, a, ctx.controller)) continue;
        if (from === 'deck' && a.chooseOnResolve) decks.add(s.cards[u].owner);
        const faceUp = !a.summonSet;
        const position = d.monsterType === 'link' ? 'atk' : (a.revive || !faceUp) ? 'def' : a.position ?? 'atk';
        events.push(...moveCard(s, u, z < 5 ? 'mmz' : 'emz', { index: z < 5 ? z : z - 5, faceUp, position, controller: recipient }));
        s.cards[u].summonedTurn = s.turn;
        if (a.summonDamageMultiplier !== undefined)
          s.cards[u].battleDamageMultiplier = { value: a.summonDamageMultiplier, untilTurn: untilTurn ?? s.turn };
        summoned.push({ uid: u, method: 'effect', from });
        if (a.summonBonus?.negate) s.cards[u].negatedUntilTurn = Number.MAX_SAFE_INTEGER;
        else if (a.summonBonus?.negateThisTurn) s.cards[u].negatedUntilTurn = s.turn;
        if (a.summonBonus?.cannotAttack) (s.cards[u].grants ??= []).push({ k: 'cannotAttack', untilTurn: s.turn });
        if (a.summonedStatics && evalCondition(s, ctx.controller, a.summonedStatics.condition, ctx.source))
          for (const k of a.summonedStatics.values) (s.cards[u].grants ??= []).push({ k, untilTurn });
        if (a.summonBonus?.atk !== undefined)
          s.cards[u].mods.push({ stat: 'atk', value: a.summonBonus.atk, mode: 'add', untilTurn, source: ctx.source });
        s.log.push(`${who(ctx.controller)} Triệu hồi đặc biệt ${defOf(s, u).name}.`);
        events.push({ type: 'summoned', player: recipient, card: u, from }, { type: 'specialSummoned', player: recipient, card: u, from });
        if (a.redirectToSummoned) events.push(...redirectAttack(s, u, !faceUp));
        if (a.revive) {
          s.cards[u].mods.push({ stat: 'atk', value: 0, mode: 'baseSet', untilTurn: null, source: ctx.source });
          events.push({ type: 'revived', player: ctx.controller, card: u, from });
        }
      }
      registerSpecialSummon(s, ctx.controller, summoned);
      decks.forEach(p => shuffleDeck(s, p));
      break;
    }
    case 'summonToken': {
      if (!a.token) break;
      const t = a.token;
      const donor = a.tokenCopiesHalf ? targets[0] : undefined;
      if (a.tokenCopiesHalf && donor === undefined) break;
      const level = donor !== undefined ? currentLevel(s, donor) : t.level === 'roll' ? ctx.roll : t.level;
      if (level === undefined || level === null) break;
      const def: CardDef = { id: t.id ?? 'token', name: t.name, kind: 'monster', monsterType: 'normal', level, atk: donor === undefined ? t.atk : Math.floor(currentAtk(s, donor) / 2),
        def: donor === undefined ? t.def : Math.floor(currentDef(s, donor) / 2),
        tuner: t.tuner, tags: [...(t.tags ?? [])], attribute: t.attribute, race: t.race,
        effects: t.effects ?? [], cannotBeLinkMaterial: t.xyzMaterialOnlyFor && !t.cannotBeLinkMaterialFor ? true : t.cannotBeLinkMaterial,
        cannotBeLinkMaterialFor: t.cannotBeLinkMaterialFor,
        tributeSummonFor: t.tributeSummonFor, cannotBeTributed: t.cannotBeTributed, cannotBeMaterial: t.cannotBeMaterial,
        noDirectAttackByDefault: t.noDirectAttackByDefault, leavesFieldDamage: t.leavesFieldDamage,
        xyzMaterialOnlyFor: t.xyzMaterialOnlyFor };
      for (const p of sides(ctx, a.side, 'self')) {
        const pl = s.players[p];
        if (!canSpecialSummon(s, p, def, 'effect')) continue;
        const controlled = t.limitOnField === undefined ? 0
          : monstersOf(s, p).filter(u => s.cards[u].token && defOf(s, u).id === def.id).length;
        const count = Math.min(a.count ?? 1, (t.limitOnField ?? Infinity) - controlled, openMmz(s, p).length);
        if (t.requiresFullCount && count < (a.count ?? 1)) continue;
        for (let k = 0; k < count && openMmz(s, p).length; k++) {
          const u = newCard(s, 'token', p, 'mmz', true);
          Object.assign(s.cards[u], { token: true, tokenDef: def, position: a.position ?? 'atk', summonedTurn: s.turn });
          pl.mmz[openMmz(s, p)[0]] = u;
          for (const k of t.initialStatics ?? []) (s.cards[u].grants ??= []).push({ k, untilTurn });
          if (t.expires) scheduleAction(s, { ...ctx, targets: [u], targetSeqs: seqsOf(s, [u]) }, t.expires,
            { type: 'destroy', target: { select: 'chosen' } });

          events.push({ type: 'summoned', player: p, card: u }, { type: 'specialSummoned', player: p, card: u });
        }
        registerSpecialSummon(s, p, events.filter(e => e.type === 'specialSummoned' && e.player === p)
          .map(e => ({ uid: e.card!, method: 'effect' })));
        s.log.push(`${who(p)} gọi token ${t.name}.`);
      }
      break;
    }
    case 'takeControl': {
      if (a.returnBorrowedControl) {
        for (const uid of monstersOf(s, ctx.controller)) {
          const card = s.cards[uid], prior = card.controlUntil;
          if (!prior || prior.to === ctx.controller) continue;
          card.controlUntil = null;
          delete card.controlEffectSource;
          if (card.zone === 'emz') card.controller = prior.to;
          else events.push(...(openMmz(s, prior.to).length ? moveCard(s, uid, 'mmz',
            { controller: prior.to, faceUp: card.faceUp, position: card.position }) : moveCard(s, uid, 'gy')));
          if (card.zone === 'mmz' || card.zone === 'emz') events.push({ type: 'controlChanged', card: uid, player: prior.to,
            formerController: ctx.controller, source: ctx.source });
        }
        break;
      }
      if (a.transferSpell) {
        const uid = onField[0], spell = uid === undefined ? undefined : s.cards[uid];
        if (!spell || !matches(s, ctx.controller, uid, { zone: 'stz', side: 'opponent', faceUp: true, transferableSpell: true })
          || !s.players[ctx.controller].stz.includes(null)) break;
        const hosts = monstersOf(s, ctx.controller).filter(host => s.cards[host].faceUp && !isUnaffected(s, host, uid));
        const equip = defOf(s, uid).subtype === 'equip';
        if (equip && hosts.length && resolving && !pick?.targets) {
          s.prompt = { id: s.nextUid++, player: ctx.controller, kind: 'target', options: hosts, min: 1, max: 1 };
          break;
        }
        const host = equip ? pick?.targets?.find(target => hosts.includes(target)) : undefined;
        if (equip && host === undefined) break;
        const old = spell.equippedTo === null ? undefined : s.cards[spell.equippedTo];
        const modifiers = old?.mods.filter(mod => mod.source === uid) ?? [];
        if (old) old.mods = old.mods.filter(mod => mod.source !== uid);
        const player = spell.controller;
        events.push(...moveCard(s, uid, 'stz', { controller: ctx.controller, faceUp: true }));
        spell.equippedTo = host ?? null;
        if (host !== undefined) s.cards[host].mods.push(...modifiers);
        events.push({ type: 'controlChanged', card: uid, source: ctx.source, player: ctx.controller, formerController: player });
        break;
      }
      // duration 'turn': startTurn (phases.ts) trả lại quyền điều khiển khi sang lượt sau.
      const own = ctx.controller;
      const targets = onField.filter(u => {
        const c = s.cards[u];
        return c.controller !== own && (c.zone === 'mmz' || c.zone === 'emz') && !hasStatic(s, u, 'cannotChangeControl');
      });
      if (a.control && !openMmz(s, own).length) break;
      if (a.control?.allowEscape && targets.length && s.resolving) {
        const opp = (1 - own) as PlayerId;
        const hand = s.players[opp].hand;
        const payment = s.resolving.pick?.discards?.[opp];
        if (!payment && hand.length) {
          s.prompt = { id: s.nextUid++, player: opp, kind: 'discard', options: [...hand], min: 0, max: 1 };
          return [];
        }
        if (payment?.length) return moveCard(s, payment[0], 'gy');
      }
      for (const u of targets) {
        const c = s.cards[u];
        const prev = c.controller;
        if (c.zone === 'emz' && !a.control) c.controller = own;
        else if (openMmz(s, own).length)
          events.push(...moveCard(s, u, 'mmz', { controller: own, faceUp: c.faceUp, position: c.position }));
        else continue;
        c.controlUntil = untilTurn === null ? null : { turn: untilTurn, to: prev,
          endPhase: a.control?.returnAtEnd, cannotAttack: a.control?.cannotAttack, materialUses: a.control?.materialUses };
        c.controlEffectSource = ctx.source;
        if (a.control) {
          c.controlledByEffect = s.cards[ctx.source] ? defOf(s, ctx.source).id : undefined;
          c.controlEffectPlayer = own;
          if (a.control.grantTag) c.gainedTags = [...new Set([...(c.gainedTags ?? []), a.control.grantTag])];
        }
        events.push({ type: 'controlChanged', player: own, formerController: prev, card: u, source: ctx.source });
        if (a.control?.loseOpponentLpFromAtk) events.push(...runAction(s, ctx, {
          type: 'loseLP', side: 'opponent', amount: Math.ceil(currentAtk(s, u) * a.control.loseOpponentLpFromAtk),
        }));
        s.log.push(`${who(own)} chiếm quyền điều khiển ${defOf(s, u).name}.`);
      }
      break;
    }
    case 'changeStat':
    case 'setStat': {
      if (a.combatAtkMultiplier !== undefined) {
        if (s.attack) for (const u of onField) (s.attack.atkMultipliers ??= [])
          .push({ uid: u, seq: s.cards[u].moveSeq, factor: a.combatAtkMultiplier });
        break;
      }
      let v = amount();
      if (a.chooseAtkUpToDouble && resolving && onField.length === 1) {
        const max = Math.max(0, originalStat(s, onField[0], 'atk') * 2);
        const selection = (resolving.pick ??= {}).numberChoice ??= { value: 0, place: max ? 10 ** Math.floor(Math.log10(max)) : 0 };
        if (selection.place > 0) {
          const upper = Math.min(9, Math.floor((max - selection.value) / selection.place));
          s.log.push('Chọn chữ số ở hàng ' + selection.place + ' (lựa chọn 1 = 0).');
          s.prompt = { id: s.nextUid++, player: ctx.controller, kind: 'mode',
            options: Array.from({ length: upper + 1 }, (_, number) => number), min: 1, max: 1, context: { numberChoice: true } };
          return [];
        }
        v = selection.value;
      }
      if (a.identity) {
        applyIdentity(s, ctx, onField, pickedOnActivation, a.identity, untilTurn);
        break;
      }
      if (a.restorePrintedStats || a.useOnlyPrintedStats) {
        for (const uid of onField) {
          if (a.restorePrintedStats) s.cards[uid].mods = s.cards[uid].mods.filter(mod => mod.stat === 'level');
          if (a.useOnlyPrintedStats) s.cards[uid].printedStatsUntil = untilTurn ?? s.turn;
        }
        break;
      }
      if (a.chooseUnitPerTarget && resolving) {
        const choices = (resolving.pick ??= {}).unitChoices ??= {};
        const next = onField.find(uid => s.cards[uid].faceUp && choices[uid] === undefined);
        if (next !== undefined) {
          s.prompt = { id: s.nextUid++, player: ctx.controller, kind: 'mode', options: [0, 1], min: 1, max: 1,
            context: { unitChoice: next } };
          s.log.push('Đổi đơn vị cho ' + defOf(s, next).name + ': 1. dặm → km, 2. km → dặm.');
          return [];
        }
      }
      const keepTrack = watchesAtkChange(s);
      const mode = a.base ? (a.type === 'setStat' ? 'baseSet' : 'base') : (a.type === 'setStat' ? 'set' : 'add');
      const stat = a.changeLevel === true ? 'level' : a.stat ?? 'atk';
      for (const u of onField) {
        if (stat === 'level') {
          const def = defOf(s, u);
          if (!s.cards[u].faceUp || levelOf(def) === null || (def.ignoresLevelChanges && !isNegated(s, u))) continue;
        }
        if (a.materialRestriction) restrictMaterials(s, u, a.materialRestriction);
        const mods = s.cards[u].mods;
        const prior = a.statGainCap === undefined ? 0 : mods
          .filter(m => m.stat === stat && m.source === ctx.source && m.mode === mode && m.untilTurn === untilTurn)
          .reduce((sum, m) => sum + Math.max(0, m.value), 0);
        const conversion = a.chooseUnitPerTarget ? resolving?.pick?.unitChoices?.[u] : undefined;
        if (a.chooseUnitPerTarget && conversion === undefined) continue;
        const scale = conversion === undefined ? a.scaleStat : { multiplier: conversion === 0 ? 1.6 : 0.625, roundDownTo: 100 };
        let value = a.statGainCap === undefined || v <= 0 ? v : Math.min(v, Math.max(0, a.statGainCap - prior));
        if (scale && stat !== 'level') {
          const current = stat === 'atk' ? (scale.fromOriginal ? unclampedAtk(s, u) : currentAtk(s, u)) : currentDef(s, u);
          const basis = scale.fromOriginal ? originalStat(s, u, stat) : current;
          const rounded = Math.floor(basis * scale.multiplier / scale.roundDownTo) * scale.roundDownTo;
          value = rounded - current + setStatValue(s, u, stat);
        }
        if (a.floorAtk && stat === 'atk' && value < 0) value = Math.max(value, -Math.max(0, unclampedAtk(s, u)));
        if ((!value && a.statGainCap !== undefined) || (!value && a.floorAtk)) continue;
        if (a.directHitCounter) s.cards[u].directHitCounter = { turn: s.turn, name: a.directHitCounter, player: ctx.controller };
        if (a.duration === 'attack') {
          if (!s.attack) continue;
          (s.attack.temporaryStats ??= []).push(u);
        }
        const preventsDrop = stat === 'atk' && (s.cards[u].atkReductionLockedUntil ?? -1) >= s.turn;
        if (preventsDrop && (mode === 'add' || mode === 'base' ? value < 0 : value < setStatValue(s, u, 'atk'))) continue;
        const atkBefore = keepTrack && stat === 'atk' ? currentAtk(s, u) : undefined;
        mods.push({ stat, value, mode,
          untilTurn, source: ctx.source,
          ...(a.duration === 'battle' && { untilBattle: true }), ...(a.duration === 'attack' && { untilAttack: true }) });
        if (a.stopAtkReduction) s.cards[u].atkReductionLockedUntil = untilTurn ?? s.turn;
        if (atkBefore !== undefined) collectAtkChangeTriggers(s, u, atkBefore, currentAtk(s, u));
      }
      break;
    }
    case 'swapStats':
      if (a.swapAtkWithSource) {
        const source = s.cards[ctx.source];
        const other = onField[0];
        if (!source || (source.zone !== 'mmz' && source.zone !== 'emz') || other === undefined) break;
        const left = unclampedAtk(s, source.uid), right = unclampedAtk(s, other);
        const changes: [number, number][] = [[source.uid, Math.max(0, right) - left], [other, Math.max(0, left) - right]];
        for (const [u, value] of changes) if (value)
          s.cards[u].mods.push({ stat: 'atk', value, mode: 'add', untilTurn, source: ctx.source });
        break;
      }
      // Đổi giá trị gốc+set; phần add và hiệu ứng duy trì vẫn áp lên stat của nó sau khi đổi (không tính hai lần).
      for (const u of onField) {
        if (defOf(s, u).monsterType === 'link') continue; // quái Link không có DEF, không hoán đổi được
        const getter = a.swapOriginalStats ? originalStat : setStatValue;
        const [atk, def] = [getter(s, u, 'atk'), getter(s, u, 'def')];
        const mode = a.swapOriginalStats ? 'baseSet' : 'set';
        s.cards[u].mods.push({ stat: 'atk', value: def, mode, untilTurn, source: ctx.source },
          { stat: 'def', value: atk, mode, untilTurn, source: ctx.source });
      }
      break;
    case 'changePosition':
      for (const u of onField) {
        const c = s.cards[u];
        if ((c.zone !== 'mmz' && c.zone !== 'emz') || defOf(s, u).monsterType === 'link' || hasStatic(s, u, 'cannotChangePosition')) continue;
        if (a.faceDown) {
          if (!c.faceUp || c.token) continue;
          const wasAttacking = c.position === 'atk';
          events.push(...turnFaceDown(s, u));
          if (a.rewardNextFlip !== undefined) c.nextFlipReward = { player: ctx.controller, source: ctx.source, effect: a.rewardNextFlip };
          if (wasAttacking) events.push({ type: 'positionChanged', card: u, player: c.controller, from: c.zone });
          continue;
        }
        const before = c.position;
        c.position = a.position ?? (c.position === 'atk' ? 'def' : 'atk');
        if (a.borrowForSynchro) c.synchroLoan = { player: ctx.controller, turn: s.turn, host: a.borrowForSynchro };
        if (before !== c.position) events.push({ type: 'positionChanged', card: u, player: c.controller, from: c.zone });
        if (!c.faceUp && c.position === 'atk') {
          c.faceUp = true;
          events.push({ type: 'flipped', player: c.controller, card: u, from: c.zone, flipMethod: 'effect' });
        }
      }
      break;
    case 'flipUp':
      for (const u of onField) {
        const c = s.cards[u];
        if (c.faceUp || (c.zone !== 'mmz' && c.zone !== 'emz')) continue;
        c.faceUp = true;
        events.push({ type: 'flipped', player: c.controller, card: u, from: c.zone, flipMethod: 'effect' });
      }
      break;
    case 'grantStatic':
      if (a.temporaryStaticAura && a.static && a.target?.filter) {
        (s.players[ctx.controller].staticAuras ??= []).push({ rule: a.static, filter: a.target.filter, untilTurn: untilTurn ?? s.turn });
        break;
      }
      // target.filter (vd. tag) xét lại lúc resolve: "nếu là quái Cà Khịa thì...".
      for (const u of onField) {
        if (a.ignoreWaterForTurn) s.cards[u].ignoresWaterTurn = s.turn;
        if (a.stopAtkReduction) s.cards[u].atkReductionLockedUntil = untilTurn ?? s.turn;
        if (a.capAtkToHighestOther) (s.cards[u].atkCaps ??= []).push({ filter: a.capAtkToHighestOther, untilTurn: untilTurn ?? s.turn });
        if (!a.static || (a.target?.filter && !matches(s, ctx.controller, u, a.target.filter, ctx.source))) continue;
        if (a.duration === 'attack') {
          if (s.attack) (s.attack.temporaryGrants ??= []).push({ uid: u, seq: s.cards[u].moveSeq, key: a.static });
        } else (s.cards[u].grants ??= []).push({ k: a.static, untilTurn, ...(a.staticSourceFilter && { sourceFilter: a.staticSourceFilter }) });
      }
      break;
    case 'gainAttack':
      if (a.protectSurvivingPair) {
        if (onField.length === 2) (s.survivorPairs ??= []).push({ source: ctx.source, until: untilTurn ?? s.turn,
          pair: onField.map(uid => ({ uid, seq: s.cards[uid].moveSeq })) });
        break;
      }
      if (a.lockAttacksToTarget && onField[0] !== undefined) {
        const uid = onField[0];
        s.players[ctx.controller].attackTargetLock = { target: uid, seq: s.cards[uid].moveSeq, turn: s.turn,
          source: ctx.source, sourceSeq: s.cards[ctx.source].moveSeq };
        (s.cards[uid].grants ??= []).push({ k: 'cannotActivateEffects', untilTurn: s.turn });
        break;
      }
      if (a.damageStepDuel && onField[0] !== undefined) { beginEffectBattle(s, ctx.source, onField[0]); break; }
      if (a.extraBattleTag && s.phase === 'main2' && s.turnPlayer === ctx.controller) {
        s.players[ctx.controller].extraBattle = { turn: s.turn, tag: a.extraBattleTag };
        s.phase = 'battle';
        s.battleStep = 'start';
        break;
      }
      if (a.extraAttackAgainstTarget && onField[0] !== undefined) {
        const foe = onField[0];
        const rabbits = monstersOf(s, ctx.controller).filter(uid => s.cards[uid].faceUp && hasTag(s, uid, 'tho-bay-mau'));
        if (rabbits.length > 1 && resolving && !pick?.targets) {
          s.prompt = { id: s.nextUid++, player: ctx.controller, kind: 'target', min: 1, max: 1, options: rabbits };
          break;
        }
        const rabbit = rabbits.length === 1 ? rabbits[0] : pick?.targets?.find(uid => rabbits.includes(uid));
        if (rabbit !== undefined)
          s.cards[rabbit].extraAttackAgainst = { turn: s.turn, uid: foe, seq: s.cards[foe].moveSeq };
        break;
      }
      if (a.onlyAttacker && onField.length === 1)
        s.players[ctx.controller].onlyAttacker = { uid: onField[0], seq: s.cards[onField[0]].moveSeq, turn: s.turn };
      if (a.attackRule) {
        if (a.attackRuleAura) (s.players[ctx.controller].attackAuras ??= []).push({
          rule: a.attackRule, filter: a.attackRuleAura, untilTurn: untilTurn ?? s.turn });
        else for (const u of onField) (s.cards[u].attackRules ??= []).push({ rule: a.attackRule, untilTurn });
        break;
      }
      if (a.onlyAttacker) break;
      if (a.chooseAttacksAgainstOwner) {
        for (const uid of onField) s.cards[uid].attackChooser = { player: ctx.controller, untilTurn: untilTurn ?? s.turn };
        break;
      }
      if (a.forbidChosenPairAttacks && onField.length === 2) {
        const [a, b] = onField;
        (s.cards[a].blockedAttackPairs ??= []).push({ uid: b, seq: s.cards[b].moveSeq, untilTurn: untilTurn ?? s.turn });
        (s.cards[b].blockedAttackPairs ??= []).push({ uid: a, seq: s.cards[a].moveSeq, untilTurn: untilTurn ?? s.turn });
        break;
      }
      if (a.mustAttack) {
        for (const uid of onField) s.cards[uid].mustAttackTurn = untilTurn ?? s.turn;
        break;
      }
      for (const u of onField) {
        const c = s.cards[u];
        const prior = c.bonusAttacks?.turn === s.turn ? c.bonusAttacks.count : 0;
        c.bonusAttacks = { turn: s.turn, count: Math.min(a.max ?? Infinity, prior + amount()) };
      }
      break;
    case 'gank':
      for (const u of onField) {
        const c = s.cards[u];
        if (c.zone !== 'mmz' || c.faceUp) continue;
        Object.assign(c, { faceUp: true, position: 'atk', gankedTurn: s.turn });
        events.push({ type: 'flipped', player: ctx.controller, card: u, from: 'mmz', flipMethod: 'effect' });
      }
      break;
    case 'equipMonster': {
      if (a.equipStand) {
        const stand = a.equipStand === 'targetHost' ? ctx.source : a.equipStand === 'previousSummon'
          ? resolving?.previousActionEvents?.find(event => event.type === 'specialSummoned')?.card : targets[0];
        const rider = a.equipStand === 'targetHost' ? onField[0] : ctx.source;
        if (stand !== undefined && rider !== undefined && canEquipStand(s, ctx.controller, stand, rider)) {
          events.push(...equipStand(s, ctx.controller, stand, rider));
          if (a.afterEquipping) events.push(...runAction(s, ctx, a.afterEquipping));
        }
        break;
      }
      const host = onField.find(u => s.cards[u].faceUp && (s.cards[u].zone === 'mmz' || s.cards[u].zone === 'emz'));
      const source = s.cards[ctx.source];
      if (host === undefined || host === source.uid || !['hand', 'mmz', 'emz'].includes(source.zone)
        || !s.players[ctx.controller].stz.includes(null)) break;
      events.push(...moveCard(s, source.uid, 'stz', { faceUp: true, controller: ctx.controller }));
      source.equippedTo = host;
      break;
    }
    case 'markElement':
      for (const u of onField) events.push(...applyElement(s, ctx.source, u, a.element, a.keepElementMark, a.forceElementReaction));
      break;
    case 'setElement':
      if (a.element) for (const u of onField) s.cards[u].elementOverride = { element: a.element, untilTurn };
      break;
    case 'doubleNextBattleDamage':
      s.players[ctx.controller].doubleBattleDamageTurn = s.turn;
      break;
    case 'addCounter': {
      if (a.forceExpiration) return expireCard(s, ctx, onField[0]);
      if (a.distributeCounters && resolving) {
        const progress = (resolving.pick ??= {}).distribution ??= [];
        const eligible = onField.filter(uid => s.cards[uid].faceUp && countersOn(s.cards[uid], a.counter)
          + progress.filter(target => target === uid).length < (a.max ?? Infinity));
        if (progress.length < (a.count ?? 1) && eligible.length) {
          s.prompt = { id: s.nextUid++, player: ctx.controller, kind: 'target', options: eligible, min: 1, max: 1,
            context: { distributeCounter: true } };
          break;
        }
        for (const uid of new Set(progress)) events.push(...runAction(s, { ...ctx, targets: [uid], targetSeqs: seqsOf(s, [uid]) },
          { ...a, distributeCounters: undefined, target: { select: 'chosen' }, count: progress.filter(target => target === uid).length }));
        break;
      }
      if (a.recalculateCounter) {
        for (const uid of onField) {
          const current = countersOn(s.cards[uid], a.counter);
          const rule = a.recalculateCounter;
          const next = rule.complement === undefined ? Math.min(rule.cap ?? Infinity, current) : rule.complement - current;
          setCounters(s.cards[uid], Math.max(rule.minimum ?? 0, Math.min(rule.maximum ?? Infinity, next)), a.counter);
        }
        break;
      }
      if (a.addCountersOfExistingType) {
        const uid = onField[0], card = s.cards[uid];
        const names = card ? counterKinds(card) : [];
        if (!names.length) break;
        if (names.length > 1 && resolving && pick?.counterKind === undefined) {
          s.prompt = { id: s.nextUid++, player: ctx.controller, kind: 'mode',
            options: names.map((_, index) => index), min: 1, max: 1, context: { counterKind: true } };
          s.log.push('Loại counter: ' + names.map((name, index) => (index + 1) + '. ' + (name ?? 'thường')).join(', '));
          break;
        }
        return runAction(s, ctx, { ...a, addCountersOfExistingType: undefined, counter: names[pick?.counterKind ?? 0] });
      }
      if (a.onNextMonster && a.counter) {
        s.players[ctx.controller].nextMonsterCounter = { filter: a.onNextMonster, count: amount(), counter: a.counter, source: ctx.source };
        break;
      }
      const pending = pick?.detonationQueue;
      if (pending) {
        finishDetonations(pending);
        break;
      }
      const holders = a.target ? onField : [ctx.source];
      const delta = Math.max(0, Math.floor(amount()));
      if (a.playerCounter && a.counter) {
        for (const p of sides(ctx, a.side, 'self')) {
          const collection = s.players[p].playerCounters ??= {};
          const entry = Object.hasOwn(collection, a.counter) ? collection[a.counter] : { count: 0 };
          entry.count += delta;
          if (a.playerCounter.endLpPerCounter !== undefined) entry.endLpPerCounter = a.playerCounter.endLpPerCounter;
          collection[a.counter] = entry;
        }
        break;
      }
      const detonations: number[] = [];
      function finishDetonations(queue: number[]) {
        while (queue.length) {
          const holder = queue[0];
          if (s.cards[holder]) events.push(...detonate(s, holder, ctx.source));
          if (s.prompt && destructionProgress) {
            (destructionProgress.pick ??= {}).detonationQueue = queue;
            return;
          }
          queue.shift();
        }
      }
      const allowSubstitute = !!destructionProgress && s.players.some(player => player.destructionSubstitute?.turn === s.turn);
      for (const u of holders) {
        const c = s.cards[u];
        const isC4 = a.counter === 'c4';
        if (!c || !FIELD.includes(c.zone) || (isC4 ? c.controller === ctx.controller : !c.faceUp)) continue;
        const before = countersOn(c, a.counter);
        const fieldRoom = a.fieldCounterCap === undefined ? Infinity : a.fieldCounterCap
          - counterTotal(counterHolders(s, c.controller, ctx.source, { select: 'all' }), a.counter);
        const def = defOf(s, u);
        const catLimit = a.counter === 'mang' && hasTag(s, u, 'meo') ? (def.id === 'meo-chin-mang' ? 9 : 1) : Infinity;
        const storage = a.counter && Object.hasOwn(def.counterCaps ?? {}, a.counter) ? def.counterCaps![a.counter] : catLimit;
        const tracked = a.counter && c.counterPlacements?.[a.counter];
        const already = tracked && tracked.turn === s.turn ? tracked.count : 0;
        const desired = a.levelAsCounterCount ? currentLevel(s, u) ?? 0 : delta;
        const added = Math.max(0, Math.min(desired, (a.max ?? Infinity) - before, storage - before, fieldRoom,
          (a.counterPlacedCap ?? Infinity) - already));
        if (!added) continue;
        setCounters(c, before + added, a.counter);
        if (a.counter && (a.counter === 'diem' || a.counterPlacedCap !== undefined))
          (c.counterPlacements ??= {})[a.counter] = { turn: s.turn, count: already + added };
        events.push({ type: 'counterPlaced', player: ctx.controller, card: u, amount: added, counter: a.counter,
          ...(a.cry && { cry: true }), countersBefore: a.counter ? { [a.counter]: before } : undefined });
        if (isC4) {
          if (a.lockDefuse) c.c4LockedTurn = s.turn;
          if (allowSubstitute) detonations.push(u);
          else events.push(...detonate(s, u, ctx.source));
        }
      }
      finishDetonations(detonations);
      break;
    }
    case 'removeCounter': {
      const choices = a.counterChoices;
      const selected = pick?.counterChoice;
      if (choices && selected === undefined && resolving && !ctx.isCost) {
        const options = choices.filter(count => count === 0 || canPayCounters(s, ctx.controller, ctx.source, { ...a, count }));
        if (options.some(count => count > 0)) s.prompt = { id: s.nextUid++, player: ctx.controller, kind: 'mode',
          options, min: 1, max: 1, context: { counterChoice: true } };
        break;
      }
      if (selected === 0) break;
      const paid = removeCounters(s, ctx.controller, ctx.source, selected === undefined ? a : { ...a, count: selected });
      if (paid) {
        const payer = a.side === 'opponent' ? (1 - ctx.controller) as PlayerId : ctx.controller;
        const comboZero = a.counter === 'combo' && !counterTotal(counterHolders(s, payer, ctx.source, { select: 'all' }), a.counter);
        events.push({ type: 'counterSpent', player: ctx.controller, card: ctx.source, counter: a.counter,
          amount: paid, reason: ctx.isCost ? 'cost' : 'effect', ...(comboZero && { counterReachedZero: true }) });
      }
      break;
    }
    case 'clearCounters':
      if (a.playerCounter && a.counter) {
        for (const p of sides(ctx, a.side, 'self')) {
          const entry = s.players[p].playerCounters?.[a.counter];
          if (!entry?.count) continue;
          events.push({ type: 'counterSpent', player: p, card: ctx.source, counter: a.counter, amount: entry.count, reason: 'effect' });
          entry.count = 0;
        }
        break;
      }
      const equipFilter = a.equipsOfTargets;
      const holders = equipFilter ? Object.values(s.cards).filter(c => c.equippedTo !== null && targets.includes(c.equippedTo)
        && matches(s, ctx.controller, c.uid, equipFilter, ctx.source)).map(c => c.uid) : a.target ? onField : [ctx.source];
      const comboLoss = new Map<PlayerId, number>();
      for (const u of holders) {
        const card = s.cards[u];
        if (!card || (!card.faceUp && a.counter !== 'c4') || !FIELD.includes(card.zone)) continue;
        if (a.counter === 'combo') comboLoss.set(card.controller, (comboLoss.get(card.controller) ?? 0) + countersOn(card, 'combo'));
        setCounters(card, 0, a.counter);
      }
      for (const [player, loss] of comboLoss) if (loss && !counterTotal(counterHolders(s, player, ctx.source, { select: 'all' }), 'combo'))
        events.push({ type: 'counterSpent', player, card: ctx.source, counter: 'combo', amount: loss, reason: 'effect', counterReachedZero: true });
      break;
    case 'negate': {
      // Chỉ đánh dấu; chain bỏ qua link bị vô hiệu, finishSummon (summon.ts) bỏ việc triệu hồi bị vô hiệu.
      const links = !a.target || a.target.select === 'chainLink'
        ? [s.chain[(ctx.chainIndex ?? s.chain.length) - 1]]
        : s.chain.filter(l => targets.includes(l.uid));
      for (const l of links) {
        if (!l || l.negated) continue;
        if (l.cannotBeNegated && !a.deferMonsterLink && !a.healFromChainDamage) continue;
        if (a.suppressChainDraw) { l.suppressDraw = true; continue; }
        if (a.deferMonsterLink) { if (!l.negated) l.deferredUntilEnd = true; continue; }
        if (a.healFromChainDamage) { if (!l.negated) l.healDamageFor = ctx.controller; continue; }
        l.negated = true;
        if (l.effectIndex >= 0)
          events.push({ type: 'effectNegated', player: l.controller, card: l.uid, from: s.cards[l.uid]?.zone, source: ctx.source });
      }
      const ps = s.pendingSummon;
      // Vô hiệu một quái của lần triệu hồi nhóm (Pendulum) là vô hiệu cả lần triệu hồi.
      if (ps && a.target?.select !== 'chainLink' && [ps.uid, ...(ps.group ?? []).map(m => m.uid)].some(u => targets.includes(u))) {
        ps.negated = true;
        if (a.destroyNegatedSummon) ps.destroyedBy = ctx.source;
      }
      break;
    }
    case 'negateEffect':
      for (const u of onField) {
        const c = s.cards[u];
        c.negatedUntilTurn = untilTurn ?? Number.MAX_SAFE_INTEGER;
        if (a.asNormal && defOf(s, u).kind === 'monster') c.normalUntilTurn = c.negatedUntilTurn;
        events.push({ type: 'effectNegated', player: c.controller, card: u, from: c.zone, source: ctx.source });
      }
      break;
    case 'negateAttack':
      if (s.attack && s.damageStep !== 'afterCalc' && s.damageStep !== 'end') {
        events.push({ type: 'attackNegated', player: s.turnPlayer, card: s.attack.attacker, battleOpponent: s.attack.target ?? undefined });
        s.log.push('Đòn tấn công bị vô hiệu.');
        endAttack(s);
      }
      break;
    case 'endBattlePhase':
      if (a.skipNextOwnBattle) {
        (s.players[ctx.controller].skippedBattleTurns ??= []).push(s.turn + (s.turnPlayer === ctx.controller ? 2 : 1));
        break;
      }
      if (a.skipOwnBattleTurn && s.phase !== 'battle') {
        s.players[ctx.controller].skipBattleTurn = s.turn + (s.turnPlayer === ctx.controller ? 0 : 1);
        break;
      }
      if (s.attack && (s.damageStep === 'afterCalc' || s.damageStep === 'end')) s.attack.endPhase = true;
      else if (s.phase === 'battle') {
        s.battleStep = 'end';
        endAttack(s);
      }
      s.log.push('Kết thúc Pha Chiến đấu.');
      break;
    case 'reflectDamage': {
      if (a.redirectDamageLink && ctx.chainIndex !== undefined && ctx.chainIndex > 0) {
        const link = s.chain[ctx.chainIndex - 1];
        link.redirectDamage = { from: ctx.controller, to: link.controller };
      }
      if (a.preventBattleDamageFromTarget)
        for (const u of onField) s.cards[u].blockBattleDamageUntil = untilTurn ?? s.turn;
      for (const p of sides(ctx, a.side, 'self')) {
        if (a.freezeEffectLp) s.players[p].effectLpFrozenUntil = Math.max(s.players[p].effectLpFrozenUntil ?? -1, untilTurn ?? s.turn);
        if (a.damageRule) {
          if (a.duration === 'attack' && s.attack) (s.attack.damageRules ??= []).push({ player: p, rule: a.damageRule });
          else (s.players[p].damageRules ??= []).push({ rule: a.damageRule, untilTurn: untilTurn ?? s.turn, used: 0, transferred: 0 });
        }
      }
      break;
    }
    case 'revealHand': {
      if (a.guessPreviousAttribute && resolving) {
        const summoned = resolving.previousActionEvents?.find(event => event.type === 'specialSummoned')?.card;
        if (summoned === undefined || !s.cards[summoned]) break;
        const attributes = ['earth', 'water', 'fire', 'wind', 'light', 'dark', 'divine'];
        if (pick?.attributeGuess === undefined) {
          s.log.push('Đoán thuộc tính: 1 Đất, 2 Nước, 3 Lửa, 4 Gió, 5 Ánh sáng, 6 Bóng tối, 7 Thần.');
          s.prompt = { id: s.nextUid++, player: (1 - ctx.controller) as PlayerId, kind: 'mode',
            options: attributes.map((_, index) => index), min: 1, max: 1, context: { guessAttribute: true } };
          return [];
        }
        const actual = defOf(s, summoned).attribute;
        const legacy: Record<string, string> = { dat: 'earth', nuoc: 'water', lua: 'fire', gio: 'wind',
          'anh-sang': 'light', 'bong-toi': 'dark', than: 'divine' };
        revealCards(s, [summoned], 'both');
        if (attributes[pick.attributeGuess] !== (legacy[actual ?? ''] ?? actual))
          events.push(...drawCards(s, ctx.controller, 1, ctx.source));
        break;
      }
      if (!a.reveal) {
        for (const p of sides(ctx, a.side, 'opponent'))
          s.log.push(`${who(p)} lộ bài trên tay: ${s.players[p].hand.map(u => defOf(s, u).name).join(', ') || '(trống)'}.`);
        break;
      }
      const eligible = targets.filter(u => !a.target?.filter || matches(s, ctx.controller, u, a.target.filter, ctx.source));
      revealCards(s, eligible, a.reveal.audience === 'both' ? 'both' : ctx.controller);
      const matched = eligible.filter(u => matches(s, ctx.controller, u, a.reveal!.filter ?? {}, ctx.source));
      if (!matched.length) break;
      for (const u of matched) {
        if (a.reveal.lock === 'setting') s.cards[u].settingLockedUntil = untilTurn ?? s.turn;
        if (a.reveal.lock === 'activation') s.cards[u].activationLockedUntil = untilTurn ?? s.turn;
      }
      if (a.reveal.onMatch) events.push(...runAction(s, { ...ctx, targets: matched, targetSeqs: seqsOf(s, matched) }, a.reveal.onMatch));
      break;
    }
    case 'coinFlip': {
      let heads = 0;
      const flips = a.count ?? 1;
      for (let i = 0; i < flips; i++) {
        const [r, n] = nextRandom(s.rng);
        s.rng = n;
        if (r < 0.5) heads++;
      }
      collectCoinHeads(s, ctx.controller, heads);
      ctx.roll = heads;
      s.log.push(flips === 1 ? `Tung đồng xu: ${heads ? 'ngửa' : 'sấp'}.` : `Tung ${flips} đồng xu: ${heads} ngửa, ${flips - heads} sấp.`);
      break;
    }
    case 'dieRoll': {
      if (a.chooseDieWhen && resolving && evalCondition(s, ctx.controller, a.chooseDieWhen, ctx.source)) {
        if (pick?.chosenDie === undefined) {
          s.prompt = { id: s.nextUid++, player: ctx.controller, kind: 'mode', options: [1, 2, 3, 4, 5, 6],
            min: 1, max: 1, context: { chosenDie: true } };
          return [];
        }
        ctx.roll = pick.chosenDie;
        s.log.push('Chọn mặt xúc xắc: ' + ctx.roll + '.');
        break;
      }
      const [r, n] = nextRandom(s.rng);
      s.rng = n;
      ctx.roll = Math.floor(r * 6) + 1;
      s.log.push(`Gieo xúc xắc: ${ctx.roll}.`);
      break;
    }
    case 'placeSpellTrap':
      for (const u of targets) {
        if (defOf(s, u).kind === 'monster' || !s.players[ctx.controller].stz.includes(null)
          || (!a.faceDown && !faceUpGroupOpen(s, ctx.controller, u))) continue;
        const from = s.cards[u].zone;
        events.push(...moveCard(s, u, 'stz', { faceUp: !a.faceDown, controller: ctx.controller }));
        if (a.activateSetThisTurn) s.cards[u].activateSetThisTurn = true;
        if (from === 'deck') shuffleDeck(s, s.cards[u].owner);
      }
      break;
    case 'fusionSummon': {
      const afterZonePrompt = !!s.resolving?.pick?.sent; // nguyên liệu đã gửi trước prompt zone: triệu hồi vẫn cùng bước đó
      events.push(...runFusion(s, ctx, a.fusion ?? {}));
      if (afterZonePrompt) return events;
      break;
    }
    case 'ritualSummon': {
      const afterZonePrompt = !!s.resolving?.pick?.sent; // như fusionSummon
      events.push(...runRitual(s, ctx, a.ritual ?? { levelMode: 'atLeast' }));
      if (afterZonePrompt) return events;
      break;
    }
    case 'attachMaterial': {
      const host = attachmentHost ?? ctx.source;
      const top = s.players[ctx.controller].deck[0];
      if (s.cards[host]?.zone === 'mmz' || s.cards[host]?.zone === 'emz')
        events.push(...attach(s, host, a.attachment?.topDeck ? (top === undefined ? [] : [top]) : targets));
      break;
    }
    case 'xyzSummon':
      if (a.xyz) events.push(...runXyzEffect(s, ctx, a.xyz));
      break;
    case 'detachMaterial': {
      if (a.detachAllFromTargets) {
        for (const u of onField) events.push(...detach(s, u, [...s.cards[u].overlay]));
        break;
      }
      if (a.target?.filter?.attachedTo) {
        for (const u of targets) {
          const host = hostOf(s, u);
          if (host !== undefined) events.push(...detach(s, host, [u]));
        }
        if (ctx.isCost) for (const event of events) if (event.type === 'detached') event.reason = 'cost';
        break;
      }
      const host = s.cards[ctx.source];
      if (!host) break;
      // Cost: người chơi đã chọn nguyên liệu ở prompt 'cost' (activate.ts). Không chọn thì tháo các nguyên liệu gắn sớm nhất.
      const picked = targets.filter(u => host.overlay.includes(u));
      const list = a.target ? picked : ctx.isCost && picked.length ? picked.slice(0, amount()) : host.overlay.slice(0, amount());
      events.push(...detach(s, ctx.source, list).map(e => ctx.isCost && e.type === 'detached' ? { ...e, reason: 'cost' as const } : e));
      break;
    }
    case 'placeInPendulumZone':
      for (const u of targets) {
        // shortcut: luôn chọn ô trái trước, nâng thành prompt khi lá nào cần chọn bên
        const index = PENDULUM_ZONES.find(i => s.players[ctx.controller].stz[i] === null);
        if (index === undefined || !defOf(s, u).pendulum) continue;
        const { zone, owner } = s.cards[u];
        events.push(...moveCard(s, u, 'stz', { index, faceUp: true, controller: ctx.controller }));
        if (zone === 'deck') shuffleDeck(s, owner);
        s.log.push(`${who(ctx.controller)} đặt ${defOf(s, u).name} vào Vùng Pendulum.`);
      }
      break;
    case 'winGame':
      s.winner = ctx.controller;
      s.log.push(`${who(ctx.controller)} thắng nhờ hiệu ứng đặc biệt!`);
      break;
  }
  if (a.type === 'specialSummon' || a.type === 'summonToken') {
    const cards = events.flatMap(e => e.type === 'specialSummoned' && e.card !== undefined ? [e.card] : []);
    if (cards.length > 1) for (const e of events)
      if (e.type === 'summoned' || e.type === 'specialSummoned') e.cards = cards;
  }
  for (const e of events) if (e.type === 'addedToHand' || e.type === 'drew') {
    e.reason = ctx.isCost ? 'cost' : 'effect';
    e.source ??= ctx.source;
  }
  for (const event of events) if (event.type === 'leftField' && event.card !== undefined && event.reason === undefined) {
    event.source = ctx.source;
    event.causedBy = ctx.controller;
    event.reason = ctx.isCost ? 'cost' : 'effect';
  }
  if (events.length) events[0] = { ...events[0], stepStart: true }; // mọi thứ một action làm là cùng một bước
  return events;
}
