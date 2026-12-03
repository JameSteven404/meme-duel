import type { ActionDef, CardDef, Filter, SpecialSummonMethod } from '../cards/schema';
import { combos } from './fusion';
import { canUseMaterial } from './materials';
import { IllegalActionError } from './apply';
import { givePriority, hasResponse } from './chain';
import { canPayLp, hasStatic, liveContinuous } from './continuous';
import { canSpecialSummon, registerSpecialSummon } from './summonLimits';
import { evalCondition } from './effects/condition';
import { canPayCounters, removeCounters } from './effects/counters';
import { defOf, isLive, isNegated, matches } from './effects/filter';
import type { EffectCtx } from './effects/actions';
import type { CardInst, GameEvent, GameState, PlayerId } from './types';
import { payEffectLp } from './damage';
import { eventOrigin, monstersOf, moveCard, openMmz } from './zones';

export function tributesNeeded(level: number): 0 | 1 | 2 {
  return level >= 7 ? 2 : level >= 5 ? 1 : 0;
}

export function tributeRequirement(s: GameState, uid: number): 0 | 1 | 2 {
  const def = defOf(s, uid);
  if (def.oneTributeWhen && evalCondition(s, s.cards[uid].controller, def.oneTributeWhen, uid)) return 1;
  return def.tributeRequirement ?? tributesNeeded(def.level ?? 0);
}

function counterTributeCost(def: CardDef): ActionDef | undefined {
  const rule = def.normalSummonCountersInsteadOfTribute;
  return rule && { type: 'removeCounter', counter: rule.name, count: rule.count, target: { select: 'all', filter: rule.filter } };
}

/** Có thể chọn ít lá hơn số vật tế cần nếu một quái ngửa trên sân thay được hai. */
export function validTributes(s: GameState, p: PlayerId, uid: number, tributes: number[], set: boolean): boolean {
  if (!set && !tributes.length && s.players[p].normalSummonUsed && extraTribute(s, p, uid) && !ordinaryExtra(s, p, uid)) return false;
  if (tributes.some(u => {
    const material = defOf(s, u);
    return !canUseMaterial(s, u, 'tribute') || material.xyzMaterialOnlyFor || (material.tributeSummonFor && !matches(s, p, uid, material.tributeSummonFor, u));
  })) return false;
  if (set && !tributes.length && defOf(s, uid).normalSetWithoutTribute) return true;
  const alternative = defOf(s, uid).noTributeWhen;
  if (!set && !tributes.length && alternative && evalCondition(s, p, alternative, uid)) return true;
  const paidSummon = defOf(s, uid).normalSummonLpInsteadOfTribute;
  if (!set && !tributes.length && paidSummon !== undefined && canPayLp(s, p, paidSummon)) return true;
  const payment = counterTributeCost(defOf(s, uid));
  if (!set && !tributes.length && payment && canPayCounters(s, p, uid, payment)) return true;
  const required = tributeRequirement(s, uid);
  if (tributes.length === required) return true;
  if (required !== 2 || tributes.length !== 1) return false;
  if (!set && s.cards[uid].singleTributeTurn === s.turn) return true;
  const [material] = tributes;
  const rule = defOf(s, material).doubleTributeFor;
  return !!rule && s.cards[material].faceUp && !isNegated(s, material) && matches(s, p, uid, rule, material);
}

const fail = (msg: string): never => { throw new IllegalActionError(msg); };
const name = (s: GameState, uid: number) => defOf(s, uid).name; // token không có trong db

function ownFieldMonster(s: GameState, p: PlayerId, uid: number): CardInst {
  const c = s.cards[uid];
  if (!c || (c.zone !== 'mmz' && c.zone !== 'emz') || c.controller !== p) fail('Phải chọn quái trên sân của bạn.');
  return c;
}

function mainPhaseOpen(s: GameState, p: PlayerId): void {
  if (p !== s.turnPlayer) fail('Chỉ người chơi lượt này mới được làm việc này.');
  if (s.phase !== 'main1' && s.phase !== 'main2') fail('Chỉ làm được trong Pha Chính.');
  if (s.chain.length) fail('Không làm được khi đang có chuỗi.');
}

/** Thủ tục trên tay dùng menu sẵn có, không đặt mắt xích kích hoạt. */
export const HAND_SUMMON = -3;

function handSummonCost(def: CardDef): ActionDef | undefined {
  const cost = def.handSummon?.counterCost;
  return cost && { type: 'removeCounter', counter: cost.name, count: cost.count, target: { select: 'all', filter: cost.filter } };
}

