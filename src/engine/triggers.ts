import type { DamageTiming } from '../cards/schema';
import { activationEvent, attackBlocksResponse, cardsInEvent, continueActivation, costNeedsPrompt, effectUseKey, eventMatches, modeOptions, payCost, pushLinkEvents, speedOf } from './activate';
import { givePriority } from './chain';
import { activationKindBlocked } from './activationRules';
import { matchesResolvedChain } from './chainRecord';
import { hasStatic, graveEffectsBlocked, monsterActivationBlocked } from './continuous';
import { runAction } from './effects/actions';
import { evalCondition } from './effects/condition';
import { defOf, isNegated, kindOf, matches, monsterEffectsAvailable, nameActivationBlocked } from './effects/filter';
import { effectAt, liveEffectIndices } from './pendulum';
import type { GameEvent, GameState, PendingTrigger, PlayerId } from './types';

export type { PendingTrigger };

const ON_FIELD = ['mmz', 'emz', 'stz', 'field'];

export function collectResolvedChainTriggers(s: GameState): void {
  const record = s.completedChain;
  if (!record || s.winner !== null) return;
  for (const source of Object.values(s.cards)) {
    if (!source.faceUp || !ON_FIELD.includes(source.zone) || isNegated(s, source.uid)) continue;
    const def = defOf(s, source.uid);
    for (const index of liveEffectIndices(s, source.uid)) {
      const effect = effectAt(def, index);
      if (effect?.type !== 'trigger' || !effect.afterChain || !matchesResolvedChain(record, source.controller, effect.afterChain)
        || attackBlocksResponse(s, source.controller)) continue;
      s.pendingTriggers.push({ uid: source.uid, controller: source.controller, effectIndex: index, optional: !!effect.optional,
        eventAmount: effect.afterChain.countOpponentLinks ? record.byPlayer[1 - source.controller] : undefined });
    }
  }
}

export function collectDamageStepTriggers(s: GameState, at: DamageTiming): void {
  const battle = s.attack;
  if (!battle || s.winner !== null) return;
  if (at === 'end') {
    for (const deferred of battle.deferredEndTriggers ?? []) {
      const source = s.cards[deferred.trigger.uid];
      if (source?.moveSeq === deferred.seq && source.controller === deferred.trigger.controller && source.faceUp)
        s.pendingTriggers.push(deferred.trigger);
    }
  }
  for (const card of Object.values(s.cards)) {
    if (!card.faceUp || !ON_FIELD.includes(card.zone) || isNegated(s, card.uid)) continue;
    const def = defOf(s, card.uid);
    for (const index of liveEffectIndices(s, card.uid)) {
      const effect = effectAt(def, index);
      const rule = effect?.damageStepTrigger;
      if (effect?.type !== 'trigger' || !rule || (rule.checkAtStart ? 'start' : rule.at) !== at || attackBlocksResponse(s, card.controller)) continue;
      if (rule.sourceMustFight && card.uid !== battle.attacker && card.uid !== battle.target) continue;
      if (rule.sourceRole && card.uid !== battle[rule.sourceRole === 'attacker' ? 'attacker' : 'target']) continue;
      if (rule.attacker && !matches(s, card.controller, battle.attacker, rule.attacker, card.uid)) continue;
      if (rule.defender && (battle.target === null || !matches(s, card.controller, battle.target, rule.defender, card.uid))) continue;
      const trigger: PendingTrigger = { uid: card.uid, controller: card.controller, effectIndex: index, optional: !!effect.optional,
        eventCard: rule.sourceRole === 'defender' ? battle.target ?? undefined : battle.attacker };
      if (rule.checkAtStart && rule.at === 'end')
        (battle.deferredEndTriggers ??= []).push({ trigger, seq: card.moveSeq });
      else s.pendingTriggers.push(trigger);
    }
  }
}

