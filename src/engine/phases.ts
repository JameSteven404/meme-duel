import type { GameEvent, GameState, Phase } from './types';
import { hasStatic } from './continuous';
import { defOf } from './effects/filter';
import { runAction, runDueActions } from './effects/actions';
import { applyEndPhaseBurns } from './elements';
import { returnDueBanished } from './temporaryBanish';
import { drawCards, monstersOf, moveCard, openMmz, setPlayerLp } from './zones';

const ORDER: Phase[] = ['draw', 'standby', 'main1', 'battle', 'main2', 'end'];
const NAMES: Record<Phase, string> = {
  draw: 'Rút bài', standby: 'Chuẩn bị', main1: 'Chính 1', battle: 'Chiến đấu', main2: 'Chính 2', end: 'Kết thúc',
};

/** Đích của nextPhase, kể cả End Step (vẫn trong Battle Phase). */
export function phaseAfter(s: Pick<GameState, 'phase' | 'turn' | 'battleStep'> & Partial<Pick<GameState, 'players' | 'turnPlayer'>>, to?: 'end'): Phase {
  const player = s.turnPlayer === undefined ? undefined : s.players?.[s.turnPlayer];
  if (s.phase === 'main1' && (s.turn === 1 || to === 'end' || player?.skipBattleTurn === s.turn
    || player?.skippedBattleTurns?.includes(s.turn))) return 'end';
  if (s.phase === 'battle' && s.battleStep !== 'end') return 'battle';
  return ORDER[(ORDER.indexOf(s.phase) + 1) % ORDER.length];
}

/** Đi sang pha kế tiếp. Rời End Phase khi tay > 6 thì tạo prompt discard và đứng yên; respond xong gọi lại hàm này. */
export function advancePhase(s: GameState, to?: 'end'): GameEvent[] {
  const tp = s.turnPlayer;
  if (s.phase === 'end') {
    const due = runPhaseActions(s, 'end', false, returnDueBanished(s, 'end'));
    if (due.length || s.prompt) return due;
    const hand = s.players[tp].hand;
    if (hand.length > 6) {
      const n = hand.length - 6;
      // shortcut: id prompt lấy từ bộ đếm nextUid (đơn điệu, không trùng); thêm bộ đếm riêng nếu cần tách.
      s.prompt = { id: s.nextUid++, player: tp, kind: 'discard', options: [...hand], min: n, max: n };
      s.log.push(`Người chơi ${tp + 1} có ${hand.length} lá trên tay, phải bỏ ${n} lá.`);
      return [];
    }
    return startTurn(s);
  }
  const next = phaseAfter(s, to);
  if (next === 'battle' && s.phase === 'battle') {
    s.battleStep = 'end';
    return [];
  }
  return enter(s, next);
}

function enter(s: GameState, phase: Phase): GameEvent[] {
  s.phase = phase;
  if (phase === 'battle') s.visitedBattlePhase = true;
  s.battleStep = phase === 'battle' ? 'start' : null;
  s.damageStep = null;
  s.log.push(`Pha ${NAMES[phase]}.`);
  const tp = s.turnPlayer;
  if (phase === 'draw') {
    if (s.players[tp].skipNextDraw) {
      delete s.players[tp].skipNextDraw;
      s.log.push('Người chơi ' + (tp + 1) + ' bỏ lần bốc ở Draw Phase.');
      return [];
    }
    return drawCards(s, tp, 1);
  }
  if (phase === 'standby') {
    for (const player of [0, 1] as const) for (const uid of monstersOf(s, player))
      if (s.cards[uid].faceUp && defOf(s, uid).tracksFieldStandbys) s.cards[uid].fieldStandbys = (s.cards[uid].fieldStandbys ?? 0) + 1;
    return runPhaseActions(s, 'standby', true, returnDueBanished(s, 'standby'));
  }
  if (phase === 'end') {
    const returning = returnDueBanished(s, 'end');
    for (const controller of [0, 1] as const) {
      const hook = s.players[controller].attackTargetLock;
      if (hook?.turn !== s.turn || hook.won || s.cards[hook.source]?.moveSeq !== hook.sourceSeq) continue;
      returning.push(...runAction(s, { source: hook.source, controller, targets: [], targetSeqs: [] },
        { type: 'changePosition', target: { select: 'self' }, position: 'def' }));
    }
    const pl = s.players[tp];
    applyEndPhaseBurns(s);
    const loss = Object.values(pl.playerCounters ?? {}).reduce((sum, rule) => sum + rule.count * (rule.endLpPerCounter ?? 0), 0);
    if (loss && !monstersOf(s, tp).some(u => hasStatic(s, u, 'ignorePlayerCounterInterest'))) {
      setPlayerLp(s, tp, Math.max(0, pl.lp - loss));
      s.log.push(`Người chơi ${tp + 1} mất ${loss} LP do counter cuối lượt.`);
    }
    return runPhaseActions(s, 'end', true, returning);
  }
  return [];
}