export function canHandSummon(s: GameState, p: PlayerId, uid: number): boolean {
  const c = s.cards[uid];
  if (!c || c.zone !== 'hand' || c.controller !== p || s.turnPlayer !== p || s.prompt || s.priority !== null || s.chain.length
    || (s.phase !== 'main1' && s.phase !== 'main2')) return false;
  const def = defOf(s, uid);
  if (!def.handSummon || !openMmz(s, p).length || !canSpecialSummon(s, p, def, 'procedure', 'hand')
    || !evalCondition(s, p, def.handSummon.condition, uid)) return false;
  const cost = handSummonCost(def);
  return !cost || canPayCounters(s, p, uid, cost);
}

export function handSummon(s: GameState, p: PlayerId, uid: number): GameEvent[] {
  if (!canHandSummon(s, p, uid)) fail('Không đủ điều kiện Triệu hồi đặc biệt từ tay.');
  const before: GameEvent[] = [];
  const cost = handSummonCost(defOf(s, uid));
  if (cost) {
    const amount = removeCounters(s, p, uid, cost);
    if (amount) before.push({ type: 'counterSpent', player: p, card: uid, source: uid, counter: cost.counter, amount, reason: 'cost' });
  }
  before.push(...moveCard(s, uid, 'mmz', { faceUp: true, position: 'atk' }));
  s.cards[uid].summonedTurn = s.turn;
  s.log.push('Người chơi ' + (p + 1) + ' Triệu hồi đặc biệt ' + name(s, uid) + ' từ tay.');
  return summonWindow(s, p, uid, [
    { type: 'summoned', player: p, card: uid, from: 'hand' },
    { type: 'specialSummoned', player: p, card: uid, from: 'hand' },
  ], { special: true, specialMethod: 'procedure', before });
}

export function canUseNormalSummon(s: GameState, p: PlayerId, uid: number, set: boolean): boolean {
  const pl = s.players[p];
  if (defOf(s, uid).cannotNormalSummon) return false;
  return !pl.normalSummonUsed || !set && (ordinaryExtra(s, p, uid) || extraTribute(s, p, uid));
}
function ordinaryExtra(s: GameState, p: PlayerId, uid: number): boolean {
  return !s.players[p].extraNormalSummonUsed && liveContinuous(s).some(({src, eff}) =>
    eff.extraNormalSummon && matches(s, p, uid, eff.extraNormalSummon, src));
}

function extraTribute(s: GameState, p: PlayerId, uid: number): boolean {
  const rule = s.players[p].extraTributeSummon;
  return !!rule && rule.turn === s.turn && !rule.used && s.cards[uid].zone === 'hand'
    && tributeRequirement(s, uid) > 0 && matches(s, p, uid, rule.filter);
}

function useNormalSummon(s: GameState, p: PlayerId): void {
  if (s.players[p].normalSummonUsed) s.players[p].extraNormalSummonUsed = true;
  else s.players[p].normalSummonUsed = true;
}

/** Normal Summon (ngửa, thế công) hoặc Set (úp, thế thủ). Dùng chung lượt Normal Summon. */
export function canGeminiSummon(s: GameState, p: PlayerId, uid: number): boolean {
  const c = s.cards[uid];
  return s.players[p].geminiLockedTurn !== s.turn && c?.controller === p && canUseNormalSummon(s, p, uid, false)
    && c.faceUp && (c.zone === 'mmz' || c.zone === 'emz') && !!defOf(s, uid).gemini && !isLive(s, uid)
    && (c.normalUntilTurn ?? -1) < s.turn;
}

