import type { ActionDef, CardDef, EffectDef, EventPattern, TargetSpec } from '../cards/schema';
import { matchesResolvedChain } from './chainRecord';
import { activationKindBlocked, recordActivation } from './activationRules';
import { IllegalActionError } from './apply';
import { givePriority } from './chain';
import { canBanish, canPayLp, currentLevel, hasStatic, graveEffectsBlocked, liveContinuous, monsterActivationBlocked } from './continuous';
import { newestOpponentDamage, handResponsePermit } from './responseLinks';
import { runAction, seqsOf } from './effects/actions';
import { canUseStandProcedure } from './standUnion';
import { evalCondition } from './effects/condition';
import { canPayCounters, countersOn } from './effects/counters';
import { candidates, currentName, defOf, faceUpGroupOpen, isNegated, kindOf, matches, monsterEffectsAvailable, nameActivationBlocked, resolutionOptions, targetCapacity } from './effects/filter';
import { canUseMaterial } from './materials';
import { effectTributeOptions } from './summon';
import { fusionOptions } from './fusion';
import { violatesSummonLimit } from './summonLimits';
import { chainEffect, effectAt, inPendulumZone, PENDULUM_BASE } from './pendulum';
import { ritualOptions } from './ritual';
import { xyzEffectOptions } from './xyz';
import type { ChainLink, GameEvent, GameState, PlayerId, Zone } from './types';
import { openMmz, moveCard } from './zones';

const STAT_CHANGES = ['changeStat', 'setStat', 'swapStats'];

/** Phép thường/Sân/Duy trì/ignition: 1. Phép Nhanh, bẫy, quick của quái: 2. Bẫy Phản: 3. */
export function speedOf(def: CardDef, eff: EffectDef): 1 | 2 | 3 {
  if (def.kind === 'trap') return def.subtype === 'counter' ? 3 : 2;
  if (def.kind === 'spell') return def.subtype === 'quickplay' || eff.type === 'quick' ? 2 : 1;
  return eff.type === 'quick' ? 2 : 1;
}

/** Event e có khớp mẫu `when` không, nhìn từ người điều khiển p của lá uid. */
const ACTIVATION_EVENTS = ['activated', 'activateSpell', 'activateTrap', 'activateMonsterEffect'];

function announcedDestructionTargets(s: GameState, link: ChainLink, actions: readonly ActionDef[]): number[] {
  const hits = new Set<number>();
  for (const action of actions) {
    if (action.type !== 'destroy' || action.chooseOnResolve
      || !evalCondition(s, link.controller, action.condition, link.uid)) continue;
    const spec = action.target;
    const candidates = !spec || spec.select === 'chosen'
      ? link.targets.filter((uid, index) => s.cards[uid]?.moveSeq === link.targetSeqs[index])
      : spec.select === 'all' ? Object.keys(s.cards).map(Number)
      : spec.select === 'self' ? [link.uid] : [];
    for (const target of candidates) if (s.cards[target]
      && ['mmz', 'emz', 'stz', 'field'].includes(s.cards[target].zone)
      && matches(s, link.controller, target, spec?.filter ?? {}, link.uid)) hits.add(target);
  }
  return [...hits];
}

/** Thêm event của link mới: giữ event gốc của thời điểm (vd. attackDeclared), bỏ event kích hoạt của link cũ
 *  để phản hồi "khi kích hoạt" chỉ nối được vào link ngay dưới. */
export function pushLinkEvents(s: GameState, events: GameEvent[]): void {
  s.eventsThisStep = [...s.eventsThisStep.filter(e => !ACTIVATION_EVENTS.includes(e.type) && e.type !== 'targetedByEffect'), ...events];
}

function actionMayAffectPlayer(s: GameState, link: ChainLink, action: ActionDef, player: PlayerId): boolean {
  if (action.type === 'discard' && action.target?.select === 'chosen' && !action.chooseOnResolve)
    return link.targets.some(uid => s.cards[uid]?.controller === player);
  if (['discard', 'mill', 'loseLP', 'damage'].includes(action.type)) {
    const side = action.side ?? (action.type === 'damage' ? 'opponent' : 'self');
    return side === 'both' || (side === 'self' ? link.controller === player : link.controller !== player);
  }
  if (action.target?.select === 'chosen' && !action.chooseOnResolve)
    return link.targets.some(uid => s.cards[uid]?.controller === player);
  const side = action.target?.filter?.side;
  return side === undefined || side === 'any' || (side === 'self' ? link.controller === player : link.controller !== player);
}