function runPhaseActions(s: GameState, phase: 'end' | 'standby', entering: boolean, previous: GameEvent[] = []): GameEvent[] {
  const progress = s.phaseResolution ??= { phase, entering, events: previous };
  progress.events.push(...runDueActions(s, phase));
  if (s.prompt) return [];
  const { events } = progress;
  delete s.phaseResolution;
  if (phase === 'end') events.push(...returnDueControl(s, true));
  if (entering) events.push({ type: phase === 'standby' ? 'standby' : 'endPhase', player: s.turnPlayer });
  return events;
}

export function resumePhaseActions(s: GameState): GameEvent[] {
  const progress = s.phaseResolution;
  return progress ? runPhaseActions(s, progress.phase, progress.entering) : [];
}

function returnDueControl(s: GameState, enteringEnd: boolean): GameEvent[] {
  const events: GameEvent[] = [];
  for (const card of Object.values(s.cards)) {
    const back = card.controlUntil;
    if (!back || (enteringEnd ? !back.endPhase || back.turn > s.turn : back.turn >= s.turn)) continue;
    card.controlUntil = null;
    delete card.controlEffectSource;
    if (card.zone === 'emz') card.controller = back.to;
    else if (card.zone === 'mmz') events.push(...(openMmz(s, back.to).length
      ? moveCard(s, card.uid, 'mmz', { controller: back.to, faceUp: card.faceUp, position: card.position })
      : moveCard(s, card.uid, 'gy')));
  }
  return events;
}

function startTurn(s: GameState): GameEvent[] {
  const previous = s.players[s.turnPlayer];
  previous.lastOwnTurnAttackCount = previous.battleDeclarations ?? 0;
  s.turn++;
  delete s.visitedBattlePhase;
  s.turnPlayer = s.turnPlayer === 0 ? 1 : 0;
  for (const pl of s.players) {
    Object.assign(pl, { normalSummonUsed: false, activationsThisTurn: 0, specialSummonsThisTurn: 0, usedOnce: [], pendulumSummonsThisTurn: 0 });
    delete pl.countersSpent;
    delete pl.normalSummonedThisTurn;
    delete pl.extraNormalSummonUsed;
    delete pl.destructionSubstitute;
    delete pl.effectDrawsThisTurn;
    delete pl.deckAdditionsThisTurn;
    delete pl.outsideDrawAdditionsThisTurn;
    if (pl.nameActivationLocks) pl.nameActivationLocks = pl.nameActivationLocks.filter(rule => rule.untilTurn >= s.turn);
    delete pl.activationsByKind;
    delete pl.activationNameCounts;
    delete pl.damageActivationsThisTurn;
    delete pl.activatedTagsThisTurn;
    delete pl.activatedCardsThisTurn;
    delete pl.battleActivationLocks;
    if (pl.activationGuess && pl.activationGuess.untilTurn < s.turn) delete pl.activationGuess;
    if (pl.skippedBattleTurns) pl.skippedBattleTurns = pl.skippedBattleTurns.filter(turn => turn >= s.turn);
    delete pl.blockedActivationKinds;
    delete pl.lpLostThisTurn;
    pl.previousDamageTaken = pl.damageTakenThisTurn ?? 0;
    delete pl.damageTakenThisTurn;
    delete pl.summonLimits;
    delete pl.specialSummonFacts;
    delete pl.resolvedTrapTags;
    delete pl.battleDeclarations;
    delete pl.onlyAttacker;
    if (pl.attackAuras) pl.attackAuras = pl.attackAuras.filter(rule => rule.untilTurn >= s.turn);
    if (pl.staticAuras) pl.staticAuras = pl.staticAuras.filter(rule => rule.untilTurn >= s.turn);
    delete pl.battleKills;
    delete pl.battleDamageTakenThisTurn;
    delete pl.continuousDamageUses;
    if (pl.damageRules) pl.damageRules = pl.damageRules.filter(entry => entry.untilTurn >= s.turn);
  }
  for (const c of Object.values(s.cards)) {
    c.attacksThisTurn = 0;
    if (c.identityChanges) c.identityChanges = c.identityChanges.filter(change => change.untilTurn === null || change.untilTurn >= s.turn);
    delete c.attackedTargets;
    if (c.attackRules) c.attackRules = c.attackRules.filter(entry => entry.untilTurn === null || entry.untilTurn >= s.turn);
    c.mods = c.mods.filter(m => m.untilTurn === null || m.untilTurn >= s.turn);

  }
  s.log.push(`Lượt ${s.turn}: Người chơi ${s.turnPlayer + 1}.`);
  return [...returnDueControl(s, false), ...enter(s, 'draw')];
}
