import { destructionPrevention, destructionDestination, moveDestroyed } from './destruction';
import { tryDestructionOffer, tryDestructionSubstitute, tryParallelStandReplacement } from './substitution';
import { resolveDamage } from './damage';
import { pokemonHasAdvantage } from './pokemon';
import { IllegalActionError } from './apply';
import { givePriority, hasResponse } from './chain';
import { additionalAttacks, currentAtk, currentDef, currentLevel, hasStatic, liveContinuous, originalStat } from './continuous';
import { runAction } from './effects/actions';
import { countersOn, replaceDestruction } from './effects/counters';
import { defOf, hasTag, isNegated, matches } from './effects/filter';
import { announceVaporize, applyElement, elementOf } from './elements';
import { collectDamageStepTriggers } from './triggers';
import type { GameEvent, GameState, PlayerId } from './types';
import { monstersOf } from './zones';

export function attackLimit(s: GameState, uid: number): number {
  const bonus = s.cards[uid]?.bonusAttacks;
  return (hasStatic(s, uid, 'canAttackTwice') ? 2 : 1) + (bonus?.turn === s.turn ? bonus.count : 0) + additionalAttacks(s, uid);
}


/** Lựa chọn đặc biệt trong prompt replay (uid luôn ≥ 1). */
export const REPLAY_DIRECT = 0;
export const REPLAY_CANCEL = -1;

const fail = (msg: string): never => { throw new IllegalActionError(msg); };
const name = (s: GameState, uid: number) => defOf(s, uid).name;
const monsters: typeof monstersOf = (s, p) => monstersOf(s, p); // gọi trễ: zones nằm trong vòng import với link

export function canAttackDirectly(s: GameState, p: PlayerId, attacker: number): boolean {
  return !hasStatic(s, attacker, 'cannotAttackDirectly')
    && (hasStatic(s, attacker, 'canAttackDirectly')
      || (!defOf(s, attacker).noDirectAttackByDefault && monsters(s, (1 - p) as PlayerId).length === 0));
}

export function mayDeclareAttack(s: GameState, p: PlayerId): boolean {
  const pl = s.players[p];
  return pl.attacksLockedTurn !== s.turn && ((pl.battleDeclarations ?? 0) < 2
    || !Object.values(s.cards).some(c => c.controller !== p && c.faceUp && ['mmz', 'emz', 'stz', 'field'].includes(c.zone)
      && hasStatic(s, c.uid, 'limitOpponentAttacksToTwo')));
}

/** Mục tiêu hợp lệ cho quái của p: nếu đối thủ có quái taunt ngửa thì chỉ được chọn quái taunt. */
export function attackTargets(s: GameState, p: PlayerId, attacker?: number): number[] {
  const protectedBy = attacker === undefined ? [] : liveContinuous(s).filter(({ src, eff }) =>
    s.cards[src].controller !== p && eff.attackProtectionFrom);
  const opp = monsters(s, (1 - p) as PlayerId).filter(u => !hasStatic(s, u, 'cannotBeAttackTarget')
    && !protectedBy.some(({ src, eff }) => {
      const filter = eff.target?.filter;
      const controller = s.cards[src].controller;
      return (filter ? matches(s, controller, u, filter, src) : u === src)
        && matches(s, controller, attacker!, eff.attackProtectionFrom!, u);
    }));
  const lock = s.players[p].attackTargetLock;
  if (lock?.turn === s.turn) return opp.filter(uid => lock.target === uid && lock.seq === s.cards[uid].moveSeq);
  const taunt = opp.filter(u => s.cards[u].faceUp && hasStatic(s, u, 'taunt'));
  return taunt.length ? taunt : opp;
}

const onField = (s: GameState, uid: number, p: PlayerId) => (s.cards[uid]?.zone === 'mmz' || s.cards[uid]?.zone === 'emz') && s.cards[uid].controller === p;