export function eventMatches(s: GameState, p: PlayerId, uid: number, w: EventPattern, e: GameEvent): boolean {
  if (e.type !== w.event && !(w.countDrawAsAddition && w.event === 'addedToHand' && e.type === 'drew')) return false;
  if (w.deckAdditionNumber !== undefined
    && (w.outsideDraw ? e.outsideDrawAdditionNumber : e.deckAdditionNumber) !== w.deckAdditionNumber) return false;
  if (w.by === 'self' && e.player !== p) return false;
  if (w.by === 'opponent' && e.player === p) return false;
  if (w.activationOrdinal !== undefined && s.players[e.player].activationsThisTurn !== w.activationOrdinal) return false;
  if (w.repeatedActivationName && (e.card === undefined || (s.players[e.player].activationNameCounts?.[currentName(s, e.card)] ?? 0) < 2)) return false;
  if (w.firstDamageActivation && s.players[e.player].damageActivationsThisTurn !== 1) return false;
  if (w.destructionReplacement && !e.destructionReplacement) return false;
  if (w.linkUpgrade && !e.linkUpgrade) return false;
  if (w.leftFaceDown && !e.leftFaceDown) return false;
  if (w.cardOwner && e.card !== undefined) {
    const owner = e.cardOwner ?? s.cards[e.card]?.owner;
    if (owner === undefined || (owner === p) !== (w.cardOwner === 'self')) return false;
  }
  if (w.causedByOpponent && (e.causedBy === undefined || p === e.causedBy)) return false;
  if (w.nameInGrave && (e.card === undefined || !s.cards[e.card]
    || !s.players[w.nameInGrave === 'self' ? p : 1 - p].gy.some(uid => uid !== e.card
      && defOf(s, uid).id === defOf(s, e.card!).id))) return false;
  if (w.formerController && (e.formerController === undefined || (e.formerController === p) !== (w.formerController === 'self'))) return false;
  if (w.activation !== undefined && w.activation !== e.activation) return false;
  if (w.respondingToSelf && s.chain.at(-2)?.controller !== p) return false;
  if (w.flipMethod !== undefined && w.flipMethod !== e.flipMethod) return false;
  if (w.linkAction) {
    const link = s.chain.at(-1);
    if (!ACTIVATION_EVENTS.includes(e.type) || !link || link.uid !== e.card) return false;
    const effect = chainEffect(s, link);
    const actions = link.mode === undefined ? effect?.actions : effect?.modes?.[link.mode]?.actions;
    const rule = w.linkAction;
    if (rule.destruction && announcedDestructionTargets(s, link, actions ?? [])
      .filter(target => matches(s, p, target, rule.destruction!.filter ?? {}, uid)).length < rule.destruction.min) return false;
    const checked = [...(rule.from === 'effect' ? [] : effect?.cost ?? []),
      ...(rule.from === 'cost' ? [] : actions ?? [])];
    const attachedLock = rule.opponentLock && link.controller !== p && (effect?.stopOpponentMonsterEffectsThisTurn
      || effect?.stopOpponentHandMonsterEffects || effect?.blockDeclaredActivationKind);
    if (!attachedLock && !checked.some(action => rule.types.includes(action.type)
      && (!rule.statChangeOnly || !action.changeLevel)
      && (!rule.affectsResponder || actionMayAffectPlayer(s, link, action, p))
      && (!rule.opponentLock || (action.type === 'endBattlePhase' ? !action.skipNextOwnBattle && !action.skipOwnBattleTurn : link.controller !== p))
      && (rule.counter === undefined || rule.counter === action.counter)
      && (!rule.damageToResponder || (action.side ?? 'opponent') !== 'self'))) return false;
  }
  if (w.boundTargetLeft) {
    const bound = s.cards[uid]?.boundTarget;
    if (!bound || bound.uid !== e.card || bound.seq !== e.previousMoveSeq) return false;
  }
  if (w.asCost && e.reason !== 'cost') return false;
  if (w.asEffect && e.reason !== 'effect') return false;
  if (w.reactions && (!e.reaction || !w.reactions.includes(e.reaction))) return false;
  if (w.tokenDestroyed && !e.tokenDestroyed) return false;
  if (w.direct && s.attack?.target !== null) return false;
  if (w.counter && w.counter !== e.counter) return false;
  if ((w.cry && !e.cry) || (w.counterReachedZero && !e.counterReachedZero)) return false;
  if (w.winnerBelowLoser && !e.battleComparison?.[w.winnerBelowLoser]) return false;
  if (w.battleOpponent && (e.battleOpponent === undefined || !matches(s, p, e.battleOpponent, w.battleOpponent, uid))) return false;
  if (w.materialFor && e.materialFor !== w.materialFor) return false;
  if (w.host && (e.host === undefined || !matches(s, p, e.host, w.host, uid))) return false;
  if (w.amount && (e.amount === undefined || e.amount < w.amount.min || e.amount > (w.amount.max ?? Infinity))) return false;
  if (w.source && (e.source === undefined || !matches(s, p, e.source, w.source, uid))) return false;
  if (w.cardCount) {
    const n = cardsInEvent(e)?.length ?? 0;
    if (n < w.cardCount.min || n > (w.cardCount.max ?? Infinity)) return false;
  }
  if (w.minCountersBefore) {
    const { name, min } = w.minCountersBefore;
    if (!e.countersBefore || !Object.hasOwn(e.countersBefore, name) || e.countersBefore[name] < min) return false;
  }
  if (w.from && (!e.from || !(Array.isArray(w.from) ? w.from : [w.from]).includes(e.from))) return false;
  if (w.targets || w.targetCount || w.totalTargets !== undefined) {
    const link = s.chain.at(-1);
    if (!ACTIVATION_EVENTS.includes(e.type) || !link || link.uid !== e.card) return false;
    if (w.totalTargets !== undefined && link.targets.length !== w.totalTargets) return false;
    const count = link.targets.filter(target => matches(s, p, target, w.targets ?? {}, uid)).length;
    if (count < (w.targetCount?.min ?? 1) || count > (w.targetCount?.max ?? Infinity)) return false;
  }
  if (w.card === 'self') return e.card === uid;
  if (w.card) return e.card !== undefined && matches(s, p, e.card, w.card, uid);
  return true;
}