/**
 * Đưa trigger khớp các event vào s.pendingTriggers. Lá trên sân bị vô hiệu thì không kích hoạt.
 * Lá phải ngửa trên sân, trừ khi chính nó là lá của event (vd. đã vào mộ).
 * Trigger tuỳ chọn timing 'when' chỉ xếp khi event nằm ở bước cuối (index ≥ lastEventIndex); không thì lỡ thời điểm.
 * flip: trigger bắt buộc khi chính lá được lật.
 */
export function collectTriggers(s: GameState, events: GameEvent[], lastEventIndex: number): void {
  if (s.winner !== null) return;
  events.forEach((e, i) => {
    if (e.type === 'flipped' && e.card !== undefined) {
      const card = s.cards[e.card];
      const reward = card?.nextFlipReward;
      if (reward && card.faceUp) {
        delete card.nextFlipReward;
        if (s.cards[reward.source]) s.pendingTriggers.push({ uid: reward.source, effectIndex: reward.effect,
          controller: reward.player, optional: false, eventCard: card.uid });
      }
    }
    for (const c of Object.values(s.cards)) {
      const d = defOf(s, c.uid);
      liveEffectIndices(s, c.uid).forEach(k => {
        const eff = effectAt(d, k)!;
        const self = e.card === c.uid;
        const repeat = e.type === 'repeatSummonEffects' && self;
        const event = repeat ? { ...e, type: 'summoned' as const } : e;
        const hit = eff.type === 'flip' ? e.type === 'flipped' && self && (!eff.when || eventMatches(s, c.controller, c.uid, eff.when, e))
          : eff.type === 'trigger' && !!eff.when && eventMatches(s, c.controller, c.uid, eff.when, event);
        if (!hit || attackBlocksResponse(s, c.controller)) return;
        const selfMonster = self && d.kind === 'monster';
        const sentToGrave = selfMonster && e.type === 'sentToGrave';
        if (sentToGrave && (c.zone !== 'gy' || (e.cardSeq !== undefined && e.cardSeq !== c.moveSeq))) return;
        if (selfMonster
          && ((e.type === 'banished' && c.zone !== 'banished')
            || (e.type === 'returnedToDeck' && c.zone !== 'deck') || (e.type === 'flipped' && !ON_FIELD.includes(c.zone)))) return;
        if (!c.faceUp && self && (e.type === 'summoned' || e.type === 'specialSummoned')) return;
        if (ON_FIELD.includes(c.zone) && (isNegated(s, c.uid) || hasStatic(s, c.uid, 'cannotActivateEffects'))) return;
        if (eff.from !== undefined) {
          const zones = Array.isArray(eff.from) ? eff.from : [eff.from];
          if (!zones.includes(c.zone) || (ON_FIELD.includes(c.zone) && !c.faceUp)) return;
        } else if (!self && !(ON_FIELD.includes(c.zone) && c.faceUp)) return;
        const existing = s.pendingTriggers.find(t => t.uid === c.uid && t.effectIndex === k
          && (t.sourceSeq === undefined || t.sourceSeq === c.moveSeq));
        const amount = eff.when?.countMatches ? 1 : eff.when?.counterAmountBefore
          ? e.countersBefore?.[eff.when.counterAmountBefore] ?? 0 : e.amount;
        if (existing && (eff.when?.countMatches || eff.when?.sumAmounts)) {
          existing.eventAmount = (existing.eventAmount ?? 0) + (amount ?? 0);
          return;
        }
        if (existing && !['trapResolved', 'deckScrolled', 'scrolledTo'].includes(e.type)) return;
        const optional = repeat || (eff.type === 'trigger' && !!eff.optional);
        if (optional && !repeat && eff.timing !== 'if' && i < lastEventIndex) {
          s.log.push(`${defOf(s, c.uid).name} lỡ thời điểm.`);
          return;
        }
        s.pendingTriggers.push({ uid: c.uid, effectIndex: k, controller: c.controller, optional, eventCard: e.card, eventCards: cardsInEvent(e),
          eventHost: e.host, eventAmount: amount, ...(sentToGrave && { sourceSeq: c.moveSeq }) });
      });
    }
  });
}

