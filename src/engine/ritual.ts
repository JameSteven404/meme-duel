import type { ActionDef } from '../cards/schema';
import { currentLevel } from './continuous';
import { canUseMaterial } from './materials';
import type { EffectCtx } from './effects/actions';
import { counterHolders, counterTotal, removeCounters } from './effects/counters';
import { defOf, matches } from './effects/filter';
import { canSpecialSummon, registerSpecialSummon } from './summonLimits';
import type { GameEvent, GameState, PlayerId, Prompt } from './types';
import { freeSummonZones, moveCard, openMmz, zoneCode } from './zones';

export type RitualSpec = NonNullable<ActionDef['ritual']>;

// shortcut: cắt số tổ hợp vật tế (mộ đầy quái 1 sao làm số tổ hợp bùng nổ); tổ hợp quá mốc không chọn được, nâng khi có lá cần.
const MAX_SETS = 1000;

const lv = (s: GameState, u: number) => currentLevel(s, u) ?? 0;
const creditSelection = (spec: RitualSpec) => ({ select: 'all' as const, filter: spec.credits?.filter });
const creditController = (p: PlayerId, spec: RitualSpec) => (spec.credits?.side === 'opponent' ? 1 - p : p) as PlayerId;

function tributeLevel(s: GameState, p: PlayerId, u: number, ritual: number): number {
  if (defOf(s, ritual).ritualMaterial) return lv(s, ritual);
  const override = defOf(s, u).ritualTributeValue;
  return override && matches(s, p, ritual, override.filter ?? {}, u) ? override.level : lv(s, u);
}

/**
 * Quái Ritual trên tay p có ritualSpell === spellId, khớp spec.filter, cùng các tổ hợp vật tế hợp lệ.
 * Vật tế: quái trong tributeZones (cộng quái trong mộ khớp spec.filter nếu banishFromGy), trừ chính quái Ritual đó.
 * atLeast: tổng sao ≥ sao quái và không tế thừa (bỏ bất kỳ vật tế nào thì thiếu sao); exact: tổng sao = sao quái.
 * Ritual chỉ vào MMZ (freeSummonZones(..., false)): hết ô trống thì tổ hợp phải có vật tế đang ở MMZ.
 */
export function ritualOptions(s: GameState, p: PlayerId, spec: RitualSpec, spellId: string): { monster: number; tributeSets: number[][] }[] {
  const zones = [...(spec.tributeZones ?? ['hand', 'mmz', 'emz']), ...(spec.banishFromGy ? ['gy'] : [])];
  const pool = Object.values(s.cards)
    .filter(c => c.controller === p && zones.includes(c.zone) && defOf(s, c.uid).kind === 'monster' && lv(s, c.uid) > 0
      && canUseMaterial(s, c.uid, 'tribute')
      && !defOf(s, c.uid).tributeSummonFor && !defOf(s, c.uid).xyzMaterialOnlyFor
      // "Lễ cúng deadline": chỉ loại bỏ quái Toang trong mộ, nên quái trong mộ cũng phải khớp spec.filter.
      && (c.zone !== 'gy' || matches(s, p, c.uid, spec.filter ?? {}))).map(c => c.uid);
  const free = freeSummonZones(s, p, false).length > 0;
  const credits = spec.credits ? Math.floor(counterTotal(
    counterHolders(s, p, 0, creditSelection(spec), creditController(p, spec)), spec.credits.name) / (spec.credits.perLevel ?? 1)) : 0;
  const monsters = spec.fromGrave ? [...s.players[p].hand, ...s.players[p].gy] : s.players[p].hand;
  return monsters.flatMap(monster => {
    const def = defOf(s, monster), from = s.cards[monster].zone;
    if (def.monsterType !== 'ritual' || (def.ritualSpell !== spellId && !def.ritualAlternativeSpells?.includes(spellId))
      || !canSpecialSummon(s, p, def, 'ritual', from) || !matches(s, p, monster, spec.filter ?? {})) return [];
    const need = def.level ?? 0;
    const creditLevels = Math.min(credits, spec.credits?.maxHalf ? Math.floor(need / 2) : Infinity);
    const hasZone = (materials: number[]) => free || openMmz(s, p, materials).length > 0;
    const eligible = pool.filter(uid => uid !== monster && canUseMaterial(s, uid, 'ritual', monster));
    const required = def.ritualMaterial;
    if (required) {
      const tributeSets = eligible.filter(u => matches(s, p, u, required, monster) && hasZone([u])).map(u => [u]);
      return tributeSets.length ? [{ monster, tributeSets }] : [];
    }
    const xs = def.ritualCreditsOnly || spec.creditOnly ? [] : eligible;
    const tributeSets: number[][] = [];
    // Dừng mở rộng khi đã đủ sao: thêm nữa thì là tế thừa (atLeast) hoặc vượt (exact).
    const go = (start: number, cur: number[], sum: number) => {
      if (tributeSets.length >= MAX_SETS) return;
      if (sum < need && need - sum <= creditLevels && hasZone(cur)) tributeSets.push(cur);
      if (sum >= need) {
        const ok = spec.levelMode === 'exact' ? sum === need : cur.every(u => sum - tributeLevel(s, p, u, monster) < need);
        if (ok && hasZone(cur)) tributeSets.push(cur);
        return;
      }
      for (let i = start; i < xs.length; i++) go(i + 1, [...cur, xs[i]], sum + tributeLevel(s, p, xs[i], monster));
    };
    go(0, [], 0);
    return tributeSets.length ? [{ monster, tributeSets }] : [];
  });
}

