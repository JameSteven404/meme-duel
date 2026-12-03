import type { ActionType, EffectDef, StaticDef } from '../cards/schema';
import { evalAmount } from './effects/amount';
import { evalCondition } from './effects/condition';
import { defOf, hasTag, isNegated, kindOf, matches } from './effects/filter';
import { levelOf } from './overlay';
import { afraidOfWater, fruitSuppressed } from './devilFruit';
import { effectAt, liveEffectIndices } from './pendulum';
import type { GameState, PlayerId } from './types';

const ON_FIELD = ['mmz', 'emz', 'stz', 'field'];

/**
 * Hiệu ứng continuous đang có hiệu lực: lá ngửa trên sân (quái, Phép/Bẫy Duy trì, Phép Sân), không bị vô hiệu,
 * condition của hiệu ứng đang đúng.
 */
export function liveContinuous(s: GameState): { src: number; effectIndex: number; eff: EffectDef }[] {
  const out: { src: number; effectIndex: number; eff: EffectDef }[] = [];
  for (const c of Object.values(s.cards)) {
    if (!ON_FIELD.includes(c.zone) || isNegated(s, c.uid) || fruitSuppressed(s, c.uid)) continue;
    for (const i of liveEffectIndices(s, c.uid)) {
      const eff = effectAt(defOf(s, c.uid), i)!;
      if (eff.type === 'continuous' && c.faceUp !== !!eff.whileFaceDown
        && evalCondition(s, c.controller, eff.condition, c.uid)) out.push({ src: c.uid, effectIndex: i, eff });
    }
  }
  return out;
}

export function monsterActivationBlocked(s: GameState, p: PlayerId, uid: number): boolean {
  if (kindOf(s, uid) !== 'monster') return false;
  const lower = s.players[p].lowerAtkActivationLock;
  if (lower?.turn === s.turn) {
    const source = s.cards[lower.source];
    const threshold = source?.moveSeq === lower.seq && source.faceUp ? currentAtk(s, lower.source) : lower.atk;
    if (currentAtk(s, uid) < threshold) return true;
  }
  return s.players[p].monsterEffectsLockedTurn === s.turn
    || (s.cards[uid].zone === 'hand' && liveContinuous(s).some(({ src, eff }) =>
      eff.stopOpponentHandMonsterEffects && s.cards[src].controller !== p));
}

export function canBanish(s: GameState, p: PlayerId, uid: number): boolean {
  const c = s.cards[uid];
  return c.zone !== 'gy' || c.owner === p || !liveContinuous(s).some(({ src, eff }) =>
    eff.protectGraveFromBanish && s.cards[src].controller === c.owner);
}

export function handProtectedFromDiscard(s: GameState, p: PlayerId): boolean {
  return liveContinuous(s).some(({ src, eff }) => s.cards[src].controller === p && eff.protectHandFromDiscard);
}

export function graveEffectsBlocked(s: GameState, p: PlayerId): boolean {
  return (s.players[p].graveLockedUntil ?? -1) >= s.turn || liveContinuous(s).some(({ src, eff }) => s.cards[src].controller !== p
    && eff.static?.includes('oppCannotActivateFromGY'));
}

// Chặn đệ quy: condition/filter của modifier có thể hỏi ATK của lá đang được tính (vd. atkMin).
const computing = new Set<number>();
const checkingCap = new Set<number>();

const liveMods = (s: GameState, uid: number, k: 'atk' | 'def' | 'level') =>
  s.cards[uid].mods.filter(m => m.stat === k && (m.untilTurn === null || m.untilTurn >= s.turn) && (!m.untilBattle || s.phase === 'battle'));

/** Chỉ số gốc có tính các hiệu ứng đổi trực tiếp chỉ số gốc. */
export function originalStat(s: GameState, uid: number, k: 'atk' | 'def'): number {
  const def = defOf(s, uid);
  let v = def[k] ?? 0;
  const c = s.cards[uid];
  if (k === 'atk' && def.baseAtkWhen && c.faceUp && (c.zone === 'mmz' || c.zone === 'emz')
    && !isNegated(s, uid) && evalCondition(s, c.controller, def.baseAtkWhen.condition, uid))
    v = def.baseAtkWhen.value;
  for (const m of liveMods(s, uid, k)) {
    if (m.mode === 'base') v += m.value;
    else if (m.mode === 'baseSet') v = m.value;
  }
  return v;
}