export function watchesAtkChange(s: GameState): boolean {
  return Object.values(s.cards).some(card => card.faceUp && ON_FIELD.includes(card.zone)
    && defOf(s, card.uid).effects.some(effect => effect.afterOwnAtkGain || effect.afterOwnAtkZero));
}

export function collectAtkChangeTriggers(s: GameState, target: number, before: number, after: number): void {
  const controller = s.cards[target].controller;
  for (const card of Object.values(s.cards)) {
    if (!card.faceUp || card.controller !== controller || !ON_FIELD.includes(card.zone) || isNegated(s, card.uid)) continue;
    for (const index of liveEffectIndices(s, card.uid)) {
      const effect = effectAt(defOf(s, card.uid), index);
      if (effect?.type === 'trigger' && (effect.afterOwnAtkGain && after > before
        || effect.afterOwnAtkZero && card.uid === target && before > 0 && after === 0))
        s.pendingTriggers.push({ uid: card.uid, effectIndex: index, controller, optional: !!effect.optional, eventCard: target });
    }
  }
}

export function collectCoinHeads(s: GameState, player: PlayerId, heads: number): void {
  if (!heads) return;
  for (const card of Object.values(s.cards)) {
    if (!card.faceUp || card.controller !== player || !ON_FIELD.includes(card.zone) || isNegated(s, card.uid)) continue;
    for (const index of liveEffectIndices(s, card.uid)) {
      const effect = effectAt(defOf(s, card.uid), index);
      if (effect?.type !== 'trigger' || !effect.afterCoinHeads) continue;
      const pending = s.pendingTriggers.find(trigger => trigger.uid === card.uid && trigger.effectIndex === index);
      if (pending) pending.eventAmount = (pending.eventAmount ?? 0) + heads;
      else s.pendingTriggers.push({ uid: card.uid, effectIndex: index, controller: player, optional: !!effect.optional, eventAmount: heads });
    }
  }
}

/** LP do một hiệu ứng hay chi phí làm mất. Không ghi một lần hồi LP hoặc bị ngăn mất LP. */
export function collectLpLossTriggers(s: GameState, payer: PlayerId, causedBy: PlayerId, amount: number, cost: boolean): void {
  if (amount <= 0) return;
  for (const card of Object.values(s.cards)) {
    if (!card.faceUp || card.controller === payer || !ON_FIELD.includes(card.zone) || isNegated(s, card.uid)) continue;
    for (const index of liveEffectIndices(s, card.uid)) {
      const effect = effectAt(defOf(s, card.uid), index);
      const rule = effect?.afterOpponentLpLoss;
      if (effect?.type !== 'trigger' || !rule || (cost && !rule.includeCosts)
        || causedBy !== (rule.causedBy === 'self' ? card.controller : payer)
        || attackBlocksResponse(s, card.controller)) continue;
      s.pendingTriggers.push({ uid: card.uid, effectIndex: index, controller: card.controller,
        optional: !!effect.optional, eventAmount: amount });
    }
  }
}