export function normalSummon(s: GameState, p: PlayerId, uid: number, tributes: number[], set: boolean, fromEffect = false): GameEvent[] {
  if (!fromEffect) mainPhaseOpen(s, p);
  const pl = s.players[p];
  const c = s.cards[uid];
  if (!c || (fromEffect ? defOf(s, uid).cannotNormalSummon : !canUseNormalSummon(s, p, uid, set)))
    fail('Không thể Triệu hồi thường hoặc úp quái này lúc này.');
  const granted = !fromEffect && !set && pl.normalSummonUsed && !ordinaryExtra(s, p, uid) && extraTribute(s, p, uid);
  if (granted && !tributes.length) fail('Lượt triệu hồi thêm này cần có vật tế.');
  if (!set && tributes.length === 0 && canGeminiSummon(s, p, uid)) {
    useNormalSummon(s, p);
    return summonWindow(s, p, uid, [
      { type: 'summoned', player: p, card: uid, from: c.zone },
      { type: 'normalSummoned', player: p, card: uid, from: c.zone },
    ], { gemini: true });
  }
  if (!c || c.zone !== 'hand' || c.controller !== p) fail('Lá này không nằm trên tay bạn.');
  const def = s.db[c.defId];
  if (def.kind !== 'monster' || def.monsterType === 'ritual') fail(`${def.name} không thể Triệu hồi thường.`);
  if (new Set(tributes).size !== tributes.length) fail('Lá tế bị trùng.');
  tributes.forEach(t => ownFieldMonster(s, p, t));
  if (!validTributes(s, p, uid, tributes, set)) fail(`Vật tế của ${def.name} không hợp lệ.`);
  // Normal Summon chỉ vào MMZ không bị khoá: vật tế ở EMZ không làm trống ô MMZ nào.
  if (!openMmz(s, p, tributes).length) fail('Không còn ô quái trống.');

  const costEvents: GameEvent[] = [];
  if (!set && !tributes.length && tributeRequirement(s, uid)
    && !(def.noTributeWhen && evalCondition(s, p, def.noTributeWhen, uid))) {
    const lp = def.normalSummonLpInsteadOfTribute;
    if (lp !== undefined && canPayLp(s, p, lp)) {
      costEvents.push(...payEffectLp(s, p, lp));
      s.log.push(`Người chơi ${p + 1} trả ${lp} LP để triệu hồi thường.`);
    } else {
      const payment = counterTributeCost(def);
      if (payment) {
        const amount = removeCounters(s, p, uid, payment);
        if (amount) costEvents.push({ type: 'counterSpent', player: p, card: uid, source: uid,
          counter: payment.counter, amount, reason: 'cost' });
      }
    }
  }
  const events = tributes.flatMap(t => {
    const from = s.cards[t].zone;
    const moved = moveCard(s, t, 'gy');
    if (!set) moved.push({ type: 'usedAsTribute', player: p, card: t, host: uid, from });
    return moved;
  });
  events.push(...costEvents);
  if (tributes.length) s.log.push(`Người chơi ${p + 1} tế ${tributes.length} quái.`);
  if (granted) pl.extraTributeSummon!.used = true;
  else if (!fromEffect) useNormalSummon(s, p);
  events.push(...moveCard(s, uid, 'mmz', { faceUp: !set, position: set ? 'def' : 'atk' }));
  if (set) {
    s.log.push(`Người chơi ${p + 1} úp một quái.`);
    return events;
  }
  c.summonedTurn = s.turn;
  c.summonMaterials = [...tributes];
  s.log.push(`Người chơi ${p + 1} Triệu hồi thường ${def.name}.`);
  const done: GameEvent[] = [
    { type: 'summoned', player: p, card: uid, from: 'hand' },
    { type: 'normalSummoned', player: p, card: uid, from: 'hand' },
  ];
  if (tributes.length) done.push({ type: 'tributeSummoned', player: p, card: uid, from: 'hand', amount: tributes.length });
  return fromEffect ? [...events, ...done] : summonWindow(s, p, uid, done, { before: events });
}

export function effectTributeOptions(s: GameState, p: PlayerId, filter: Filter): { monster: number; materials: number[][] }[] {
  const monsters = monstersOf(s, p);
  return s.players[p].hand.flatMap(monster => {
    const required = tributeRequirement(s, monster);
    const def = defOf(s, monster);
    if (!required || def.kind !== 'monster' || def.monsterType === 'ritual' || def.cannotNormalSummon
      || !matches(s, p, monster, filter)) return [];
    const materials = [1, 2].filter(count => count <= required).flatMap(count => combos(monsters, count, Infinity))
      .filter(tributes => validTributes(s, p, monster, tributes, false) && openMmz(s, p, tributes).length);
    return materials.length ? [{ monster, materials }] : [];
  });
}

export function runEffectTribute(s: GameState, ctx: EffectCtx, filter: Filter): GameEvent[] {
  const resolve = s.resolving;
  if (!resolve) return [];
  const p = ctx.controller;
  const pick = (resolve.pick ??= {});
  const options = effectTributeOptions(s, p, filter);
  if (!options.length) return [];
  if (pick.monster === undefined) {
    s.prompt = { id: s.nextUid++, player: p, kind: 'ritualMonster', options: options.map(option => option.monster), min: 1, max: 1 };
    return [];
  }
  const list = options.find(option => option.monster === pick.monster);
  if (!list) return [];
  if (!pick.materials) {
    const lengths = list.materials.map(set => set.length);
    s.prompt = { id: s.nextUid++, player: p, kind: 'materials', options: [...new Set(list.materials.flat())],
      min: Math.min(...lengths), max: Math.max(...lengths), context: { sets: list.materials } };
    return [];
  }
  return normalSummon(s, p, pick.monster, pick.materials, false, true);
}