export const cardsInEvent = (event?: GameEvent): number[] | undefined =>
  event?.cards ?? (event?.card === undefined ? undefined : [event.card]);

/** Mục tiêu chọn lúc kích hoạt: target của hiệu ứng, hoặc action đầu tiên có target 'chosen' kèm filter (theo mode). */
function targetSpec(eff: EffectDef, mode: number | undefined, def: CardDef): TargetSpec | undefined {
  const acts = eff.modes ? eff.modes[mode ?? 0].actions : eff.actions ?? [];
  const t = eff.target ?? acts.find(a => !a.chooseOnResolve && a.target?.select === 'chosen' && a.target.filter)?.target;
  if (def.subtype === 'equip' && eff.type === 'activate') {
    return { select: 'chosen', count: 1, filter: { zone: ['mmz', 'emz'], ...t?.filter, kind: 'monster', faceUp: true } };
  }
  return t?.select === 'chosen' ? t : undefined;
}

/** Hiệu ứng (theo mode) có triệu hồi đặc biệt: mục tiêu chọn được phải qua luật Nomi. */
const summons = (eff: EffectDef, mode?: number): boolean =>
  (eff.modes ? eff.modes[mode ?? 0].actions : eff.actions ?? []).some(a => a.type === 'specialSummon');

const minTargets = (t: TargetSpec) => t.asManyAsPossible ? 1 : t.min ?? t.count ?? 1;

/** Cost cần người chơi chọn lá (vd. "bỏ 1 lá bạn chọn trên tay"). shortcut: chỉ hỗ trợ một action cost kiểu này mỗi hiệu ứng. */
function costSpec(s: GameState, uid: number, eff: EffectDef): (TargetSpec & { tribute?: true }) | undefined {
  for (const a of eff.cost ?? []) {
    if (!evalCondition(s, s.cards[uid].controller, a.condition, uid)) continue;
    if (a.target?.select === 'chosen') return { ...a.target, tribute: a.tribute };
    if (a.type === 'discard' && !a.target)
      return { select: 'chosen', count: typeof a.amount === 'number' ? a.amount : a.count ?? 1, filter: { side: 'self', zone: 'hand' } };
  }
}

/** Số nguyên liệu cost detachMaterial cần tháo khi phải hỏi chọn (lá có nhiều hơn số đó), không thì undefined. */
function detachChoice(s: GameState, uid: number, eff: EffectDef): number | undefined {
  const a = eff.cost?.find(c => c.type === 'detachMaterial' && !c.target);
  const n = a ? (a.count ?? 1) : 0;
  return a && s.cards[uid].overlay.length > n ? n : undefined;
}