/** Giá trị sau khi đặt chỉ số. swapStats dùng mức này để tránh cộng hiệu ứng duy trì hai lần. */
export function setStatValue(s: GameState, uid: number, k: 'atk' | 'def'): number {
  let v = originalStat(s, uid, k);
  for (const m of liveMods(s, uid, k)) if (m.mode === 'set') v = m.value;
  return v;
}

function stat(s: GameState, uid: number, k: 'atk' | 'def', clamp = true): number {
  if ((s.cards[uid].printedStatsUntil ?? -1) >= s.turn) return defOf(s, uid)[k] ?? 0;
  let v = setStatValue(s, uid, k);
  if (k === 'atk' && (s.cards[uid].zone === 'mmz' || s.cards[uid].zone === 'emz') && hasTag(s, uid, 'one-piece'))
    v += 100 * (s.cards[uid].namedCounters?.['truy-na'] ?? 0);
  if (k === 'atk' && afraidOfWater(s, uid)) v -= 500;
  const noFlipBonus = k === 'atk' && s.phase === 'battle' && s.cards[uid].battleFlippedTurn === s.turn
    && liveContinuous(s).some(({ src, eff }) => eff.stopNewlyFlippedOpponentAtkGains && s.cards[src].controller !== s.cards[uid].controller);
  for (const m of liveMods(s, uid, k)) if (m.mode === 'add' && (!noFlipBonus || m.value <= 0)) v += m.value;
  if (!computing.has(uid)) {
    computing.add(uid);
    try {
      for (const { src, eff } of liveContinuous(s)) {
        const p = s.cards[src].controller;
        for (const m of eff.modifiers ?? [])
          if (m.stat === k && matches(s, p, uid, m.filter, src) && evalCondition(s, p, m.condition, src) && !isUnaffected(s, uid, src))
          {
            const delta = m.amountFromLpGap ? Math.min(m.amountFromLpGap.max, Math.floor(Math.max(0, s.players[1 - p].lp - s.players[p].lp) * m.amountFromLpGap.multiplier))
              : evalAmount(s, p, m.amount, { source: src, controller: p,
              targets: typeof m.amount !== 'number' && m.amount.per === 'targetOverlayCount' ? [uid] : [], targetSeqs: [] });
            if (!noFlipBonus || delta <= 0) v += delta;
          }
      }
    } finally {
      computing.delete(uid);
    }
  }
  if (k === 'atk' && s.cards[uid].atkCaps?.length && !checkingCap.has(uid)) {
    checkingCap.add(uid);
    try {
      for (const rule of s.cards[uid].atkCaps!) {
        if (rule.untilTurn < s.turn) continue;
        const eligible = Object.values(s.cards).filter(other => other.uid !== uid
          && matches(s, s.cards[uid].controller, other.uid, rule.filter, uid));
        if (eligible.length) v = Math.min(v, Math.max(...eligible.map(other => currentAtk(s, other.uid))));
      }
    } finally { checkingCap.delete(uid); }
  }
  return clamp ? Math.max(0, v) : v;
}

/** ATK hiện tại: gốc → các set theo thứ tự → cộng các add → cộng modifiers của hiệu ứng duy trì → kẹp ở 0. */
export const currentAtk = (s: GameState, uid: number): number => stat(s, uid, 'atk');
export const unclampedAtk = (s: GameState, uid: number): number => stat(s, uid, 'atk', false);
export const currentDef = (s: GameState, uid: number): number => stat(s, uid, 'def');

const computingLevel = new Set<number>();

/** Level hiệu lực của quái ngửa trên sân. Lá Xyz và Link không có Level. */
export function currentLevel(s: GameState, uid: number): number | null {
  const c = s.cards[uid];
  const def = defOf(s, uid);
  const printed = levelOf(def);
  if (printed === null || !c.faceUp || (c.zone !== 'mmz' && c.zone !== 'emz')
    || (def.ignoresLevelChanges && !isNegated(s, uid))) return printed;

  let n = printed;
  for (const mod of liveMods(s, uid, 'level')) {
    if (mod.mode === 'set' || mod.mode === 'baseSet') n = mod.value;
    else n += mod.value;
  }
  if (!computingLevel.has(uid)) {
    computingLevel.add(uid);
    try {
      for (const { src, eff } of liveContinuous(s)) {
        const amount = eff.levelModifier;
        if (amount === undefined || !Number.isSafeInteger(amount)) continue;
        const filter = eff.target?.filter;
        if ((filter ? matches(s, s.cards[src].controller, uid, filter, src) : src === uid)
          && !isUnaffected(s, uid, src)) n += amount;
      }
    } finally {
      computingLevel.delete(uid);
    }
  }
  return Math.max(1, n);
}

