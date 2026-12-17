import { activate, canActivate, continueActivation, payCost, pushLinkEvents } from './activate';
import { battleTick, declareAttack, respondReplay } from './battle';
import { DEFUSE_C4, defuse } from './c4';
import { givePriority, hasResponse, pass, requestNextPhase, resumeChain } from './chain';
import { runAction, seqsOf } from './effects/actions';
import { defOf, matches } from './effects/filter';
import { applyElement, elementOf } from './elements';
import { contactFusionStep, startContactFusion } from './fusion';
import { advancePhase, resumePhaseActions } from './phases';
import { chainEffect, effectAt, liveEffectIndices, pendulumStep, placePendulum, startPendulumSummon } from './pendulum';
import { resolveLegalAction } from './legal';
import { linkStep, startLink } from './linkSummon';
import { changePosition, flipSummon, HAND_SUMMON, handSummon, normalSummon, setSpellTrap } from './summon';
import { startSynchro, synchroStep } from './synchro';
import type { Action, GameEvent, GameState, PlayerId } from './types';
import { startXyz, xyzStep } from './xyz';
import { buildTriggerChain, checkSpecialWin, collectTriggers, lastStepStart, respondTrigger } from './triggers';
import { checkWin } from './win';
import { moveCard } from './zones';

export class IllegalActionError extends Error { name = 'IllegalActionError'; }