/** Cost cần hỏi người chơi chọn lá (prompt 'cost') trước khi trả. */
export const costNeedsPrompt = (s: GameState, uid: number, eff: EffectDef): boolean =>
  !!costSpec(s, uid, eff) || detachChoice(s, uid, eff) !== undefined;

/** Lá chọn được, tính như sau khi kích hoạt: Phép/Bẫy kích hoạt từ tay đã rời tay nên không tự chọn chính nó. */
function pool(s: GameState, p: PlayerId, uid: number, t: TargetSpec & { tribute?: true }, forSummon = false, eventCards?: number[], forCost = false): number[] {
  const leavesHand = s.cards[uid].zone === 'hand' && defOf(s, uid).kind !== 'monster';
  return candidates(s, p, t.filter ?? {}, uid, forSummon, forCost)
    .filter(u => !(leavesHand && u === uid) && (!t.fromEventCards || eventCards?.includes(u))
      && (!t.tribute || (canUseMaterial(s, u, 'tribute') && ['mmz', 'emz'].includes(s.cards[u].zone))));
}

function legalEffectTargets(s: GameState, p: PlayerId, uid: number, options: number[], eff: EffectDef, mode?: number): number[] {
  const equips = [...s.players[0].stz, ...s.players[1].stz].filter(src => src !== null && s.cards[src].equippedTo === uid
    && defOf(s, src).effects.some(effect => effect.forbidEquippedTargets));
  if (equips.length) {
    const restrictions = liveContinuous(s).filter(({ src, eff }) => equips.includes(src) && eff.forbidEquippedTargets);
    options = options.filter(target => !restrictions.some(({ src, eff }) =>
      matches(s, s.cards[src].controller, target, eff.forbidEquippedTargets!, src)));
  }
  const acts = eff.modes ? eff.modes[mode ?? 0].actions : eff.actions ?? [];
  if (acts.some(a => a.type === 'banish' && !a.condition && (!a.target || a.target.select === 'chosen')))
    options = options.filter(u => canBanish(s, p, u));
  const spec = acts.find(a => a.type === 'xyzSummon' && !a.condition)?.xyz;
  if (spec?.mode === 'rankUp') return options.filter(u => xyzEffectOptions(s, p, spec, uid, u).length > 0);
  const search = acts.find(a => a.type === 'search' && a.sameLevelAsChosen);
  if (!search) return options;
  const levels = new Set(resolutionOptions(s, p, uid, search).map(u => currentLevel(s, u)).filter(level => level !== null));
  return options.filter(u => { const level = currentLevel(s, u); return level !== null && levels.has(level); });
}