/** Trigger còn kích hoạt được không: lá còn, chưa dùng oncePerTurn, condition đúng, đủ mục tiêu. */
function canTrigger(s: GameState, t: PendingTrigger): boolean {
  const c = s.cards[t.uid];
  if (!c || (t.sourceSeq !== undefined && t.sourceSeq !== c.moveSeq)) return false;
  if (!monsterEffectsAvailable(s, t.uid) || (ON_FIELD.includes(c.zone) && hasStatic(s, t.uid, 'cannotActivateEffects'))) return false;
  if (c.zone === 'gy' && graveEffectsBlocked(s, t.controller)) return false;
  if (monsterActivationBlocked(s, t.controller, t.uid) || nameActivationBlocked(s, t.controller, t.uid) || activationKindBlocked(s, t.controller, kindOf(s, t.uid))) return false;
  const def = defOf(s, t.uid);
  const eff = effectAt(def, t.effectIndex)!;
  if (eff.from !== undefined && !(Array.isArray(eff.from) ? eff.from : [eff.from]).includes(c.zone)) return false;
  const count = eff.afterOpponentLpLoss?.maxPerTurn;
  const used = s.players[t.controller].usedOnce;
  const key = effectUseKey(s, t.uid, t.effectIndex, eff);
  return !(eff.oncePerTurn && used.includes(key))
    && (count === undefined || used.filter(entry => entry === key).length < count)
    && !(eff.oncePerDuel && s.players[t.controller].usedOncePerDuel?.includes(`${def.id}:${t.effectIndex}`))
    && evalCondition(s, t.controller, eff.condition, t.uid, undefined, t.eventCards) && modeOptions(s, t.controller, t.uid, eff, t.eventCards).length > 0;
}

/** Đặt trigger lên chain: trả cost, thêm link rồi hỏi mode/mục tiêu. */
function pushTrigger(s: GameState, t: PendingTrigger): void {
  const c = s.cards[t.uid];
  const def = defOf(s, t.uid);
  const eff = effectAt(def, t.effectIndex)!;
  const p = t.controller;
  const pl = s.players[p];
  const key = effectUseKey(s, t.uid, t.effectIndex, eff);
  pl.activationsThisTurn++;
  if (eff.oncePerTurn || eff.afterOpponentLpLoss) pl.usedOnce.push(key);
  if (eff.oncePerDuel) (pl.usedOncePerDuel ??= []).push(`${def.id}:${t.effectIndex}`);
  s.log.push(`Hiệu ứng của ${def.name} (Người chơi ${p + 1}) được kích hoạt.`);
  const costPending = costNeedsPrompt(s, t.uid, eff); // hỏi prompt 'cost' trong continueActivation
  const events: GameEvent[] = costPending ? [] : payCost(s, t.uid, p, eff, []);
  const costEvents = [...events];
  events.push({ type: 'activated', player: p, card: t.uid, from: c.zone, activation: 'effect' },
    { type: activationEvent(s, t.uid), player: p, card: t.uid, from: c.zone, activation: 'effect' });
  pushLinkEvents(s, events); // đối thủ phản hồi được việc kích hoạt (không sửa mảng event của action)
  s.chain.push({ uid: t.uid, effectIndex: t.effectIndex, controller: p, speed: speedOf(def, eff), targets: [], targetSeqs: [], negated: false,
    ...(c.identityChanges?.some(change => change.effects) && { effectSnapshot: eff }),
    ...((c.zone === 'mmz' || c.zone === 'emz') && { sourceSeq: c.moveSeq, activatedFromField: true }),
    ...(events.some(e => e.type === 'sentToGrave' && e.card === t.uid) && { sentSourceAsCost: true }),
    eventCard: t.eventCard, eventCards: t.eventCards, eventHost: t.eventHost, eventAmount: t.eventAmount, trigger: true, costPending, ...(costEvents.length && { costEvents }) });
  continueActivation(s);
}

/**
 * Xếp trigger đang chờ lên chain theo SEGOC: bắt buộc người có lượt, bắt buộc đối thủ, tuỳ chọn người có lượt, tuỳ chọn đối thủ.
 * Tuỳ chọn thì hỏi optionalTrigger; một người có ≥ 2 trigger cùng nhóm thì hỏi triggerOrder. Xếp xong thì trao priority.
 * Chỉ chạy khi không có prompt nào đang chờ; respond gọi lại qua applyAction.
 */
