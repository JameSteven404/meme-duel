import type { EffectDef, StaticDef } from '../cards/schema';
import { evalAmount } from './effects/amount';
import { evalCondition } from './effects/condition';
import { defOf, isNegated, kindOf, matches } from './effects/filter';
import { effectAt, liveEffectIndices } from './pendulum';
import type { GameState } from './types';

const ON_FIELD = ['mmz', 'emz', 'stz', 'field'];

/**
 * Hiệu ứng continuous đang có hiệu lực: lá ngửa trên sân (quái, Phép/Bẫy Duy trì, Phép Sân), không bị vô hiệu,
 * condition của hiệu ứng đang đúng.
 */
function liveContinuous(s: GameState): { src: number; eff: EffectDef }[] {
  const out: { src: number; eff: EffectDef }[] = [];
  for (const c of Object.values(s.cards)) {
    if (!c.faceUp || !ON_FIELD.includes(c.zone) || isNegated(s, c.uid)) continue;
    for (const i of liveEffectIndices(s, c.uid)) {
      const eff = effectAt(defOf(s, c.uid), i)!;
      if (eff.type === 'continuous' && evalCondition(s, c.controller, eff.condition, c.uid)) out.push({ src: c.uid, eff });
    }
  }
  return out;
}

// Chặn đệ quy: condition/filter của modifier có thể hỏi ATK của lá đang được tính (vd. atkMin).
const computing = new Set<number>();

const liveMods = (s: GameState, uid: number, k: 'atk' | 'def') =>
  s.cards[uid].mods.filter(m => m.stat === k && (m.untilTurn === null || m.untilTurn >= s.turn) && (!m.untilBattle || s.phase === 'battle'));

/**
 * Giá trị sau gốc + các set, chưa cộng add và hiệu ứng duy trì. swapStats đổi giá trị này để các phần cộng
 * (add, duy trì) áp sau khi đổi và không bị tính hai lần.
 */
export function setStatValue(s: GameState, uid: number, k: 'atk' | 'def'): number {
  let v = defOf(s, uid)[k] ?? 0;
  const mods = liveMods(s, uid, k);
  for (const m of mods) {
    if (m.mode === 'base') v += m.value;
    else if (m.mode === 'baseSet') v = m.value;
  }
  for (const m of mods) if (m.mode === 'set') v = m.value;
  return v;
}

function stat(s: GameState, uid: number, k: 'atk' | 'def'): number {
  let v = setStatValue(s, uid, k);
  for (const m of liveMods(s, uid, k)) if (m.mode === 'add') v += m.value;
  if (!computing.has(uid)) {
    computing.add(uid);
    try {
      for (const { src, eff } of liveContinuous(s)) {
        const p = s.cards[src].controller;
        for (const m of eff.modifiers ?? [])
          if (m.stat === k && matches(s, p, uid, m.filter, src) && evalCondition(s, p, m.condition, src) && !isUnaffected(s, uid, src))
            v += evalAmount(s, p, m.amount, { source: src, controller: p, targets: [], targetSeqs: [] });
      }
    } finally {
      computing.delete(uid);
    }
  }
  return Math.max(0, v);
}

/** ATK hiện tại: gốc → các set theo thứ tự → cộng các add → cộng modifiers của hiệu ứng duy trì → kẹp ở 0. */
export const currentAtk = (s: GameState, uid: number): number => stat(s, uid, 'atk');
export const currentDef = (s: GameState, uid: number): number => stat(s, uid, 'def');

/**
 * Lá có static k không. Hiệu ứng continuous có static mà không có target.filter thì áp cho chính lá;
 * có target.filter thì trao cho mọi lá khớp filter (nhìn từ người điều khiển lá nguồn).
 */
export function hasStatic(s: GameState, uid: number, k: StaticDef): boolean {
  const c = s.cards[uid];
  if (!c) return false;
  if (c.grants?.some(g => g.k === k && (g.untilTurn === null || g.untilTurn >= s.turn))) return true;
  return liveContinuous(s).some(({ src, eff }) => eff.static?.includes(k) &&
    (eff.target?.filter ? matches(s, s.cards[src].controller, uid, eff.target.filter, src) : src === uid));
}

/** Hiệu ứng của lá byUid có bị lá uid miễn nhiễm không. Lá luôn chịu hiệu ứng của chính nó. */
export function isUnaffected(s: GameState, uid: number, byUid: number): boolean {
  const by = s.cards[byUid];
  if (!by || !s.cards[uid] || uid === byUid) return false;
  const kind = kindOf(s, byUid);
  return (kind === 'trap' && hasStatic(s, uid, 'unaffectedByTraps'))
    || (kind === 'monster' && hasStatic(s, uid, 'unaffectedByOtherMonsters'))
    || (by.controller !== s.cards[uid].controller && hasStatic(s, uid, 'unaffectedByOpponent'));
}