/** Các mode (hoặc [0] khi không có mode) đang đủ mục tiêu để chọn. */
export function modeOptions(s: GameState, p: PlayerId, uid: number, eff: EffectDef, eventCards?: number[]): number[] {
  if (eff.summonLimit && violatesSummonLimit(s, p, eff.summonLimit)) return [];
  if (eff.cost?.some(a => a.type === 'payLP' && typeof a.amount === 'number' && evalCondition(s, p, a.condition, uid)
    && !canPayLp(s, p, a.amount))) return [];
  if (eff.cost?.some(a => a.type === 'removeCounter' && !canPayCounters(s, p, uid, a))) return [];
  const cost = costSpec(s, uid, eff);
  if (cost && targetCapacity(s, pool(s, p, uid, cost, false, undefined, true), cost) < minTargets(cost)) return [];
  return (eff.modes ? eff.modes.map((_, i) => i) : [0]).filter(m => {
    if (!evalCondition(s, p, eff.modes?.[m]?.condition, uid, undefined, eventCards)) return false;
    const t = targetSpec(eff, m, defOf(s, uid));
    const acts = eff.modes ? eff.modes[m].actions : eff.actions ?? [];
    if (s.players[p].scrollLockedTurn === s.turn && acts.some(a => a.type === 'scrollDeck' && !a.condition)) return false;
    if (acts.some(a => a.type === 'equipMonster' && !a.condition) && !s.players[p].stz.includes(null)) return false;
    if (s.battleStep === 'damage' && eff.type !== 'trigger' && eff.type !== 'flip' && defOf(s, uid).subtype !== 'counter') {
      const beforeCalc = s.damageStep === 'start' || s.damageStep === 'beforeCalc';
      if (eff.when?.event !== 'destroyedByBattle'
        && !(eff.when?.event === 'battleDamage' && s.damageStep === 'afterCalc')
        && !(eff.when?.event === 'destroyed' && s.damageStep === 'end')
        && !(eff.mayPreventBattleDamage && beforeCalc)
        && !acts.some(a => a.type === 'negate' || (beforeCalc && STAT_CHANGES.includes(a.type)))) return false;
    }
    // Lá phải có lựa chọn cho action bắt buộc đầu tiên. Các action sau có thể dùng lá vừa bốc.
    const first = acts[0];
    if (first?.tributeSummon && !effectTributeOptions(s, p, first.tributeSummon).length) return false;
    if (first?.extraBattleTag && s.players[p].extraBattle?.turn === s.turn) return false;
    if (first?.summonToOpponent && !openMmz(s, p === 0 ? 1 : 0).length) return false;
    if (first?.compareTopLevels && s.players.some(player => !player.deck.length)) return false;
    if (first && ['sortTopCard', 'reorderTop', 'scrollDeck'].includes(first.type) && !first.condition
      && !s.players[first.side === 'opponent' ? (1 - p) as PlayerId : p].deck.length) return false;
    if (acts.some(a => a.type === 'setLive' && a.live && s.players[p].geminiLockedTurn === s.turn)) return false;
    if (first?.chooseOnResolve && first.target && !first.condition) {
      const available = resolutionOptions(s, p, uid, first, eventCards)
        .filter(u => u !== uid || s.cards[uid].zone !== 'hand' || defOf(s, uid).kind === 'monster');
      if (targetCapacity(s, available, first.target) < minTargets(first.target)) return false;
    }
    // Dung hợp: phải có ít nhất 1 quái Fusion làm được ngay lúc kích hoạt.
    if (acts.some(a => a.type === 'fusionSummon' && !fusionOptions(s, p, a.fusion ?? {}, false, uid).length)) return false;
    // Nghi lễ: tương tự, phải có quái Ritual cùng tổ hợp vật tế ngay lúc kích hoạt.
    if (acts.some(a => a.type === 'ritualSummon' && !ritualOptions(s, p, a.ritual ?? { levelMode: 'atLeast' }, defOf(s, uid).id).length)) return false;
    if (acts.some(a => a.type === 'xyzSummon' && a.xyz && !a.condition && a.xyz.mode !== 'rankUp'
      && !xyzEffectOptions(s, p, a.xyz, uid).length)) return false;
    return !t || targetCapacity(s, legalEffectTargets(s, p, uid, pool(s, p, uid, t, summons(eff, m), eventCards), eff, m),
      t) >= minTargets(t);
  });
}

/** Khoá theo tên hoặc theo lần lá vào sân. */
export function copiedSpellTargets(s: GameState, p: PlayerId, uid: number, effect: EffectDef, mode: number) {
  const spec = targetSpec(effect, mode, defOf(s, uid));
  if (!spec) return;
  const options = legalEffectTargets(s, p, uid, pool(s, p, uid, spec, summons(effect, mode)), effect, mode);
  return { ...spec, options, min: minTargets(spec), max: Math.min(spec.count ?? 1, targetCapacity(s, options, spec)) };
}

export function effectUseKey(s: GameState, uid: number, effectIndex: number, eff: EffectDef): string {
  if (eff.playerUseGroup) return `player:${eff.useGroup}`;
  const key = eff.useGroup ?? effectIndex;
  return eff.oncePerTurn === 'card'
    ? `#${uid}:${s.cards[uid].moveSeq}:${key}`
    : `${defOf(s, uid).id}:${key}`;
}

/**
 * p có kích hoạt được hiệu ứng effectIndex của lá uid lúc này không.
 * Không có priority: chỉ người đang có lượt, chain trống. Có priority: chỉ người giữ priority, speed ≥ max(2, speed link trên cùng).
 */