export function additionalAttacks(s: GameState, uid: number): number {
  const c = s.cards[uid];
  if (!c || !c.faceUp || isNegated(s, uid)) return 0;
  const effects = defOf(s, uid).effects.filter(e => e.type === 'continuous' && e.additionalAttacks !== undefined);
  return effects.reduce((n, e) => n + (evalCondition(s, c.controller, e.condition, uid)
    ? evalAmount(s, c.controller, e.additionalAttacks!, { source: uid, controller: c.controller, targets: [], targetSeqs: [] }) : 0), 0);
}

/**
 * Lá có static k không. Hiệu ứng continuous có static mà không có target.filter thì áp cho chính lá;
 * có target.filter thì trao cho mọi lá khớp filter (nhìn từ người điều khiển lá nguồn).
 */
export function hasStatic(s: GameState, uid: number, k: StaticDef, source?: number): boolean {
  const c = s.cards[uid];
  if (!c) return false;
  if (k === 'cannotAttack' && c.controlUntil?.cannotAttack) return true;
  if (s.attack?.temporaryGrants?.some(grant => grant.uid === uid && grant.seq === c.moveSeq && grant.key === k)) return true;
  if (s.players[c.controller].staticAuras?.some(aura => aura.rule === k && aura.untilTurn >= s.turn
    && matches(s, c.controller, uid, aura.filter))) return true;
  if (c.grants?.some(g => g.k === k && (g.untilTurn === null || g.untilTurn >= s.turn)
    && (!g.sourceFilter || (source !== undefined && matches(s, c.controller, source, g.sourceFilter, uid))))) return true;
  return liveContinuous(s).some(({ src, eff }) => eff.static?.includes(k)
    && (!eff.staticSourceFilter || (source !== undefined && matches(s, c.controller, source, eff.staticSourceFilter, uid))) &&
    (eff.target?.filter ? matches(s, s.cards[src].controller, uid, eff.target.filter, src) : src === uid));
}

export function protectedFromOpponentAction(s: GameState, uid: number, player: PlayerId, action: ActionType): boolean {
  const card = s.cards[uid];
  return card.controller !== player && (action === 'changePosition' || action === 'bounce' || action === 'takeControl')
    && liveContinuous(s).some(({ src, eff }) => eff.protectedFromOpponentActions?.includes(action)
      && (eff.target?.filter ? matches(s, s.cards[src].controller, uid, eff.target.filter, src) : src === uid));
}

/** Hiệu ứng của lá byUid có bị lá uid miễn nhiễm không. Lá luôn chịu hiệu ứng của chính nó. */
export function isUnaffected(s: GameState, uid: number, byUid: number): boolean {
  const by = s.cards[byUid];
  if (!by || !s.cards[uid] || uid === byUid) return false;
  const kind = kindOf(s, byUid);
  if (defOf(s, uid).effects.some(effect => effect.immuneToSources) && liveContinuous(s)
    .some(({ src, eff }) => src === uid && eff.immuneToSources && matches(s, s.cards[uid].controller, byUid, eff.immuneToSources, uid))) return true;
  return (kind === 'trap' && hasStatic(s, uid, 'unaffectedByTraps'))
    || (by.token && hasStatic(s, uid, 'unaffectedByTokens'))
    || (kind === 'spell' && (defOf(s, byUid).subtype === 'equip' || by.equippedTo !== null)
      && by.controller !== s.cards[uid].controller && hasStatic(s, uid, 'unaffectedByOpponentEquips'))
    || (kind === 'spell' && defOf(s, byUid).subtype === 'continuous' && hasStatic(s, uid, 'unaffectedByContinuousSpells'))
    || (kind === 'monster' && hasStatic(s, uid, 'unaffectedByOtherMonsters'))
    || (by.controller !== s.cards[uid].controller && hasStatic(s, uid, 'unaffectedByOpponent', byUid));
}

export function canPayLp(s: GameState, p: PlayerId, amount: number): boolean {
  return amount <= s.players[p].lp && !Object.values(s.cards).some(c => c.controller === p && c.faceUp
    && ON_FIELD.includes(c.zone) && hasStatic(s, c.uid, 'preventOwnLpCosts'));
}