function rulesFor(s: GameState, uid: number) {
  const c = s.cards[uid];
  const result = (c.attackRules ?? []).filter(r => r.untilTurn === null || r.untilTurn >= s.turn).map(r => r.rule);
  for (const aura of s.players[c.controller].attackAuras ?? [])
    if (aura.untilTurn >= s.turn && matches(s, c.controller, uid, aura.filter)) result.push(aura.rule);
  for (const { src, eff } of liveContinuous(s)) {
    if (!eff.attackRule) continue;
    const target = eff.target?.filter;
    if (target ? matches(s, s.cards[src].controller, uid, target, src) : src === uid) result.push(eff.attackRule);
  }
  return result;
}

export function legalAttackChoices(s: GameState, p: PlayerId, attacker: number): (number | null)[] {
  const c = s.cards[attacker];
  if (!c || !onField(s, attacker, p) || !c.faceUp || c.position !== 'atk' || hasStatic(s, attacker, 'cannotAttack')) return [];
  const only = s.players[p].onlyAttacker;
  if (only?.turn === s.turn && (only.uid !== attacker || only.seq !== c.moveSeq)) return [];
  const count = c.attacksThisTurn - (s.attack?.attacker === attacker ? 1 : 0);
  const extraBattle = s.players[p].extraBattle;
  if (extraBattle?.turn === s.turn && (!hasTag(s, attacker, extraBattle.tag) || count > 0)) return [];
  const rules = rulesFor(s, attacker);
  const ceiling = Math.min(Infinity, ...rules.map(rule => rule.maximum ?? Infinity));
  if (count >= ceiling) return [];
  const base = attackLimit(s, attacker);
  const each = rules.some(rule => rule.oncePerMonster);
  const history = (c.attackedTargets ?? []).slice(0, count);
  const inspected = (uid: number) => history.some(target => target?.uid === uid && target.entry === (s.cards[uid].monsterEntrySeq ?? 0));
  const maxMonsters = Math.max(base, ...rules.map(rule => rule.monsterAttacks ?? 0));
  const canHitMonster = count < base || (!history.includes(null) && (each || count < maxMonsters));
  const choices: (number | null)[] = canHitMonster ? attackTargets(s, p, attacker).filter(uid => (!each || !inspected(uid))
    && !c.blockedAttackPairs?.some(pair => pair.untilTurn >= s.turn && pair.uid === uid && pair.seq === s.cards[uid].moveSeq)
    && !rules.some(rule => rule.forbiddenTargets && matches(s, p, uid, rule.forbiddenTargets))) : [];
  const extra = c.extraAttackAgainst;
  if (extra?.turn === s.turn && (!extra.used || s.attack?.extraTargetAttack && s.attack.attacker === attacker)
    && s.cards[extra.uid]?.moveSeq === extra.seq && attackTargets(s, p, attacker).includes(extra.uid)
    && !c.blockedAttackPairs?.some(pair => pair.untilTurn >= s.turn && pair.uid === extra.uid && pair.seq === s.cards[extra.uid].moveSeq)
    && !rules.some(rule => rule.forbiddenTargets && matches(s, p, extra.uid, rule.forbiddenTargets))
    && !choices.includes(extra.uid)) choices.push(extra.uid);
  const extraDirect = count === base && rules.some(rule => rule.extraDirect);
  if (s.players[p].attackTargetLock?.turn !== s.turn && !rules.some(rule => rule.forbidDirect)
    && (extraDirect ? !hasStatic(s, attacker, 'cannotAttackDirectly') : count < base && canAttackDirectly(s, p, attacker)))
    choices.push(null);
  return choices;
}

function recordTarget(s: GameState, attacker: number, target: number | null): void {
  const c = s.cards[attacker];
  if (!c) return;
  const choice = target === null ? null : { uid: target, entry: s.cards[target].monsterEntrySeq ?? 0 };
  (c.attackedTargets ??= [])[c.attacksThisTurn - 1] = choice;
}