/** Clone state, chạy handler theo a.type, rồi checkWin. State gốc không bị sửa. */
export function applyAction(s0: GameState, p: PlayerId, request: Action): { state: GameState; events: GameEvent[] } {
  if (s0.winner !== null) throw new IllegalActionError('Ván đấu đã kết thúc.');
  // CardDef là dữ liệu luật chỉ đọc. Kho bài mở rộng không cần sao chép lại ở mỗi nước đi.
  const { db, ...playState } = s0;
  const s: GameState = { ...structuredClone(playState), db };
  // structuredClone khôi phục Object.prototype kể cả khi bảng lá ban đầu không có prototype.
  Object.setPrototypeOf(s.cards, null);
  // Prompt priority được trả lời bằng pass hoặc activate; prompt khác bằng respond.
  const type = request?.type;
  const onPriority = s.prompt?.kind === 'priority' && s.prompt.player === p && (type === 'pass' || type === 'activate');
  if (s.prompt && type !== 'respond' && !onPriority) throw new IllegalActionError('Đang chờ trả lời lựa chọn.');
  const a = resolveLegalAction(s, p, request);
  if (!a) throw new IllegalActionError('Hành động không hợp lệ lúc này.');
  if (!s0.resolving && a.type !== 'pass' && a.type !== 'respond') delete s.privateReveals;
  let events: GameEvent[];
  const isHandSummon = a.type === 'activate' && a.effectIndex === HAND_SUMMON;
  const priorChain = s.completedChain;
  switch (a.type) {
    case 'nextPhase':
      if (p !== s.turnPlayer) throw new IllegalActionError('Chỉ người chơi lượt này mới được chuyển pha.');
      events = requestNextPhase(s, a.to);
      break;
    case 'activate':
      if (isHandSummon) events = handSummon(s, p, a.uid);
      else events = a.effectIndex === DEFUSE_C4 ? defuse(s, p, a.uid) : activate(s, p, a.uid, a.effectIndex);
      break;
    case 'placePendulum':
      events = placePendulum(s, p, a.uid, a.index);
      break;
    case 'pass':
      events = pass(s, p);
      break;
    case 'normalSummon':
    case 'set':
      events = normalSummon(s, p, a.uid, a.tributes, a.type === 'set');
      break;
    case 'flipSummon':
      events = flipSummon(s, p, a.uid);
      break;
    case 'setSpellTrap':
      events = setSpellTrap(s, p, a.uid);
      break;
    case 'changePosition':
      events = changePosition(s, p, a.uid);
      break;
    case 'attack':
      events = declareAttack(s, p, a.attacker, a.target);
      break;
    case 'extraSummon':
      if (a.method === 'contactFusion') events = startContactFusion(s, p, a.uid);
      else if (a.method === 'synchro') events = startSynchro(s, p, a.uid);
      else if (a.method === 'link') events = startLink(s, p, a.uid);
      else events = startXyz(s, p, a.uid, a.method);
      break;
    case 'pendulumSummon':
      events = startPendulumSummon(s, p);
      break;
    case 'respond':
      events = respond(s, p, a.promptId, a.choice);
      break;
    default:
      throw new IllegalActionError(`Hành động "${(a as Action).type}" chưa được hỗ trợ.`);
  }
  if (s.completedChain === priorChain && a.type !== 'pass' && a.type !== 'respond') delete s.completedChain;
  // Event của action vừa rồi là thứ hiệu ứng `when` phản hồi được (respond chỉ hoàn tất action trước đó).
  // Pass chỉ trả priority (chain chưa resolve, hoặc chuyển cửa sổ của đòn tấn công cho đối thủ) thì cửa sổ phản hồi vẫn mở.
  // Activate giữ event gốc (vd. attackDeclared vẫn chain được Chain Link 2+) nhưng thay event kích hoạt của link trước.
  if ((a.type === 'activate' && !isHandSummon && a.effectIndex !== DEFUSE_C4) || a.type === 'placePendulum') pushLinkEvents(s, events);
  else if (a.type === 'respond' && s0.prompt?.kind === 'target' && !s0.resolving
    && events.some(event => event.type === 'targetedByEffect')) s.eventsThisStep.push(...events);
  else if (a.type === 'respond' && events.length
    && ((s0.pendingExtra && !s.pendingExtra) || (s0.pendingPendulum && !s.pendingPendulum) || (s0.resolving && !s.resolving)
      || (s0.delayedResolution && !s.delayedResolution)))
    s.eventsThisStep = events;
  // nextPhase mà đối thủ được hỏi trước (chưa đổi pha): giữ event để đối thủ còn phản hồi được.
  else if (a.type !== 'respond' && !((a.type === 'pass' || a.type === 'nextPhase') && (s.chain.length || s.prompt?.kind === 'priority')))
    s.eventsThisStep = events;
  checkSpecialWin(s); // thắng đặc biệt chạy ngay, không qua chain
  // Chain dừng giữa chừng (prompt Dung hợp/Nghi lễ): chưa xếp trigger. Chain xong sau khi tiếp tục: xét cả resolution như một lần,
  // để trigger `when` của link trên vẫn lỡ thời điểm khi link dưới còn resolve sau đó.
  if (s.resolving) checkWin(s);
  else settle(s, s0.resolving && !s0.phaseResolution ? [...s0.resolving.events, ...events] : events);
  // Đòn tấn công đang diễn ra và không còn gì chờ: mở cửa sổ của bước hiện tại, không ai dùng gì thì đi tiếp.
  while (s.attack && s.winner === null && !s.prompt && !s.chain.length && !s.pendingTriggers.length) {
    const ev = battleTick(s);
    if (!ev.length && s.prompt) break; // đã trao priority / hỏi replay: giữ event cũ cho cửa sổ phản hồi
    events.push(...ev);
    s.eventsThisStep = ev;
    settle(s, ev);
  }
  // Sau triệu hồi / úp quái / chain resolve xong, trạng thái mở: đối thủ được phản hồi những gì vừa xảy ra (vd. bẫy "khi đối thủ triệu hồi").
  const opp = (1 - s.turnPlayer) as PlayerId;
  const reacts = isHandSummon || ['normalSummon', 'set', 'flipSummon'].includes(a.type) || s0.chain.length > 0 || !!s0.pendingSummon || !!s0.pendingExtra || !!s0.pendingPendulum;
  const battleEntry = s0.phase !== 'battle' && s.phase === 'battle';
  if ((battleEntry || (reacts && (s.eventsThisStep.length || s.completedChain)))
    && s.winner === null && !s.prompt && !s.chain.length && !s.attack && !s.pendingTriggers.length) {
    s.priority = opp; // canActivate chỉ cho người giữ priority
    const eligible = battleEntry && !reacts
      ? Object.values(s.cards).some(card => card.controller === opp && liveEffectIndices(s, card.uid)
        .some(index => effectAt(defOf(s, card.uid), index)?.condition?.battleStart && canActivate(s, opp, card.uid, index)))
      : hasResponse(s, opp);
    if (eligible) {
      givePriority(s, opp);
      s.prompt!.context = { response: true };
    } else s.priority = null;
  }
  return { state: s, events };
}