export function buildTriggerChain(s: GameState): void {
  while (s.winner === null && !s.prompt && s.pendingTriggers.length) {
    // Trigger không kích hoạt được (vd. không có mục tiêu) thì bỏ, không tính vào thứ tự.
    for (const t of s.pendingTriggers.filter(t => !canTrigger(s, t)))
      if (s.cards[t.uid]) s.log.push(`Hiệu ứng của ${defOf(s, t.uid).name} không kích hoạt được.`);
    const pend = (s.pendingTriggers = s.pendingTriggers.filter(t => canTrigger(s, t)));
    if (!pend.length) break;
    const tp = s.turnPlayer, opp = (1 - tp) as PlayerId;
    const groups: [PlayerId, boolean][] = [[tp, false], [opp, false], [tp, true], [opp, true]];
    const [p, opt] = groups.find(([q, o]) => pend.some(t => t.controller === q && t.optional === o))!;
    const idx = pend.flatMap((t, i) => (t.controller === p && t.optional === opt ? [i] : []));
    const ask = idx.find(i => opt && !pend[i].accepted);
    if (ask !== undefined) {
      s.prompt = { id: s.nextUid++, player: p, kind: 'optionalTrigger', options: [ask], min: 0, max: 1,
        context: { uid: pend[ask].uid, effectIndex: pend[ask].effectIndex } };
      return;
    }
    if (idx.length >= 2 && !idx.every(i => pend[i].ordered)) {
      s.prompt = { id: s.nextUid++, player: p, kind: 'triggerOrder', options: idx, min: idx.length, max: idx.length,
        context: idx.map(i => pend[i].uid) };
      return;
    }
    pushTrigger(s, pend.splice(idx[0], 1)[0]);
  }
  const top = s.chain[s.chain.length - 1];
  if (s.winner === null && !s.prompt && top && s.priority === null) givePriority(s, (1 - top.controller) as PlayerId);
}

/** Trả lời optionalTrigger (chọn [i] = có, [] = không) hoặc triggerOrder (thứ tự chọn = thứ tự xếp lên chain). */
export function respondTrigger(s: GameState, kind: 'optionalTrigger' | 'triggerOrder', options: number[], choice: number[]): void {
  const pend = s.pendingTriggers;
  if (kind === 'optionalTrigger') {
    if (choice.length) pend[options[0]].accepted = true;
    else pend.splice(options[0], 1);
    return;
  }
  const picked = choice.map(i => ({ ...pend[i], ordered: true }));
  const rest = pend.filter((_, i) => !options.includes(i));
  rest.splice(Math.min(...options), 0, ...picked);
  s.pendingTriggers = rest;
}

/** Thắng đặc biệt: lá trên tay có continuous + checkAlways mà condition đúng thì chạy actions ngay, không qua chain. */
export function checkSpecialWin(s: GameState): void {
  for (const p of [0, 1] as PlayerId[])
    for (const u of [...s.players[p].hand]) {
      if (s.winner !== null) return;
      for (const eff of defOf(s, u).effects)
        if (eff.type === 'continuous' && eff.checkAlways && evalCondition(s, p, eff.condition, u))
          for (const a of eff.actions ?? []) runAction(s, { source: u, controller: p, targets: [], targetSeqs: [] }, a);
    }
}

/**
 * Đầu bước cuối trong danh sách event: bỏ event dọn chain ở cuối, rồi lùi về mốc stepStart gần nhất
 * (mọi event của một action là cùng một bước, dù chạm nhiều lá). Không có mốc nào (triệu hồi, bốc ở Draw Phase...)
 * thì lùi qua các event cùng lá với event cuối.
 */
export function lastStepStart(events: GameEvent[]): number {
  let i = events.length - 1;
  while (i >= 0 && events[i].cleanup) i--;
  if (events.some((e, j) => j <= i && e.stepStart)) {
    while (i > 0 && !events[i].stepStart) i--;
    return i;
  }
  while (i > 0 && !events[i - 1].cleanup && events[i - 1].card === events[i].card) i--;
  return i;
}