/** Tuyên bố tấn công. Cửa sổ priority sau đó do applyAction mở (battleTick). */
export function declareAttack(s: GameState, p: PlayerId, attacker: number, target: number | null): GameEvent[] {
  if (p !== s.turnPlayer) fail('Chỉ người chơi lượt này mới được tấn công.');
  if (s.phase !== 'battle' || s.turn === 1 || (s.battleStep !== 'start' && s.battleStep !== 'battle') || s.attack || s.chain.length)
    fail('Chỉ tấn công được ở Battle Step của Pha Chiến đấu.');
  const c = s.cards[attacker];
  if (!c || !onField(s, attacker, p) || !c.faceUp || c.position !== 'atk') fail('Phải chọn quái thế công ngửa của bạn.');
  if (!mayDeclareAttack(s, p)) fail('Người chơi không thể tuyên bố thêm đòn tấn công.');
  const opp = (1 - p) as PlayerId;
  const choices = legalAttackChoices(s, p, attacker);
  if (!choices.includes(target))
    fail(target === null ? `${name(s, attacker)} không thể tấn công trực tiếp.` : 'Mục tiêu tấn công không hợp lệ.');

  s.battleStep = 'battle'; // tấn công ở step start = bỏ qua cửa sổ của step start
  c.attacksThisTurn++;
  recordTarget(s, attacker, target);
  c.lastAttackTurn = s.turn;
  s.players[p].battleDeclarations = (s.players[p].battleDeclarations ?? 0) + 1;
  s.attack = { attacker, target, defenders: monsters(s, opp).length };
  const extra = c.extraAttackAgainst;
  if (extra?.turn === s.turn && extra.uid === target && !extra.used && c.attacksThisTurn > attackLimit(s, attacker)
    && !rulesFor(s, attacker).some(rule => rule.oncePerMonster || rule.monsterAttacks && rule.monsterAttacks >= c.attacksThisTurn)) {
    extra.used = true;
    s.attack.extraTargetAttack = true;
  }
  if (s.players[p].doubleBattleDamageTurn === s.turn) {
    s.attack.forcedDoubleDamage = true;
    delete s.players[p].doubleBattleDamageTurn;
  }
  const controlledChoice = c.attackChooser && c.attackChooser.untilTurn >= s.turn ? c.attackChooser : undefined;
  const opponentChoice = defOf(s, attacker).effects.some(effect => effect.chooseAttackTargetByOpponent)
    && liveContinuous(s).some(({ src, eff }) => src === attacker && eff.chooseAttackTargetByOpponent);
  if (controlledChoice || opponentChoice) {
    const allies = controlledChoice ? monsters(s, p).filter(uid => uid !== attacker && !hasStatic(s, uid, 'cannotBeAttackTarget')
      && !c.blockedAttackPairs?.some(pair => pair.untilTurn >= s.turn && pair.uid === uid && pair.seq === s.cards[uid].moveSeq)) : [];
    s.attack.choosingInitialTarget = true;
    s.prompt = { id: s.nextUid++, player: controlledChoice?.player ?? opp, kind: 'replay',
      options: [...choices.map(uid => uid ?? REPLAY_DIRECT), ...allies], min: 1, max: 1 };
    s.log.push(name(s, attacker) + ' để người chơi còn lại chọn đích tấn công.');
    return [];
  }
  return finishAttackDeclaration(s);
}

export function beginEffectBattle(s: GameState, attacker: number, defender: number): void {
  const a = s.cards[attacker], d = s.cards[defender];
  if (s.attack || s.phase !== 'main1' || !a?.faceUp || !onField(s, attacker, s.turnPlayer)
    || !d || !onField(s, defender, s.turnPlayer === 0 ? 1 : 0)) return;
  s.attack = { attacker, target: defender, defenders: monsters(s, d.controller).length, effectBattle: true };
  s.battleStep = 'damage';
  s.damageStep = 'start';
  collectDamageStepTriggers(s, 'start');
}