/** checkWin, rồi xếp trigger của các event vừa xảy ra lên chain. */
function settle(s: GameState, events: GameEvent[]): void {
  const counters: GameEvent[] = [];
  if (s.survivorPairs?.length) {
    const destroyed = new Set(events.filter(event => event.type === 'destroyed').map(event => event.card));
    s.survivorPairs = s.survivorPairs.filter(rule => {
      if (rule.until < s.turn) return false;
      const victims = rule.pair.filter(card => destroyed.has(card.uid)
        && (!s.cards[card.uid] || s.cards[card.uid].moveSeq === card.seq + 1));
      if (!victims.length) return true;
      const survivor = rule.pair.find(card => !destroyed.has(card.uid));
      const card = survivor && s.cards[survivor.uid];
      if (card?.moveSeq === survivor?.seq && card && ['mmz', 'emz'].includes(card.zone)) {
        card.mods.push({ stat: 'atk', mode: 'add', value: 1000, untilTurn: rule.until, source: rule.source });
        (card.grants ??= []).push({ k: 'cannotBeDestroyedByBattle', untilTurn: rule.until },
          { k: 'cannotBeDestroyedByEffect', untilTurn: rule.until });
      }
      return false;
    });
  }
  for (const event of events) {
    if ((event.type !== 'summoned' && event.type !== 'controlChanged') || event.card === undefined || !s.cards[event.card]) continue;
    const card = s.cards[event.card];
    const grant = s.players[card.controller].nextMonsterCounter;
    if (!grant || !matches(s, card.controller, card.uid, grant.filter, grant.source)) continue;
    delete s.players[card.controller].nextMonsterCounter;
    counters.push(...runAction(s, { source: grant.source, controller: card.controller, targets: [card.uid], targetSeqs: [card.moveSeq] },
      { type: 'addCounter', counter: grant.counter, count: grant.count, target: { select: 'chosen' } }));
  }
  const rewards: GameEvent[] = [];
  for (const p of [0, 1] as const) {
    const rule = s.players[p].drawOnDestruction;
    if (!rule || rule.turn !== s.turn || rule.remaining <= 0) continue;
    const destroyed = events.filter(event => event.type === 'destroyed' && (event.from === 'mmz' || event.from === 'emz'));
    const count = Math.min(rule.remaining, destroyed.length);
    if (count <= 0) continue;
    rule.remaining -= count;
    rewards.push(...runAction(s, { source: rule.source, controller: p, targets: [], targetSeqs: [] }, { type: 'draw', amount: count }));
  }
  events.push(...counters, ...rewards);
  checkWin(s);
  collectTriggers(s, events, lastStepStart(events));
  buildTriggerChain(s);
  checkWin(s); // cost của trigger có thể đổi LP
}