export function canActivate(s: GameState, p: PlayerId, uid: number, effectIndex: number): boolean {
  const c = s.cards[uid];
  if (!c || s.winner !== null || c.controller !== p || nameActivationBlocked(s, p, uid) || (c.activationLockedUntil ?? -1) >= s.turn
    || (c.zone === 'gy' && graveEffectsBlocked(s, p))) return false;
  const def = defOf(s, uid);
  const eff = effectAt(def, effectIndex);
  if (!eff || eff.unavailableNormally || !monsterEffectsAvailable(s, uid) || activationKindBlocked(s, p, kindOf(s, uid))) return false;
  if (eff.type === 'activate' && !faceUpGroupOpen(s, p, uid)) return false;
  if (eff.standProcedure && !canUseStandProcedure(s, uid, eff.standProcedure)) return false;
  const attacker = s.attack ? s.cards[s.attack.attacker] : undefined;
  if (def.kind === 'trap' && eff.type === 'activate' && attacker && attacker.controller !== p
    && (attacker.zone === 'mmz' || attacker.zone === 'emz')
    && (hasStatic(s, attacker.uid, 'attackPreventsOpponentTraps')
      || s.players[attacker.controller].attackerTrapLockTurn === s.turn)) return false;
  if (def.kind === 'trap' && eff.type === 'activate' && s.players[p].trapsLockedTurn === s.turn) return false;
  if (['stz', 'field'].includes(c.zone) && hasStatic(s, uid, 'cannotActivateEffects')) return false;
  const speed = speedOf(def, eff);

  if (s.prompt && s.prompt.kind !== 'priority') return false;
  if (s.priority !== null) {
    if (s.priority !== p || speed < Math.max(2, s.chain[s.chain.length - 1]?.speed ?? 2)) return false;
  } else if (p !== s.turnPlayer || s.chain.length) return false;
  if (speed === 1 && s.phase !== 'main1' && s.phase !== 'main2') return false;
  if (effectIndex >= PENDULUM_BASE) {
    // Hiệu ứng Pendulum: chỉ ở ô Pendulum; ignition Tốc độ 1, quick Tốc độ 2 (speedOf).
    if (!inPendulumZone(s, uid) || isNegated(s, uid) || (eff.type !== 'ignition' && eff.type !== 'quick')) return false;
  } else if (inPendulumZone(s, uid)) return false; // ở ô Pendulum thì hiệu ứng quái không có hiệu lực
  else if (def.kind === 'monster') {
    if (eff.type !== 'ignition' && eff.type !== 'quick') return false;
    // from: vùng lá phải đang ở (vd hand trap); không khai báo thì chỉ dùng trên sân.
    const from: Zone[] = eff.from === undefined ? ['mmz', 'emz'] : Array.isArray(eff.from) ? eff.from : [eff.from];
    if (!from.includes(c.zone) || (eff.faceDownOnly && c.zone !== 'mmz' && c.zone !== 'emz')) return false;
    if ((c.zone === 'mmz' || c.zone === 'emz')
      && (c.faceUp === !!eff.faceDownOnly || isNegated(s, uid) || hasStatic(s, uid, 'cannotActivateEffects'))) return false;
  } else if (eff.type === 'ignition' || eff.type === 'quick') {
    const from = eff.from === undefined ? ['field', 'stz'] : Array.isArray(eff.from) ? eff.from : [eff.from];
    if (!from.includes(c.zone) || (['field', 'stz'].includes(c.zone) && (!c.faceUp || isNegated(s, uid)))) return false;
  } else {
    if (eff.type !== 'activate') return false;
    if (def.subtype === 'field' && liveContinuous(s).some(({ src, eff }) =>
      eff.blockOpponentFieldSpells && s.cards[src].controller !== p)) return false;
    if (c.zone === 'hand') {
      const permit = handResponsePermit(s, p, uid);
      if (def.kind === 'trap' && !permit && !hasStatic(s, uid, 'activateTrapFromHand')
        && !(Array.isArray(eff.from) ? eff.from.includes('hand') : eff.from === 'hand')) return false;
      if (def.subtype === 'quickplay' && p !== s.turnPlayer && !permit) return false;
      if (def.subtype !== 'field' && !s.players[p].stz.includes(null)) return false;
    } else if (c.zone === 'stz' || c.zone === 'field') {
      if (c.faceUp) return false;
      if ((def.kind === 'trap' || def.subtype === 'quickplay') && !(c.setTurn !== null
        && (c.setTurn < s.turn || c.activateSetThisTurn))) return false;
    } else return false;
  }

  if (eff.oncePerTurn && s.players[p].usedOnce.includes(effectUseKey(s, uid, effectIndex, eff))) return false;
  if (eff.oncePerDuel && s.players[p].usedOncePerDuel?.includes(`${def.id}:${effectIndex}`)) return false;
  if (monsterActivationBlocked(s, p, uid)) return false;
  const event = eff.when ? s.eventsThisStep.find(e => eventMatches(s, p, uid, eff.when!, e)) : undefined;
  if (eff.when && (!event || (eff.when.event === 'summoning' && !s.pendingSummon))) return false;
  if (eff.afterResolvedDamageByOpponent && !newestOpponentDamage(s, p)) return false;
  if (eff.afterChain && (!s.completedChain || !matchesResolvedChain(s.completedChain, p, eff.afterChain))) return false;
  if (!evalCondition(s, p, eff.condition, uid, undefined, cardsInEvent(event))) return false;
  if (s.pendingSummon && speed < 3) return false; // lúc đang triệu hồi chỉ Tốc độ 3 phản ứng được
  if (eff.cost?.some(a => a.type === 'detachMaterial' && !a.target && c.overlay.length < (a.count ?? 1))) return false;
  return !attackBlocksResponse(s, p) && modeOptions(s, p, uid, eff, cardsInEvent(event)).length > 0;
}