/**
 * Action ritualSummon, chạy lại mỗi lần resolveChain tiếp tục sau một prompt (s.resolving.pick giữ các lựa chọn):
 * chọn quái → chọn tổ hợp vật tế → vật tế trên tay/sân vào mộ, trong mộ bị loại bỏ → chọn ô (nếu > 1) → quái lên sân ngửa thế công.
 */
export function runRitual(s: GameState, ctx: EffectCtx, spec: RitualSpec): GameEvent[] {
  const p = ctx.controller;
  const spellId = defOf(s, ctx.source).id;
  const pick = ((s.resolving ??= { action: 0, events: [], cleanup: [] }).pick ??= {});
  const ask = (kind: Prompt['kind'], options: number[], n = 1, context?: unknown): GameEvent[] => {
    s.prompt = { id: s.nextUid++, player: p, kind, options, min: n, max: n, context };
    return [];
  };
  if (pick.monster === undefined) {
    const opts = ritualOptions(s, p, spec, spellId);
    if (!opts.length) { s.log.push('Không đủ vật tế để Nghi lễ.'); return []; }
    return ask('ritualMonster', opts.map(o => o.monster));
  }
  const m = pick.monster, origin = s.cards[m].zone;
  if (!pick.materials) {
    const sets = ritualOptions(s, p, spec, spellId).find(o => o.monster === m)!.tributeSets;
    // Tổ hợp dài ngắn khác nhau: min/max theo độ dài, isLegal vẫn chỉ nhận đúng một tổ hợp trong sets.
    const lens = sets.map(x => x.length);
    s.prompt = { id: s.nextUid++, player: p, kind: 'materials', options: [...new Set(sets.flat())].sort((a, b) => a - b),
      min: Math.min(...lens), max: Math.max(...lens), context: { sets } };
    return [];
  }
  const events: GameEvent[] = [];
  if (!pick.sent) {
    pick.sent = true;
    const paidLevels = pick.materials.reduce((sum, u) => sum + tributeLevel(s, p, u, m), 0);
    const missingLevels = lv(s, m) - paidLevels;
    if (spec.credits && missingLevels > 0) {
      const { name, perLevel = 1 } = spec.credits;
      const count = missingLevels * perLevel;
      removeCounters(s, p, ctx.source, { type: 'removeCounter', counter: name, count, target: creditSelection(spec) }, creditController(p, spec));
      events.push({ type: 'counterSpent', player: p, card: ctx.source, counter: name, amount: count, reason: 'effect' });
      s.log.push(`Người chơi ${p + 1} bỏ ${count} counter ${name} thay ${missingLevels} sao vật tế.`);
    }
    for (const u of pick.materials) {
      const from = s.cards[u].zone;
      if (from === 'gy') {
        const owner = s.cards[u].owner;
        moveCard(s, u, 'banished', { faceUp: true });
        events.push({ type: 'banished', player: owner, card: u, from: 'gy', reason: 'material' });
      } else events.push(...moveCard(s, u, 'gy').map(e => (e.type === 'sentToGrave' ? { ...e, reason: 'material' as const } : e)));
      events.push({ type: 'usedAsMaterial', player: p, card: u, from, materialFor: 'ritual', host: m });
    }
    s.log.push(`Người chơi ${p + 1} tế ${pick.materials.length} vật tế.`);
    const zones = freeSummonZones(s, p, false);
    if (zones.length > 1) return [...events, ...ask('zone', zones.map(zoneCode))];
    pick.zone = zoneCode(zones[0]);
  }
  events.push(...moveCard(s, m, 'mmz', { index: pick.zone!, faceUp: true, position: 'atk', controller: p }));
  Object.assign(s.cards[m], { properlySummoned: true, summonedTurn: s.turn, summonMaterials: pick.materials, ritualSummonedTurn: s.turn });
  registerSpecialSummon(s, p, [{ uid: m, method: 'ritual', from: origin }]);
  s.log.push(`Người chơi ${p + 1} Triệu hồi Nghi lễ ${defOf(s, m).name}.`);
  events.push({ type: 'summoned', player: p, card: m, from: origin }, { type: 'specialSummoned', player: p, card: m, from: origin },
    { type: 'ritualSummoned', player: p, card: m, from: origin });
  return events;
}