function respond(s: GameState, p: PlayerId, promptId: number, choice: number[]): GameEvent[] {
  const pr = s.prompt;
  if (!pr || pr.id !== promptId || pr.player !== p) throw new IllegalActionError('Không có lựa chọn nào đang chờ người chơi này.');
  if (choice.length < pr.min || choice.length > pr.max || new Set(choice).size !== choice.length || choice.some(c => !pr.options.includes(c)))
    throw new IllegalActionError('Lựa chọn không hợp lệ.');
  s.prompt = null;
  switch (pr.kind) {
    case 'discard': {
      if (s.resolving) {
        const pick = (s.resolving.pick ??= {});
        (pick.discards ??= {})[p] = choice;
        return resumeChain(s);
      }
      const events = choice.flatMap(u => moveCard(s, u, 'gy'));
      s.log.push(`Người chơi ${p + 1} bỏ ${choice.length} lá.`);
      return [...events, ...advancePhase(s)];
    }
    case 'mode': {
      const special = pr.context as { chosenDie?: true; unitChoice?: number; copiedSpellMode?: true; counterKind?: true; upkeepChoice?: true } | undefined;
      if (s.resolving?.spellCopy && special?.copiedSpellMode) {
        s.resolving.spellCopy.mode = choice[0];
        return resumeChain(s);
      }
      if (s.resolving && special?.upkeepChoice) {
        (s.resolving.pick ??= {}).upkeepChoice = choice[0];
        return resumeChain(s);
      }
      if (s.resolving && special?.counterKind) {
        (s.resolving.pick ??= {}).counterKind = choice[0];
        return resumeChain(s);
      }
      if (s.resolving && special?.chosenDie) {
        (s.resolving.pick ??= {}).chosenDie = choice[0];
        return resumeChain(s);
      }
      if (s.resolving && special?.unitChoice !== undefined) {
        ((s.resolving.pick ??= {}).unitChoices ??= {})[special.unitChoice] = choice[0];
        return resumeChain(s);
      }
      if (s.resolving && (pr.context as { guessAttribute?: true } | undefined)?.guessAttribute) {
        (s.resolving.pick ??= {}).attributeGuess = choice[0];
        return resumeChain(s);
      }
      if (s.resolving && s.secretPair && (pr.context as { secretPair?: true } | undefined)?.secretPair) {
        if (s.secretPair.first === undefined) s.secretPair.first = choice[0];
        else s.secretPair.second = choice[0];
        return resumeChain(s);
      }
      if (s.resolving?.pick?.numberChoice && (pr.context as { numberChoice?: true } | undefined)?.numberChoice) {
        const number = s.resolving.pick.numberChoice;
        number.value += choice[0] * number.place;
        number.place = Math.floor(number.place / 10);
        return resumeChain(s);
      }
      if (s.resolving && (pr.context as { activationPayment?: true } | undefined)?.activationPayment) {
        s.chain.at(-1)!.activationPayment = choice[0] === 0;
        return resumeChain(s);
      }
      if (s.resolving && (pr.context as { topPlacement?: true } | undefined)?.topPlacement) {
        (s.resolving.pick ??= {}).topPlacement = choice[0];
        return resumeChain(s);
      }
      if (s.resolving && (pr.context as { counterChoice?: true } | undefined)?.counterChoice) {
        (s.resolving.pick ??= {}).counterChoice = choice[0];
        return resumeChain(s);
      }
      if (s.resolving?.pick?.scroll && (pr.context as { scrollMode?: true } | undefined)?.scrollMode) {
        s.resolving.pick.scroll.alternate = choice[0] === 1;
        return resumeChain(s);
      }
      s.chain[s.chain.length - 1].mode = choice[0];
      continueActivation(s);
      return [];
    }
    case 'target': {
      if ((pr.context as { destructionSubstitute?: true } | undefined)?.destructionSubstitute && s.pendingSubstitute) {
        s.pendingSubstitute.selected = choice[0] ?? null;
        if (s.resolving) return resumeChain(s);
        return resumePhaseActions(s);
      }
      if (s.resolving) {
        const pick = (s.resolving.pick ??= {});
        const context = pr.context as { attachmentHost?: true; scrollChoice?: true; scrollOrder?: true;
          inspectionChoice?: true; inspectionOrder?: true; copiedSpellTargets?: true; distributeCounter?: true } | undefined;
        if (context?.distributeCounter) (pick.distribution ??= []).push(choice[0]);
        else if (s.resolving.spellCopy && context?.copiedSpellTargets) s.resolving.spellCopy.targets = choice;
        else if (pick.topInspection && context?.inspectionChoice) pick.topInspection.selected = choice[0] ?? null;
        else if (pick.topInspection && context?.inspectionOrder) pick.topInspection.order = choice;
        else if (pick.scroll && context?.scrollChoice) pick.scroll.chosen = choice[0] ?? null;
        else if (pick.scroll && context?.scrollOrder) pick.scroll.order = choice;
        else if (context?.attachmentHost) pick.attachmentHost = choice[0];
        else pick.targets = choice;
        return resumeChain(s);
      }
      const link = s.chain[s.chain.length - 1];
      link.targets = choice;
      link.targetSeqs = seqsOf(s, choice);
      link.targetsChosen = true;
      const element = elementOf(s, link.uid);
      const events: GameEvent[] = choice.map(card => ({ type: 'targetedByEffect', player: p, card, source: link.uid }));
      if (element) events.push(...choice.flatMap(uid => applyElement(s, link.uid, uid, element)));
      continueActivation(s);
      return events;
    }
    case 'replay':
      return respondReplay(s, choice[0]);
    case 'cost': {
      const link = s.chain[s.chain.length - 1];
      link.costPending = false;
      const events = payCost(s, link.uid, p, chainEffect(s, link)!, choice);
      if (events.length) link.costEvents = events;
      if (events.some(e => e.type === 'sentToGrave' && e.card === link.uid)) link.sentSourceAsCost = true;
      continueActivation(s);
      return events;
    }
    case 'pendulumMonster':
      if (choice.length) s.pendingPendulum!.current = choice[0];
      return pendulumStep(s, !choice.length); // trả lời rỗng: chọn xong
    case 'fusionMonster':
    case 'ritualMonster':
    case 'materials':
    case 'zone': {
      if (s.pendingPendulum) {
        const x = s.pendingPendulum;
        x.picks.push({ uid: x.current!, zone: choice[0] });
        delete x.current;
        return pendulumStep(s);
      }
      if (s.pendingExtra) { // thủ tục gốc Synchro/Xyz/Link (không có chain)
        if (pr.kind === 'materials') s.pendingExtra.materials = choice;
        else s.pendingExtra.zone = choice[0];
        const m = s.pendingExtra.method;
        if (m === 'contactFusion') return contactFusionStep(s);
        return m === 'synchro' ? synchroStep(s) : m === 'link' ? linkStep(s) : xyzStep(s);
      }
      const pick = (s.resolving!.pick ??= {});
      if (pr.kind === 'fusionMonster' || pr.kind === 'ritualMonster') pick.monster = choice[0];
      else if (pr.kind === 'materials') pick.materials = choice; // isLegal đã kiểm tra là một tổ hợp hợp lệ
      else pick.zone = choice[0];
      return resumeChain(s);
    }
    case 'optionalTrigger':
    case 'triggerOrder':
      respondTrigger(s, pr.kind, pr.options, choice);
      return [];
    default:
      throw new IllegalActionError(`Loại lựa chọn "${pr.kind}" chưa được hỗ trợ.`);
  }
}
