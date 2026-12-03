import { canActivate } from './activate';
import { activationKindBlocked } from './activationRules';
import { legalAttackChoices, mayDeclareAttack } from './battle';
import { canDefuse, DEFUSE_C4 } from './c4';
import { hasStatic, liveContinuous } from './continuous';
import { countOptions, currentName, defOf, nameActivationBlocked, shareLevel } from './effects/filter';
import { combos, contactFusionOptions } from './fusion';
import { linkOptions } from './linkSummon';
import { liveEffectIndices, pendulumCandidates, pendulumRange, pendulumSummonsAllowed, PENDULUM_ZONES } from './pendulum';
import { canGeminiSummon, canHandSummon, canUseNormalSummon, HAND_SUMMON, tributeRequirement, validTributes } from './summon';
import { synchroOptions } from './synchro';
import type { Action, GameState, PlayerId } from './types';
import { xyzOptions } from './xyz';
import { monstersOf, openMmz } from './zones';

const MAX_COMBOS = 50;

/** Prompt 'materials': chỉ các tổ hợp hợp lệ (fusion.ts) mới là câu trả lời đúng. */
const materialSets = (pr: GameState['prompt']) => (pr?.context as { sets?: number[][] } | undefined)?.sets;
const distinctNames = (pr: GameState['prompt']) => (pr?.context as { distinctNames?: true } | undefined)?.distinctNames;
const differentControllers = (pr: GameState['prompt']) => (pr?.context as { differentControllers?: true } | undefined)?.differentControllers;
const sameLevel = (pr: GameState['prompt']) => (pr?.context as { sameLevel?: true } | undefined)?.sameLevel;

function activations(s: GameState, p: PlayerId): Action[] {
  return Object.values(s.cards).filter(c => c.controller === p).flatMap(c =>
    liveEffectIndices(s, c.uid).flatMap(i => (canActivate(s, p, c.uid, i) ? [{ type: 'activate' as const, uid: c.uid, effectIndex: i }] : [])));
}

/**
 * Mọi action p làm được lúc này. Có prompt: chỉ người được hỏi có action (priority: pass + activate; còn lại: respond).
 * Không có prompt: người có lượt có mọi hành động của pha hiện tại cùng nextPhase; đối thủ không có gì.
 */
