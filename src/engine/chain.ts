import { isUnaffected } from './continuous';
import { applyActivationRules, DECLARED_KINDS } from './activationRules';
import { chainResolutionSteps } from './responseLinks';
import { recordChain } from './chainRecord';
import { collectResolvedChainTriggers } from './triggers';
import { canActivate } from './activate';
import { IllegalActionError } from './apply';
import { restrictMaterials } from './materials';
import { runAction, type EffectCtx } from './effects/actions';
import { defOf } from './effects/filter';
import { chainEffect, liveEffectIndices } from './pendulum';
import { passBattleWindow } from './battle';
import { advancePhase, resumePhaseActions } from './phases';
import { finishSummon } from './summon';
import type { GameEvent, GameState, PlayerId } from './types';
import { checkWin } from './win';
import { drawCards, moveCard } from './zones';

/** Lá Phép/Bẫy ở lại sân sau khi resolve; còn lại vào mộ. */
const STAYS = ['continuous', 'field', 'equip'];

export function givePriority(s: GameState, p: PlayerId): void {
  s.priority = p;
  s.prompt = { id: s.nextUid++, player: p, kind: 'priority', options: [], min: 0, max: 0 };
}

export const hasResponse = (s: GameState, p: PlayerId): boolean =>
  Object.values(s.cards).some(c => c.controller === p && liveEffectIndices(s, c.uid).some(i => canActivate(s, p, c.uid, i)));

/** Người có lượt muốn đổi pha: đối thủ có hiệu ứng Speed ≥ 2 dùng được thì hỏi priority trước, không thì đổi pha ngay. */
export function requestNextPhase(s: GameState, to?: 'end'): GameEvent[] {
  if (s.chain.length) throw new IllegalActionError('Không đổi pha khi chain chưa giải quyết xong.');
  const opp = (1 - s.turnPlayer) as PlayerId;
  s.priority = opp;
  // Hỏi trước khi xoá event: đối thủ còn phản hồi được việc vừa xảy ra (vd. quái vừa được triệu hồi).
  if (hasResponse(s, opp)) {
    s.prompt = { id: s.nextUid++, player: opp, kind: 'priority', options: [], min: 0, max: 0, context: { nextPhase: true, to } };
    return [];
  }
  s.priority = null;
  s.eventsThisStep = []; // đổi pha: event cũ hết thời điểm phản hồi
  return advancePhase(s, to);
}

/**
 * Người giữ priority bỏ qua. Chain trống: cửa sổ của đòn tấn công thì đi tiếp (battle.ts), không thì đổi pha.
 * Chain có link: cần hai lần pass liên tiếp mới resolve. Người còn lại không có gì dùng được thì coi như pass luôn.
 */
export function pass(s: GameState, p: PlayerId): GameEvent[] {
  if (s.prompt?.kind !== 'priority' || s.prompt.player !== p) throw new IllegalActionError('Người chơi này không giữ quyền ưu tiên.');
  const window = s.prompt.context as { response?: boolean; to?: 'end' } | undefined;
  s.prompt = null;
  s.priority = null;
  s.log.push(`Người chơi ${p + 1} bỏ qua.`);
  if (!s.chain.length) {
    if (s.pendingSummon) return finishSummon(s);
    if (window?.response) return []; // cửa sổ phản hồi sau hành động của người có lượt: quay lại trạng thái mở
    return s.attack ? passBattleWindow(s, p) : advancePhase(s, window?.to);
  }
  s.passes++;
  const other = (1 - p) as PlayerId;
  s.priority = other; // canActivate chỉ cho người giữ priority
  if (s.passes < 2 && hasResponse(s, other)) {
    givePriority(s, other);
    return [];
  }
  return resumeChain(s);
}

/** Resolve (hoặc tiếp tục resolve sau prompt Dung hợp/Nghi lễ); chain xong mà còn triệu hồi chờ thì hoàn tất nó. */
export function resumeChain(s: GameState): GameEvent[] {
  if (s.delayedResolution && 'link' in s.delayedResolution.entry) return resumePhaseActions(s);
  const events = resolveChain(s);
  return s.pendingSummon && !s.chain.length && s.winner === null ? [...events, ...finishSummon(s)] : events;
}

/**
 * Resolve chain từ link trên cùng xuống. Link bị vô hiệu thì bỏ qua.
 * Lá Phép/Bẫy cần vào mộ chỉ vào mộ sau khi cả chain resolve xong (lá đã rời chỗ trong lúc đó thì bỏ qua).
 * Action nào đặt prompt (Dung hợp/Nghi lễ) thì dừng, giữ tiến độ ở s.resolving; respond gọi lại hàm này để đi tiếp.
 */