function finishAttackDeclaration(s: GameState): GameEvent[] {
  const { attacker, target, forcedDoubleDamage } = s.attack!;
  const p = s.turnPlayer;
  const opp = (1 - p) as PlayerId;
  s.log.push(target === null
    ? `${name(s, attacker)} tấn công trực tiếp Người chơi ${opp + 1}.`
    : `${name(s, attacker)} tấn công ${s.cards[target].faceUp ? name(s, target) : 'một quái úp'}.`);
  const element = elementOf(s, attacker);
  const reactions = element && target !== null ? applyElement(s, attacker, target, element) : [];
  if (forcedDoubleDamage && !reactions.some(e => e.reaction === 'vaporize'))
    reactions.push(...announceVaporize(s, attacker));
  return [{ type: 'attackDeclared', player: p, card: attacker, stepStart: true },
    { type: 'attackTargeted', player: target === null ? opp : s.cards[target].controller, card: target ?? undefined }, ...reactions];
}

/**
 * Mở cửa sổ priority cho bước hiện tại của đòn tấn công: người có lượt trước, rồi đối thủ.
 * Không ai dùng được gì thì đi tiếp một bước (advanceBattle).
 */
export function battleTick(s: GameState): GameEvent[] {
  if (s.attack?.substitutions) return advanceBattle(s);
  for (const p of [s.turnPlayer, (1 - s.turnPlayer) as PlayerId]) {
    s.priority = p; // canActivate chỉ cho người giữ priority
    if (hasResponse(s, p)) {
      givePriority(s, p);
      return [];
    }
  }
  s.priority = null;
  return advanceBattle(s);
}

/** Pass trong cửa sổ của đòn tấn công (chain trống): người có lượt pass thì tới đối thủ, đối thủ pass thì đi tiếp. */
export function passBattleWindow(s: GameState, p: PlayerId): GameEvent[] {
  const opp = (1 - s.turnPlayer) as PlayerId;
  if (p === s.turnPlayer) {
    s.priority = opp;
    if (hasResponse(s, opp)) {
      givePriority(s, opp);
      return [];
    }
  }
  s.priority = null;
  return advanceBattle(s);
}

/**
 * Đi một bước của đòn tấn công sau khi cửa sổ đóng:
 * battle → replay nếu cần → damage/start → beforeCalc (lật quái úp) → calc → afterCalc → end.
 */