export function legalActions(s: GameState, p: PlayerId): Action[] {
  if (s.winner !== null) return [];
  const pr = s.prompt;
  if (pr) {
    if (pr.player !== p) return [];
    if (pr.kind === 'priority') return [{ type: 'pass' }, ...activations(s, p)];
    // isLegal nhận mọi hoán vị. Bot có thể giữ nguyên thứ tự các lá vừa xem.
    if ((pr.context as { deckOrder?: true } | undefined)?.deckOrder)
      return [{ type: 'respond', promptId: pr.id, choice: [...pr.options] }];
    // shortcut: cắt 50 tổ hợp, bot ở kế hoạch 5 cần duyệt đủ
    const sets = materialSets(pr);
    if (sets) return sets.slice(0, MAX_COMBOS).map(choice => ({ type: 'respond', promptId: pr.id, choice }));
    const opts = [...pr.options].sort((a, b) => a - b);
    const byName = distinctNames(pr), byLevel = sameLevel(pr);
    const byController = differentControllers(pr);
    const canAdd = byName || byLevel || byController ? (chosen: number[], uid: number) =>
      (!byName || chosen.every(u => currentName(s, u) !== currentName(s, uid)))
      && (!byLevel || shareLevel(s, [...chosen, uid]))
      && (!byController || chosen.every(other => s.cards[other].controller !== s.cards[uid].controller)) : undefined;
    const out: Action[] = [];
    for (let k = pr.min; k <= pr.max && out.length < MAX_COMBOS; k++)
      for (const choice of combos(opts, k, MAX_COMBOS - out.length, canAdd)) out.push({ type: 'respond', promptId: pr.id, choice });
    return out;
  }
  if (p !== s.turnPlayer || s.chain.length) return [];
  const out: Action[] = [...activations(s, p)];
  const pl = s.players[p];
  if (s.phase === 'main1' || s.phase === 'main2') {
    for (const card of Object.values(s.cards))
      if (canDefuse(s, p, card.uid)) out.push({ type: 'activate', uid: card.uid, effectIndex: DEFUSE_C4 });
    const field = monstersOf(s, p);
    const positionLocked = pl.manualPositionLockedTurn === s.turn || liveContinuous(s)
      .some(({ src, eff }) => eff.blockOpponentManualPosition && s.cards[src].controller !== p);
    for (const u of pl.hand) {
      const def = defOf(s, u);
      // Lá Pendulum: kích hoạt vào ô Pendulum trống (không úp vào ô Phép/Bẫy); vẫn Triệu hồi thường được như quái.
      if (def.pendulum && !activationKindBlocked(s, p, 'spell') && !nameActivationBlocked(s, p, u)) for (const index of PENDULUM_ZONES) if (pl.stz[index] === null) out.push({ type: 'placePendulum', uid: u, index });
      if (def.kind !== 'monster') {
        if ((s.cards[u].settingLockedUntil ?? -1) < s.turn && (def.subtype === 'field' || pl.stz.includes(null)))
          out.push({ type: 'setSpellTrap', uid: u });
        continue;
      }
      if (canHandSummon(s, p, u)) out.push({ type: 'activate', uid: u, effectIndex: HAND_SUMMON });
      if (def.monsterType === 'ritual') continue;
      const canNormal = canUseNormalSummon(s, p, u, false);
      const canSet = canUseNormalSummon(s, p, u, true);
      if (!canNormal && !canSet) continue;
      const n = tributeRequirement(s, u);
      const allowEmpty = def.normalSetWithoutTribute || ((def.noTributeWhen || def.normalSummonLpInsteadOfTribute
        || def.normalSummonCountersInsteadOfTribute)
        && validTributes(s, p, u, [], false));
      const min = allowEmpty ? 0 : n === 2 ? 1 : n;
      for (let size = min; size <= n; size++) for (const tributes of combos(field, size, Infinity)) {
        if (!openMmz(s, p, tributes).length) continue;
        if (canNormal && validTributes(s, p, u, tributes, false)) out.push({ type: 'normalSummon', uid: u, tributes });
        if (canSet && validTributes(s, p, u, tributes, true)) out.push({ type: 'set', uid: u, tributes });
      }
    }
    for (const o of synchroOptions(s, p)) out.push({ type: 'extraSummon', uid: o.monster, method: 'synchro' });
    for (const o of xyzOptions(s, p)) out.push({ type: 'extraSummon', uid: o.monster, method: o.method });
    for (const o of linkOptions(s, p)) out.push({ type: 'extraSummon', uid: o.monster, method: 'link' });
    for (const o of contactFusionOptions(s, p)) out.push({ type: 'extraSummon', uid: o.monster, method: 'contactFusion' });
    if (pendulumRange(s, p) && pl.pendulumSummonsThisTurn < pendulumSummonsAllowed(s, p) && pendulumCandidates(s, p, []).length)
      out.push({ type: 'pendulumSummon' });
    for (const u of field) {
      const c = s.cards[u];
      if (canGeminiSummon(s, p, u)) out.push({ type: 'normalSummon', uid: u, tributes: [] });
      if (c.positionChangedTurn === s.turn || positionLocked) continue;
      if (!c.faceUp) {
        if (c.setTurn !== null && c.setTurn < s.turn && !hasStatic(s, u, 'cannotChangePosition')) out.push({ type: 'flipSummon', uid: u });
      }
      else if (c.summonedTurn !== s.turn && c.attacksThisTurn === 0 && defOf(s, u).monsterType !== 'link'
        && !hasStatic(s, u, 'cannotChangePosition')) out.push({ type: 'changePosition', uid: u });
    }
  }
  if (s.phase === 'battle' && s.turn !== 1 && mayDeclareAttack(s, p)
    && (s.battleStep === 'start' || s.battleStep === 'battle') && !s.attack) {
    for (const u of monstersOf(s, p)) {
      for (const target of legalAttackChoices(s, p, u)) out.push({ type: 'attack', attacker: u, target });
    }
  }
  const battleStep = s.phase === 'battle' && (s.battleStep === 'start' || s.battleStep === 'battle');
  const mustAttack = (battleStep || (s.phase === 'main1' && s.turn > 1 && pl.skipBattleTurn !== s.turn && !pl.skippedBattleTurns?.includes(s.turn)))
    && mayDeclareAttack(s, p) && monstersOf(s, p).some(uid => s.cards[uid].mustAttackTurn === s.turn
      && !s.cards[uid].attacksThisTurn && legalAttackChoices(s, p, uid).length > 0);
  if (!battleStep || !mustAttack) out.push({ type: 'nextPhase' });
  if (s.phase === 'main1' && s.turn > 1 && !mustAttack) out.push({ type: 'nextPhase', to: 'end' });
  return out;
}

const sameSet = (a: number[], b: number[]) => a.length === b.length && a.every(x => b.includes(x));

/** a có hợp lệ không. respond kiểm tra trực tiếp với prompt (legalActions chỉ liệt kê 50 tổ hợp, không liệt kê hoán vị). */
export function isLegal(s: GameState, p: PlayerId, a: Action): boolean {
  if (a.type === 'respond') {
    const pr = s.prompt;
    return !!pr && pr.kind !== 'priority' && pr.player === p && pr.id === a.promptId && a.choice.length >= pr.min
      && a.choice.length <= pr.max && new Set(a.choice).size === a.choice.length && a.choice.every(c => pr.options.includes(c))
      && countOptions(s, a.choice, distinctNames(pr)) === a.choice.length
      && (!sameLevel(pr) || shareLevel(s, a.choice))
      && (!differentControllers(pr) || new Set(a.choice.map(uid => s.cards[uid].controller)).size === a.choice.length)
      && (materialSets(pr)?.some(set => sameSet(set, a.choice)) ?? true);
  }
  return legalActions(s, p).some(b => b.type === a.type && Object.entries(a).every(([k, v]) => {
    const w = (b as Record<string, unknown>)[k];
    return Array.isArray(v) ? Array.isArray(w) && sameSet(v, w) : v === w;
  }));
}