export function resolveChain(s: GameState, deferred = false): GameEvent[] {
  const events: GameEvent[] = [];
  const resumed = !!s.resolving;
  const r = (s.resolving ??= { action: 0, events: [], cleanup: [], chainRecord: deferred ? undefined : recordChain(s) });
  s.prompt = null;
  s.priority = null;
  s.passes = 0;
  while (s.chain.length) {
    const i = s.chain.length - 1;
    const link = s.chain[i];
    const def = defOf(s, link.uid);
    const eff = chainEffect(s, link); // effectIndex -1 (đặt lá Pendulum) không có hiệu ứng
    const source = s.cards[link.uid];
    if (link.activationGuessReward !== undefined) {
      events.push(...drawCards(s, link.activationGuessReward, 1));
      delete link.activationGuessReward;
    }
    if (!deferred && link.automaticResponses?.length) {
      events.push(...applyActivationRules(s, link));
      if (s.prompt) { r.events.push(...events); return events; }
      checkWin(s);
      if (s.winner !== null) { delete s.resolving; return events; }
    }
    const persistentSpellTrap = def.kind !== 'monster' && STAYS.includes(def.subtype ?? '');
    const sourceLeft = persistentSpellTrap && !link.sentSourceAsCost && link.sourceSeq !== undefined
      && (!source.faceUp || !['stz', 'field'].includes(source.zone) || source.moveSeq !== link.sourceSeq);
    let equipFailed = false;
    if (link.equipSeq !== undefined && !link.negated) {
      const host = s.cards[link.targets[0]];
      equipFailed = source.moveSeq !== link.equipSeq || source.zone !== 'stz' || !source.faceUp
        || !host?.faceUp || host.moveSeq !== link.targetSeqs[0] || (host.zone !== 'mmz' && host.zone !== 'emz');
      if (!equipFailed) source.equippedTo = host.uid;
    }
    if (link.negated) s.log.push(`Hiệu ứng của ${def.name} bị vô hiệu.`);
    else if (link.deferredUntilEnd) {
      (s.delayedActions ??= []).push({
        turn: s.turn, phase: 'end', sourceSeq: link.activatedFromField ? link.sourceSeq : undefined,
        link: { ...link, deferredUntilEnd: undefined, automaticResponses: undefined },
      });
      s.log.push(`Hiệu ứng của ${def.name} được hẹn lại ở End Phase.`);
    } else if (!equipFailed && !sourceLeft) {
      if (eff && r.action === 0 && !r.pick) {
        if (eff.summonLimit) (s.players[link.controller].summonLimits ??= []).push(eff.summonLimit);
        const declared = DECLARED_KINDS[link.mode ?? -1];
        if (declared && eff.rememberActivationKind) source.declaredActivationKind = declared;
        if (declared && eff.predictOpponentKind)
          s.players[link.controller].activationGuess = { kind: declared, untilTurn: s.turn + 1 };
        if (declared && eff.blockDeclaredActivationKind) (s.players[1 - link.controller].blockedActivationKinds ??= []).push(declared);
        if (eff.declareTargetName && link.declaredTargetName) source.sealedName = link.declaredTargetName;
        if (eff.bindTargetOnResolution || eff.negateBoundTarget) {
          const target = s.cards[link.targets[0]];
          if (target && target.moveSeq === link.targetSeqs[0] && !isUnaffected(s, target.uid, link.uid)) {
            source.boundTarget = { uid: target.uid, seq: target.moveSeq };
            if (eff.contactBorrowBound) (target.contactLoans ??= []).push(source.uid);
            if (eff.negateBoundTarget) {
              const negators = target.boundNegators ??= [];
              if (!negators.includes(source.uid)) negators.push(source.uid);
              events.push({ type: 'effectNegated', player: target.controller, card: target.uid, from: target.zone, source: source.uid });
            }
          }
        }
        if (eff.stopOpponentMonsterEffectsThisTurn) s.players[1 - link.controller].monsterEffectsLockedTurn = s.turn;
        if (eff.destructionSubstitute) s.players[link.controller].destructionSubstitute = {
          rule: eff.destructionSubstitute, turn: s.turn, source: link.uid,
        };
        if (eff.lockGraveUntilNextOpponentEnd) {
          const until = s.turn + (s.turnPlayer === link.controller ? 1 : 2);
          for (const player of s.players) player.graveLockedUntil = Math.max(player.graveLockedUntil ?? -1, until);
        }
        if (eff.lockMaterialsOfRecentSummons) for (const card of Object.values(s.cards)) {
          if (card.controller !== link.controller && card.specialSummonedTurn === s.turn
            && (card.zone === 'mmz' || card.zone === 'emz') && !isUnaffected(s, card.uid, link.uid))
            restrictMaterials(s, card.uid, eff.lockMaterialsOfRecentSummons);
        }
      }
      const ctx: EffectCtx = { source: link.uid, controller: link.controller, targets: link.targets, targetSeqs: link.targetSeqs,
        eventCard: link.eventCard, eventCards: link.eventCards, eventHost: link.eventHost, eventAmount: link.eventAmount,
        chainIndex: i, roll: r.roll };
      const actions = !eff ? [] : eff.modes ? eff.modes[link.mode ?? 0].actions : eff.actions ?? [];
      const steps = chainResolutionSteps(s, link, ctx, actions);
      for (; r.action < steps.length; r.action++) {
        const { action: a, context, original, combinePrevious } = steps[r.action];
        context.roll = ctx.roll;
        const actionEvents = !a.requiresPreviousEvent || r.previousActionEvents?.some(e => e.type === a.requiresPreviousEvent)
          ? runAction(s, context, a) : [];
        ctx.roll = context.roll;
        events.push(...actionEvents);
        if (original) for (const event of actionEvents) if (event.type === 'effectDamage')
          (link.effectDamage ??= [0, 0])[event.player] += event.amount ?? 0;
        if (s.prompt) { r.roll = ctx.roll; r.events.push(...events); return events; } // chờ người chơi trả lời
        r.previousActionEvents = combinePrevious ? [...r.previousActionEvents ?? [], ...actionEvents] : actionEvents;
        const spent = actionEvents.filter(event => event.type === 'counterSpent');
        if (spent.length) (r.spentByAction ??= []).push(...spent);
        r.pick = undefined;
      }
      if (eff?.setAgainAtLastResponse && r.chainRecord?.links === i + 1 && source.zone === 'stz' && source.moveSeq === link.sourceSeq) {
        source.faceUp = false;
        source.setTurn = s.turn;
      }
      if (r.chainRecord && link.effectDamage) {
        const opponent = (1 - link.controller) as PlayerId;
        const amount = link.effectDamage[opponent];
        if (amount) (r.chainRecord.damageByOpponent ??= [0, 0])[opponent] = amount;
      }
      Object.assign(r, { action: 0, roll: undefined, previousActionEvents: undefined, spentByAction: undefined });
      if (def.kind === 'trap') {
        events.push({ type: 'trapResolved', player: link.controller, card: link.uid });
        const pl = s.players[link.controller];
        pl.resolvedTrapTags = [...new Set([...(pl.resolvedTrapTags ?? []), ...def.tags])];
      }
    }
    s.chain.pop();
    checkWin(s); // LP về 0 giữa chain là thua ngay, các link còn lại không resolve
    if (s.winner !== null) { delete s.resolving; return events; }
    const c = s.cards[link.uid];
    // Lá Pendulum (kind monster) ở lại ô nếu phát động thành công. Nếu bị vô hiệu, lá chưa vào sân.
    if (equipFailed && c.zone === 'stz' && c.moveSeq === link.equipSeq) r.cleanup.push({ uid: c.uid, seq: c.moveSeq, destroy: true });
    else if (!sourceLeft && def.kind !== 'monster' && (c.zone === 'stz' || c.zone === 'field') && c.faceUp
      && (link.negated ? eff?.type === 'activate' : !persistentSpellTrap))
      r.cleanup.push({ uid: link.uid, seq: c.moveSeq });
    else if (link.effectIndex === -1 && link.negated && c.zone === 'stz' && c.moveSeq === (link.placementSeq ?? c.moveSeq))
      r.cleanup.push({ uid: link.uid, seq: c.moveSeq, negatedPlacement: true });
  }
  for (const { uid, seq, destroy, negatedPlacement } of r.cleanup) {
    const c = s.cards[uid];
    if (c.moveSeq !== seq) continue;
    const ev: GameEvent[] = destroy ? [{ type: 'destroyed', player: c.controller, card: uid, from: c.zone }] : [];
    if (destroy) s.log.push(`${defOf(s, uid).name} bị phá huỷ.`);
    events.push(...[...ev, ...moveCard(s, uid, 'gy', { negatedPlacement })].map(e => ({ ...e, cleanup: true as const })));
  }
  // Tiếp tục sau prompt: applyAction không ghi event của respond, nên ghi ở đây cả phần đã phát trước khi dừng.
  if (resumed) s.eventsThisStep = [...r.events, ...events];
  delete s.resolving;
  if (r.chainRecord) {
    s.completedChain = r.chainRecord;
    collectResolvedChainTriggers(s);
  }
  return events;
}