function advanceBattle(s: GameState): GameEvent[] {
  const at = s.attack!;
  const tp = s.turnPlayer;
  const opp = (1 - tp) as PlayerId;
  if (s.damageStep === 'end') {
    if (at.endPhase) s.battleStep = 'end';
    return endAttack(s);
  }
  if (s.damageStep === 'afterCalc') {
    const substitutions = (at.substitutions ??= { processed: [], saved: [], events: [] });
    for (const { uid, seq } of at.destroyed ?? []) {
      if (substitutions.processed.includes(uid) || s.cards[uid]?.moveSeq !== seq) continue;
      const opponent = uid === at.attacker ? at.target ?? undefined : at.attacker;
      const substitute = tryDestructionOffer(s, uid) ?? tryParallelStandReplacement(s, uid)
        ?? destructionPrevention(s, uid, 'battle', opponent, 'standOnly')
        ?? tryDestructionSubstitute(s, uid);
      if (s.prompt) return [];
      substitutions.processed.push(uid);
      if (substitute) { substitutions.saved.push(uid); substitutions.events.push(...substitute); }
    }
    const events = substitutions.events;
    if (substitutions.saved.length) at.destroyed = at.destroyed?.filter(({ uid }) => !substitutions.saved.includes(uid));
    delete at.substitutions;
    s.damageStep = 'end';
    const fighters = (at.destroyed?.length ? [at.attacker, at.target] : []).flatMap(u => {
      const card = u === null ? undefined : s.cards[u];
      const other = u === at.attacker ? at.target : at.attacker;
      return card ? [{ uid: card.uid, controller: card.controller, atk: combatAtk(s, card.uid, other), level: currentLevel(s, card.uid), originalAtk: originalStat(s, card.uid, 'atk'), tags: new Set([...defOf(s, card.uid).tags, ...(card.gainedTags ?? [])]) }] : [];
    });
    const destroyed = (at.destroyed ?? []).filter(({ uid, seq }) => s.cards[uid]?.moveSeq === seq).map(({ uid, seq }) => {
      const opponent = uid === at.attacker ? at.target ?? undefined : at.attacker;
      return { uid, seq, opponent, redirect: destructionDestination(s, uid, 'battle', opponent) };
    });
    for (const { uid, seq, opponent: battleOpponent, redirect } of destroyed) {
      const c = s.cards[uid];
      if (!c || c.moveSeq !== seq) continue;
      const winner = fighters.find(f => f.uid === battleOpponent && f.controller !== c.controller);
      const loser = fighters.find(f => f.uid === uid);
      const battleComparison = winner && loser && {
        level: winner.level !== null && loser.level !== null && winner.level < loser.level,
        originalAtk: winner.originalAtk < loser.originalAtk,
      };
      if (winner) {
        const kills = s.players[winner.controller].battleKills ??= {};
        for (const tag of winner.tags) kills[tag] = (Object.hasOwn(kills, tag) ? kills[tag] : 0) + 1;
      }
      const tokenDestroyed = c.token ? true as const : undefined;
      const countersBefore = c.namedCounters ? { ...c.namedCounters } : undefined;
      events.push({ type: 'destroyed', player: c.controller, card: uid, from: c.zone, tokenDestroyed, countersBefore },
        { type: 'destroyedByBattle', player: c.controller, card: uid, from: c.zone, battleOpponent, battleComparison, amount: winner?.atk, tokenDestroyed, countersBefore,
          ...((c.token || c.owner !== c.controller) && { cardOwner: c.owner }) });
      s.log.push(`${name(s, uid)} bị phá huỷ trong chiến đấu.`);
      events.push(...moveDestroyed(s, uid, redirect, winner?.controller));
      if (s.cards[uid]) s.cards[uid].destroyedByBattleTurn = s.turn;
    }
    const overload = at.overloaded;
    const target = overload && s.cards[overload.uid];
    if (overload && target?.moveSeq === overload.seq && s.cards[at.attacker]) {
      events.push(...runAction(s, { source: at.attacker, controller: tp, targets: [overload.uid], targetSeqs: [overload.seq] },
        { type: 'destroy' }));
    }
    collectDamageStepTriggers(s, 'end');
    if (events.length) events[0] = { ...events[0], stepStart: true };
    return events;
  }
  if (!onField(s, at.attacker, tp) || !s.cards[at.attacker].faceUp
    || (!at.effectBattle && s.cards[at.attacker].position !== 'atk')
    || (at.effectBattle && at.target !== null && !onField(s, at.target, opp))) return endAttack(s); // quái tấn công rời sân / đổi thế
  if (s.battleStep === 'battle') {
    const gone = at.target !== null && !onField(s, at.target, at.redirectedToOwn ? tp : opp);
    const choices = legalAttackChoices(s, tp, at.attacker);
    if (gone || (!at.redirectedToOwn && monsters(s, opp).length !== at.defenders) || (!at.forcedTarget && !choices.includes(at.target))) {
      s.prompt = { id: s.nextUid++, player: tp, kind: 'replay', options: [...choices.map(uid => uid ?? REPLAY_DIRECT), REPLAY_CANCEL], min: 1, max: 1 };
      s.log.push('Số quái của đối thủ thay đổi: chọn lại mục tiêu.');
      return [];
    }
    s.battleStep = 'damage';
    s.damageStep = 'start';
    collectDamageStepTriggers(s, 'start');
    return [];
  }
  if (s.damageStep === 'start') {
    s.damageStep = 'beforeCalc';
    const t = at.target !== null ? s.cards[at.target] : null;
    if (t && onField(s, t.uid, at.redirectedToOwn ? tp : opp) && !t.faceUp) {
      t.battleFlippedTurn = s.turn;
      t.faceUp = true; // lật ở đầu Damage Step; event 'flipped' phát sau damage calc để hiệu ứng flip resolve sau đó
      at.flipped = true;
      s.log.push(`${name(s, t.uid)} bị lật ngửa.`);
    }
    collectDamageStepTriggers(s, 'beforeCalc');
    return [];
  }
  if (s.damageStep === 'beforeCalc') {
    s.damageStep = 'calc';
    return [];
  }
  if (s.damageStep === 'calc') {
    const events = damageCalc(s);
    s.damageStep = 'afterCalc';
    collectDamageStepTriggers(s, 'afterCalc');
    if (at.flipped && at.target !== null) events.push({ type: 'flipped', player: at.redirectedToOwn ? tp : opp, card: at.target,
      from: s.cards[at.target]?.zone, flipMethod: 'battle' });
    if (events.length) events[0] = { ...events[0], stepStart: true }; // mọi thứ của damage calc xảy ra cùng lúc
    return events;
  }
  return endAttack(s);
}