/**
 * Cửa sổ "đang triệu hồi" (Triệu hồi thường/lật, thủ tục gốc Synchro/Xyz; Triệu hồi đặc biệt bằng hiệu ứng thì không vô hiệu được nên không có).
 * Đối thủ có hiệu ứng Tốc độ 3 dùng được thì hỏi priority; triệu hồi thành công khi chain xong (finishSummon), không thì thành công ngay.
 */
export function summonWindow(s: GameState, p: PlayerId, uid: number, done: GameEvent[],
  extra: { before?: GameEvent[]; special?: true; countSpecial?: true; specialMethod?: SpecialSummonMethod; group?: { uid: number; seq: number }[]; gemini?: true } = {}): GameEvent[] {
  const opp = (1 - p) as PlayerId;
  // Nhóm (Pendulum) được triệu hồi cùng lúc: mỗi quái một event summoning, chung một bước.
  const summoning: GameEvent[] = [uid, ...(extra.group ?? []).map(m => m.uid)]
    .map((card, i) => ({ type: 'summoning' as const, player: p, card,
      from: done.find(e => e.type === 'summoned' && e.card === card)?.from,
      ...(i ? {} : { stepStart: true as const }) }));
  s.pendingSummon = { uid, seq: s.cards[uid].moveSeq, events: done, ...extra };
  s.eventsThisStep = summoning;
  s.priority = opp; // canActivate chỉ cho người giữ priority
  if (hasResponse(s, opp)) {
    givePriority(s, opp);
    return summoning;
  }
  s.priority = null;
  const ps = s.pendingSummon;
  s.pendingSummon = null;
  return oneStep([...(ps.before ?? []), ...succeed(s, ps)]);
}

/** Nguyên liệu vào mộ cùng lúc với việc triệu hồi: một bước, để trigger "when" tuỳ chọn của nguyên liệu không lỡ thời điểm. */
const oneStep = (ev: GameEvent[]): GameEvent[] => ev.map((e, i) => (i ? e : { ...e, stepStart: true as const }));

/** Triệu hồi thành công: thủ tục gốc từ Extra Deck thì đánh dấu luật Nomi và đếm Special Summon. */
function succeed(s: GameState, ps: NonNullable<GameState['pendingSummon']>): GameEvent[] {
  if (ps.gemini) {
    s.cards[ps.uid].geminiLive = true;
    s.cards[ps.uid].summonedTurn = s.turn;
    s.log.push(`${name(s, ps.uid)} được Triệu hồi thường thêm lần nữa và bật live.`);
  }
  if (ps.special) s.cards[ps.uid].properlySummoned = true;
  const normal = ps.events.find(e => e.type === 'normalSummoned');
  if (normal) s.players[normal.player].normalSummonedThisTurn = true;
  if (ps.special || ps.countSpecial) {
    const summoned = ps.events.filter(e => e.type === 'specialSummoned' && e.card !== undefined);
    if (summoned.length) registerSpecialSummon(s, summoned[0].player, summoned.map(e => {
      const def = defOf(s, e.card!);
      const method = ps.specialMethod ?? (ps.countSpecial ? 'pendulum' : def.monsterType as SpecialSummonMethod);
      return { uid: e.card!, method, from: e.from };
    }));
  }
  if (!ps.group) return ps.events;
  const cards = ps.events.flatMap(e => e.type === 'summoned' && e.card !== undefined ? [e.card] : []);
  return ps.events.map(e => ({ ...e, cards }));
}

/** Đóng cửa sổ "đang triệu hồi": bị vô hiệu hoặc quái đã rời chỗ thì không thành công, không phát event triệu hồi.
 *  Event trước cửa sổ (nguyên liệu) vẫn phát để trigger của chúng chạy. */