export function attackBlocksResponse(s: GameState, p: PlayerId): boolean {
  const attacker = s.attack && s.cards[s.attack.attacker];
  return !!attacker && attacker.controller !== p && hasStatic(s, attacker.uid, 'attackPreventsOpponentResponses');
}

/** Kích hoạt: lật/đặt lá, trả cost, thêm link vào chain, rồi hỏi mode/mục tiêu hoặc chuyển priority. */
export function activate(s: GameState, p: PlayerId, uid: number, effectIndex: number): GameEvent[] {
  if (!canActivate(s, p, uid, effectIndex)) throw new IllegalActionError('Không thể kích hoạt hiệu ứng này lúc này.');
  const c = s.cards[uid];
  const def = defOf(s, uid);
  const eff = effectAt(def, effectIndex)!;
  const event = eff.when ? s.eventsThisStep.find(e => eventMatches(s, p, uid, eff.when!, e)) : undefined;
  const eventAmount = eff.afterResolvedDamageByOpponent ? newestOpponentDamage(s, p)
    : eff.activationCounterAmount ? countersOn(c, eff.activationCounterAmount)
    : eff.afterChain?.countOpponentLinks ? s.completedChain?.byPlayer[1 - p] : event?.amount;
  const from = c.zone;
  if (from === 'hand') {
    const permit = handResponsePermit(s, p, uid);
    if (permit) permit.handResponseUsed = true;
  }
  s.prompt = null;
  s.priority = null;
  s.passes = 0; // kích hoạt mới thì đếm pass liên tiếp lại từ đầu

  const events: GameEvent[] = [];
  if (def.kind !== 'monster') {
    if (from === 'hand') events.push(...moveCard(s, uid, def.subtype === 'field' ? 'field' : 'stz', { faceUp: true }));
    else c.faceUp = true;
    if (eff.type === 'activate') c.activatedTurn = s.turn;
  }
  const pl = s.players[p];
  if (eff.standProcedure) {
    c.standProcedureTurn = s.turn;
    if (eff.standProcedure === 'equip' && from === 'hand') pl.standFromHandTurn = s.turn;
  }
  pl.activationsThisTurn++;
  if (eff.oncePerTurn) pl.usedOnce.push(effectUseKey(s, uid, effectIndex, eff));
  if (eff.oncePerDuel) (pl.usedOncePerDuel ??= []).push(`${def.id}:${effectIndex}`);
  s.log.push(`Người chơi ${p + 1} kích hoạt ${def.name}.`);
  const costPending = costNeedsPrompt(s, uid, eff); // cost cần chọn lá: hỏi prompt 'cost' rồi mới trả (continueActivation)
  const costEvents = costPending ? [] : payCost(s, uid, p, eff, []);
  events.push(...costEvents);
  const activation = eff.type === 'activate' ? 'card' : 'effect';
  events.push({ type: 'activated', player: p, card: uid, from, activation, stepStart: true },
    { type: activationEvent(s, uid), player: p, card: uid, from, activation });
  s.chain.push({ uid, effectIndex, controller: p, speed: speedOf(def, eff), sourceSeq: c.moveSeq,
    ...(c.identityChanges?.some(change => change.effects) && { effectSnapshot: eff }),
    ...((from === 'mmz' || from === 'emz') && { activatedFromField: true }),
    ...(events.some(e => e.type === 'sentToGrave' && e.card === uid) && { sentSourceAsCost: true }),
    ...(def.subtype === 'equip' && eff.type === 'activate' && { equipSeq: c.moveSeq }),
    targets: [], targetSeqs: [], negated: false, eventCard: event?.card, eventCards: cardsInEvent(event), eventHost: event?.host,
    eventAmount, costPending, ...(costEvents.length && { costEvents }) });
  continueActivation(s);
  return events;
}