export function endAttack(s: GameState): GameEvent[] {
  for (const uid of s.attack?.temporaryStats ?? []) {
    const card = s.cards[uid];
    if (card) card.mods = card.mods.filter(mod => !mod.untilAttack);
  }
  Object.assign(s, { attack: null, battleStep: s.phase !== 'battle' ? null : s.battleStep === 'end' ? 'end' : 'battle', damageStep: null });
  return [];
}

export function redirectAttack(s: GameState, uid: number, allowFaceDown = false): GameEvent[] {
  const attack = s.attack;
  const target = s.cards[uid];
  if (!attack || s.damageStep || uid === attack.target || (!allowFaceDown && !target?.faceUp) || !onField(s, uid, (1 - s.turnPlayer) as PlayerId)) return [];
  attack.target = uid;
  attack.forcedTarget = true;
  delete attack.redirectedToOwn;
  recordTarget(s, attack.attacker, uid);
  attack.defenders = monsters(s, target.controller).length;
  delete attack.vaporized;
  delete attack.overloaded;
  return [{ type: 'attackTargeted', player: target.controller, card: uid, stepStart: true }];
}

/** Trả lời prompt replay: chọn mục tiêu mới, REPLAY_DIRECT hoặc REPLAY_CANCEL (quái vẫn tính là đã tấn công). */
export function respondReplay(s: GameState, choice: number): GameEvent[] {
  const at = s.attack!;
  if (at.choosingInitialTarget) {
    delete at.choosingInitialTarget;
    at.target = choice === REPLAY_DIRECT ? null : choice;
    if (at.target !== null && s.cards[at.target].controller === s.turnPlayer) {
      at.redirectedToOwn = true;
      at.forcedTarget = true;
    }
    recordTarget(s, at.attacker, at.target);
    return (s.eventsThisStep = finishAttackDeclaration(s));
  }
  if (choice === REPLAY_CANCEL) {
    s.log.push(`${name(s, at.attacker)} không tấn công nữa.`);
    endAttack(s);
    return [];
  }
  const target = choice === REPLAY_DIRECT ? null : choice;
  if (at.target !== target) {
    delete at.vaporized;
    delete at.overloaded;
  }
  at.target = target;
  delete at.forcedTarget;
  delete at.redirectedToOwn;
  recordTarget(s, at.attacker, target);
  at.replay = true;
  at.defenders = monsters(s, (1 - s.turnPlayer) as PlayerId).length;
  s.log.push(at.target === null ? `${name(s, at.attacker)} chuyển sang tấn công trực tiếp.` : `${name(s, at.attacker)} chuyển sang tấn công ${name(s, at.target)}.`);
  // Replay chỉ chọn lại mục tiêu của đòn cũ, không mở lại thời điểm tuyên bố tấn công.
  return (s.eventsThisStep = at.target === null ? []
    : [{ type: 'attackTargeted', player: (1 - s.turnPlayer) as PlayerId, card: at.target, stepStart: true }]);
}