export function finishSummon(s: GameState): GameEvent[] {
  const ps = s.pendingSummon!;
  const before = ps.before ?? [];
  const here = [{ uid: ps.uid, seq: ps.seq }, ...(ps.group ?? [])].filter(m => s.cards[m.uid]?.moveSeq === m.seq).map(m => m.uid);
  if (ps.negated || !here.length) {
    s.log.push(`Việc triệu hồi ${name(s, ps.uid)} bị vô hiệu.`);
    // Phá lá vẫn thuộc lần triệu hồi đang chờ. Lá từ tay hoặc Extra chưa được tính là đã vào sân.
    if (ps.negated && (ps.group || ps.destroyedBy !== undefined)) for (const u of here) {
      const placed = ps.events.some(e => e.card === u && (e.from === 'hand' || e.from === 'extra'));
      before.push({ type: 'destroyed', player: s.cards[u].controller, card: u, from: placed ? undefined : eventOrigin(s, u),
        ...(ps.destroyedBy !== undefined && { source: ps.destroyedBy, reason: 'effect' as const }) });
      s.log.push(`${name(s, u)} bị phá huỷ.`);
      before.push(...moveCard(s, u, 'gy', placed ? { negatedPlacement: true } : {}));
    }
    s.pendingSummon = null;
    // Chỉ tới đây sau khi chain resolve: không mở bước mới, để hành động cuối của chain (phá quái) vẫn là bước cuối.
    return before;
  }
  // Quái trong nhóm đã rời chỗ thì không được triệu hồi; các quái còn lại vẫn thành công.
  s.pendingSummon = null;
  return oneStep([...before, ...succeed(s, { ...ps, events: ps.events.filter(e => e.card === undefined || here.includes(e.card)) })]);
}

export function flipSummon(s: GameState, p: PlayerId, uid: number): GameEvent[] {
  mainPhaseOpen(s, p);
  const c = ownFieldMonster(s, p, uid);
  if (c.faceUp) fail('Quái này đang ngửa.');
  if (c.setTurn === null || c.setTurn >= s.turn) fail('Quái úp trong lượt này chưa lật được.');
  if (c.positionChangedTurn === s.turn) fail('Quái này đã đổi thế trong lượt.');
  if (hasStatic(s, uid, 'cannotChangePosition')) fail('Quái này không thể đổi thế.');
  Object.assign(c, { faceUp: true, position: 'atk', positionChangedTurn: s.turn, summonedTurn: s.turn });
  s.log.push(`Người chơi ${p + 1} Triệu hồi lật ${name(s, uid)}.`);
  return summonWindow(s, p, uid, [{ type: 'flipped', player: p, card: uid, from: c.zone, flipMethod: 'summon' },
    { type: 'summoned', player: p, card: uid, from: c.zone }]);
}

export function changePosition(s: GameState, p: PlayerId, uid: number): GameEvent[] {
  mainPhaseOpen(s, p);
  const c = ownFieldMonster(s, p, uid);
  if (!c.faceUp) fail('Quái úp chỉ đổi thế bằng Triệu hồi lật.');
  if (c.summonedTurn === s.turn) fail('Quái vừa triệu hồi lượt này chưa đổi thế được.');
  if (c.positionChangedTurn === s.turn) fail('Quái này đã đổi thế trong lượt.');
  if (c.attacksThisTurn > 0) fail('Quái đã tấn công lượt này không đổi thế được.');
  if (defOf(s, uid).monsterType === 'link') fail('Quái Link luôn ở thế công.');
  if (hasStatic(s, uid, 'cannotChangePosition')) fail('Quái này không thể đổi thế.');
  c.position = c.position === 'atk' ? 'def' : 'atk';
  c.positionChangedTurn = s.turn;
  s.log.push(`Người chơi ${p + 1} đổi ${name(s, uid)} sang thế ${c.position === 'atk' ? 'công' : 'thủ'}.`);
  return [{ type: 'positionChanged', player: p, card: uid, from: c.zone }];
}

/** Úp Phép/Bẫy từ tay: Phép Sân vào Field Zone, còn lại vào ô Phép/Bẫy trống. Bẫy/Phép Nhanh úp lượt này chưa kích hoạt được (setTurn). */
export function setSpellTrap(s: GameState, p: PlayerId, uid: number): GameEvent[] {
  mainPhaseOpen(s, p);
  const c = s.cards[uid];
  if (!c || c.zone !== 'hand' || c.controller !== p) fail('Lá này không nằm trên tay bạn.');
  if ((c.settingLockedUntil ?? -1) >= s.turn) fail('Lá này không thể úp trong lượt hiện tại.');
  const def = s.db[c.defId];
  if (def.kind === 'monster') fail('Chỉ úp được lá Phép/Bẫy.');
  const field = def.subtype === 'field';
  if (!field && !s.players[p].stz.includes(null)) fail('Không còn ô Phép/Bẫy trống.');
  s.log.push(`Người chơi ${p + 1} úp một lá Phép/Bẫy.`);
  return moveCard(s, uid, field ? 'field' : 'stz', { faceUp: false });
}