/** Event kích hoạt theo loại lá lúc này (hiệu ứng Pendulum trong ô Pendulum là kích hoạt Phép). */
export function activationEvent(s: GameState, uid: number): 'activateSpell' | 'activateTrap' | 'activateMonsterEffect' {
  const k = kindOf(s, uid);
  return k === 'spell' ? 'activateSpell' : k === 'trap' ? 'activateTrap' : 'activateMonsterEffect';
}

export function payCost(s: GameState, uid: number, p: PlayerId, eff: EffectDef, targets: number[]): GameEvent[] {
  return (eff.cost ?? []).flatMap(a => runAction(s, { source: uid, controller: p, targets, targetSeqs: seqsOf(s, targets), isCost: true }, a));
}

/** Link không còn đủ lá để chọn (cost vừa trả / lá vừa rời tay lấy mất mục tiêu): bỏ link, Phép/Bẫy vào mộ, trả lại priority. */
function fizzle(s: GameState, link: ChainLink): void {
  s.chain.pop();
  const c = s.cards[link.uid];
  s.log.push(`${defOf(s, link.uid).name} không đủ mục tiêu, kích hoạt thất bại.`);
  if (defOf(s, link.uid).kind !== 'monster' && (c.zone === 'stz' || c.zone === 'field')) moveCard(s, link.uid, 'gy');
  if (link.trigger) return; // buildTriggerChain xếp tiếp / trao priority
  if (s.chain.length) givePriority(s, link.controller);
}

/** Link trên cùng còn thiếu mode/mục tiêu thì tạo prompt; đủ rồi thì chuyển priority cho đối thủ. */
export function continueActivation(s: GameState): void {
  const link = s.chain[s.chain.length - 1];
  const p = link.controller;
  const eff = chainEffect(s, link)!;
  const ask = (kind: 'mode' | 'target' | 'cost', options: number[], min: number, max: number, target?: TargetSpec) => {
    const context = target?.distinctNames || target?.sameLevel || target?.differentControllers
      ? { distinctNames: target?.distinctNames, sameLevel: target?.sameLevel, differentControllers: target?.differentControllers } : undefined;
    const player = kind === 'mode' && eff.modeChooser === 'opponent' ? (1 - p) as PlayerId : p;
    s.prompt = { id: s.nextUid++, player, kind, options, min, max, context };
  };
  const choose = (kind: 'cost' | 'target', t: TargetSpec & { tribute?: true }) => {
    const available = pool(s, p, link.uid, t, kind === 'target' && summons(eff, link.mode), link.eventCards, kind === 'cost');
    const options = kind === 'target' ? legalEffectTargets(s, p, link.uid, available, eff, link.mode) : available;
    const count = targetCapacity(s, options, t);
    return count < minTargets(t) ? fizzle(s, link) : ask(kind, options, minTargets(t), Math.min(count, t.count ?? 1), t);
  };
  if (link.costPending) {
    const cost = costSpec(s, link.uid, eff);
    if (cost) return choose('cost', cost);
    const n = detachChoice(s, link.uid, eff)!;
    return ask('cost', [...s.cards[link.uid].overlay], n, n); // chọn nguyên liệu cần tháo
  }
  if (eff.modeAfterTarget && eff.target && !link.targetsChosen) return choose('target', eff.target);
  if (eff.modes && link.mode === undefined) {
    const modes = modeOptions(s, p, link.uid, eff, link.eventCards);
    return modes.length ? ask('mode', modes, 1, 1) : fizzle(s, link);
  }
  const t = targetSpec(eff, link.mode, defOf(s, link.uid));
  if (t && !link.targetsChosen) return choose('target', t);
  if (eff.declareTargetName && link.targets[0] !== undefined) link.declaredTargetName = currentName(s, link.targets[0]);
  recordActivation(s, link);
  if (link.trigger && s.pendingTriggers.length) return; // buildTriggerChain xếp tiếp trigger còn lại
  givePriority(s, (1 - p) as PlayerId);
}