function battleDamage(s: GameState, p: PlayerId, n: number, source: number): GameEvent[] {
  if (n <= 0) return [];
  const target = s.attack?.target;
  if (s.attack && target != null) {
    const attacker = s.attack.attacker;
    if (defOf(s, attacker).id === defOf(s, target).id
      && [attacker, target].some(u => hasStatic(s, u, 'noBattleDamageAgainstSameName'))) return [];
  }
  if (s.attack?.vaporized || s.attack?.forcedDoubleDamage) n *= 2;
  const by = s.cards[source].controller;
  const actual = resolveDamage(s, p, n, 'battle', by, source);
  if (by === p || s.attack?.attacker !== source || !actual.some(event => event.type === 'battleDamage' && event.player === p)) return actual;
  const reflect = monstersOf(s, p).find(uid => s.cards[uid].faceUp && !isNegated(s, uid)
    && defOf(s, uid).effects.some(effect => effect.reflectScoredAttacks && countersOn(s.cards[source], effect.reflectScoredAttacks) > 0));
  const damage = actual.reduce((sum, event) => sum + (event.type === 'battleDamage' && event.player === p ? event.amount ?? 0 : 0), 0);
  return reflect === undefined ? actual : [...actual, ...resolveDamage(s, by, damage, 'battle', p, reflect, true)];
}

/** Quái có bị phá bởi chiến đấu không; bản OncePerTurn dùng lượt miễn phá (ghi battleIndestructibleUsedTurn). */
function survives(s: GameState, uid: number, other: number, events: GameEvent[]): boolean {
  if (hasStatic(s, uid, 'cannotBeDestroyedByBattle')) return true;
  const c = s.cards[uid];
  const protectsHost = !isNegated(s, uid) && c.overlay.some(material => {
    const filter = defOf(s, material).protectOverlayHostFromBattle;
    return filter && matches(s, c.controller, uid, filter, material);
  });
  if ((protectsHost || hasStatic(s, uid, 'cannotBeDestroyedByBattleOncePerTurn')) && c.battleIndestructibleUsedTurn !== s.turn) {
    c.battleIndestructibleUsedTurn = s.turn;
    return true;
  }
  if (replaceDestruction(s, uid, 'battle')) return true;
  const protection = destructionPrevention(s, uid, 'battle', other, 'beforeStand');
  if (!protection) return false;
  events.push(...protection);
  return true;
}

/**
 * Tính sát thương chiến đấu cho s.attack. Công đấu công: bên thấp hơn bị phá, chịu phần chênh lệch; bằng nhau thì cả hai
 * bị phá (trừ khi cùng 0 ATK). Công đấu thủ: ATK > DEF phá quái thủ, chỉ gây sát thương khi có piercing; ATK < DEF người tấn
 * công chịu chênh lệch. noBattleDamageInDef: quái thủ đó không để người điều khiển nó nhận sát thương chiến đấu.
 */
function combatAtk(s: GameState, uid: number, opponent: number | null): number {
  let atk = currentAtk(s, uid);
  if (opponent !== null && s.cards[opponent] && hasTag(s, uid, 'pokemon')) {
    if (pokemonHasAdvantage(s, uid, opponent)) atk += 1000;
    else if (pokemonHasAdvantage(s, opponent, uid)) atk = Math.max(0, atk - 500);
  }
  for (const mod of s.attack?.atkMultipliers ?? [])
    if (mod.uid === uid && s.cards[uid].moveSeq === mod.seq && opponent !== null && pokemonHasAdvantage(s, uid, opponent))
      atk = Math.floor(atk * mod.factor);
  return atk;
}

export function willTakeBattleDamage(s: GameState, p: PlayerId): boolean {
  const attack = s.attack, attacker = attack && s.cards[attack.attacker];
  if (!attack || !attacker) return false;
  const defender = attack.target === null ? undefined : s.cards[attack.target];
  if (attack.target !== null && !defender) return false;
  const a = combatAtk(s, attacker.uid, attack.target);
  const def = defender && (defender.position === 'def' ? currentDef(s, defender.uid) : combatAtk(s, defender.uid, attacker.uid));
  const mayPierce = defender?.position === 'def' && hasStatic(s, attacker.uid, 'piercing')
    && !hasStatic(s, defender.uid, 'noBattleDamageInDef');
  const takesDamage = attacker.controller === p ? def !== undefined && (def > a
    || (attack.redirectedToOwn && a > def && (defender?.position === 'atk' || mayPierce)))
    : defender?.position !== 'def' || (hasStatic(s, attacker.uid, 'piercing') && !hasStatic(s, defender.uid, 'noBattleDamageInDef'));
  if (!takesDamage) return false;
  const source = attacker.controller === p && def !== undefined && def > a ? defender!.uid : attacker.uid;
  const amount = Math.abs(a - (def ?? 0));
  if (attacker.controller !== p && def !== undefined && a <= def) return false;
  const preview = { ...s, players: structuredClone(s.players), log: [] };
  return battleDamage(preview, p, amount, source).some(event => event.type === 'battleDamage' && event.player === p);
}

export function damageCalc(s: GameState): GameEvent[] {
  const at = s.attack;
  if (!at) return [];
  const a = at.attacker;
  const tp = s.cards[a].controller;
  const opp = (1 - tp) as PlayerId;
  const atk = combatAtk(s, a, at.target);
  if (at.target === null) {
    const hit = battleDamage(s, opp, atk, a);
    const reward = s.cards[a].directHitCounter;
    if (reward?.turn === s.turn && hit.some(event => event.type === 'battleDamage' && event.player === opp)) {
      const field = s.players[reward.player].field;
      const holder = field !== null && defOf(s, field).id === 'tran-chung-ket' ? field
        : monsters(s, reward.player).find(uid => s.cards[uid].faceUp && defOf(s, uid).monsterType === 'xyz' && hasTag(s, uid, 'bong-da'));
      if (holder !== undefined) hit.push(...runAction(s, { source: holder, controller: reward.player, targets: [], targetSeqs: [] },
        { type: 'addCounter', target: { select: 'self' }, counter: reward.name, count: 1 }));
    }
    return hit;
  }
  const t = at.target;
  const defender = at.redirectedToOwn ? tp : opp;
  if (!onField(s, t, defender)) return []; // mục tiêu rời sân trong Damage Step: không tính
  const events: GameEvent[] = [];
  const lose: number[] = [];
  if (s.cards[t].position === 'atk') {
    const ta = combatAtk(s, t, a);
    if (atk > ta) { events.push(...battleDamage(s, defender, atk - ta, a)); lose.push(t); }
    else if (atk < ta) { events.push(...battleDamage(s, tp, ta - atk, t)); lose.push(a); }
    else if (atk > 0) lose.push(t, a);
  } else {
    const td = currentDef(s, t);
    if (atk > td) {
      if (hasStatic(s, a, 'piercing') && !hasStatic(s, t, 'noBattleDamageInDef')) events.push(...battleDamage(s, defender, atk - td, a));
      lose.push(t);
    } else if (atk < td) events.push(...battleDamage(s, tp, td - atk, t));
  }
  // Xét miễn phá lúc tính sát thương. Cuối Damage Step chỉ gửi lá còn cùng moveSeq.
  at.destroyed = lose.filter(u => !survives(s, u, u === a ? t : a, events))
    .map(uid => ({ uid, seq: s.cards[uid].moveSeq }));
  return events;
}
