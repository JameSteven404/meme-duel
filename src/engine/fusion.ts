import type { ActionDef, MaterialSpec } from '../cards/schema';
import { hasStatic } from './continuous';
import type { EffectCtx } from './effects/actions';
import { defOf, matches } from './effects/filter';
import type { GameEvent, GameState, PlayerId, Prompt } from './types';
import { extraZones } from './link';
import { freeSummonZones, moveCard, zoneCode } from './zones';

export type FusionSpec = NonNullable<ActionDef['fusion']>;

/** Tổ hợp k phần tử (giữ thứ tự mảng vào), dừng khi đủ `limit`. */
export function combos(xs: number[], k: number, limit: number): number[][] {
  const out: number[][] = [];
  const go = (start: number, cur: number[]) => {
    if (out.length >= limit) return;
    if (cur.length === k) { out.push(cur); return; }
    for (let i = start; i < xs.length; i++) go(i + 1, [...cur, xs[i]]);
  };
  go(0, []);
  return out;
}

const ON_FIELD = ['mmz', 'emz'];

/** Nguyên liệu thay thế: trên sân xét như static thường (bị vô hiệu thì mất); ngoài sân (tay) đọc thẳng từ lá. */
const isSubstitute = (s: GameState, u: number): boolean => ON_FIELD.includes(s.cards[u].zone)
  ? hasStatic(s, u, 'fusionSubstitute')
  : defOf(s, u).effects.some(e => e.type === 'continuous' && !!e.static?.includes('fusionSubstitute'));

/** Lá u điền được ô nguyên liệu m: `id` khớp tên (hoặc lá thay thế), `filter` khớp filter (lá thay thế không thay được dạng này). */
const fits = (s: GameState, p: PlayerId, u: number, m: MaterialSpec): boolean =>
  m.id !== undefined ? defOf(s, u).id === m.id || isSubstitute(s, u) : matches(s, p, u, m.filter ?? {});

/** Gán được mỗi lá của set vào đúng một ô nguyên liệu không (thử lần lượt). */
function assignable(s: GameState, p: PlayerId, set: number[], slots: MaterialSpec[]): boolean {
  const used = new Set<number>();
  const go = (i: number): boolean => i === slots.length || set.some(u => {
    if (used.has(u) || !fits(s, p, u, slots[i])) return false;
    used.add(u);
    if (go(i + 1)) return true;
    used.delete(u);
    return false;
  });
  return go(0);
}

/**
 * Mỗi quái Fusion trong Extra Deck của p khớp spec.filter cùng các tổ hợp nguyên liệu hợp lệ từ spec.materialZones.
 * Mỗi lần Dung hợp dùng tối đa 1 lá thay thế. Không còn ô triệu hồi thì tổ hợp phải có lá trên sân (rời đi làm trống ô).
 */
export function fusionOptions(s: GameState, p: PlayerId, spec: FusionSpec): { monster: number; materialSets: number[][] }[] {
  const zones = spec.materialZones ?? ['hand', 'mmz', 'emz'];
  const pool = Object.values(s.cards)
    .filter(c => c.controller === p && zones.includes(c.zone) && defOf(s, c.uid).kind === 'monster').map(c => c.uid);
  const free = freeSummonZones(s, p, true).length > 0;
  return s.players[p].extra.flatMap(monster => {
    const def = defOf(s, monster);
    if (def.monsterType !== 'fusion' || !matches(s, p, monster, spec.filter ?? {})) return [];
    const slots = (def.fusionMaterials ?? []).flatMap(m => Array<MaterialSpec>(m.count ?? 1).fill(m));
    const materialSets = combos(pool, slots.length, Infinity).filter(set =>
      set.filter(u => isSubstitute(s, u)).length <= 1 && assignable(s, p, set, slots)
      && (free || extraZones(s, p, { gone: set, arrowsOnly: false }).length > 0));
    return materialSets.length ? [{ monster, materialSets }] : [];
  });
}

/**
 * Action fusionSummon, chạy lại mỗi lần resolveChain tiếp tục sau một prompt (s.resolving.pick giữ các lựa chọn):
 * chọn quái → chọn tổ hợp → nguyên liệu vào mộ → chọn ô (nếu > 1) → quái lên sân ngửa thế công, properlySummoned.
 */
export function runFusion(s: GameState, ctx: EffectCtx, spec: FusionSpec): GameEvent[] {
  const p = ctx.controller;
  const pick = ((s.resolving ??= { action: 0, events: [], cleanup: [] }).pick ??= {});
  const ask = (kind: Prompt['kind'], options: number[], n = 1, context?: unknown): GameEvent[] => {
    s.prompt = { id: s.nextUid++, player: p, kind, options, min: n, max: n, context };
    return [];
  };
  if (pick.monster === undefined) {
    const opts = fusionOptions(s, p, spec);
    if (!opts.length) { s.log.push('Không còn nguyên liệu để Dung hợp.'); return []; }
    return ask('fusionMonster', opts.map(o => o.monster));
  }
  const m = pick.monster;
  if (!pick.materials) {
    // Giữa hai prompt không có gì xảy ra, nên quái vừa chọn vẫn còn tổ hợp.
    const sets = fusionOptions(s, p, spec).find(o => o.monster === m)!.materialSets;
    return ask('materials', [...new Set(sets.flat())].sort((a, b) => a - b), sets[0].length, { sets });
  }
  const events: GameEvent[] = [];
  if (!pick.sent) {
    pick.sent = true;
    for (const u of pick.materials)
      events.push(...moveCard(s, u, 'gy').map(e => (e.type === 'sentToGrave' ? { ...e, reason: 'material' as const } : e)));
    s.log.push(`Người chơi ${p + 1} gửi ${pick.materials.length} nguyên liệu vào mộ.`);
    const zones = freeSummonZones(s, p, true);
    if (zones.length > 1) return [...events, ...ask('zone', zones.map(zoneCode))];
    pick.zone = zoneCode(zones[0]);
  }
  const z = pick.zone!;
  events.push(...moveCard(s, m, z < 5 ? 'mmz' : 'emz', { index: z < 5 ? z : z - 5, faceUp: true, position: 'atk', controller: p }));
  Object.assign(s.cards[m], { properlySummoned: true, summonedTurn: s.turn });
  s.players[p].specialSummonsThisTurn++;
  s.log.push(`Người chơi ${p + 1} Triệu hồi Dung hợp ${defOf(s, m).name}.`);
  events.push({ type: 'summoned', player: p, card: m, from: 'extra' }, { type: 'specialSummoned', player: p, card: m, from: 'extra' },
    { type: 'fusionSummoned', player: p, card: m, from: 'extra' });
  const dmg = (spec.afterDamagePerMaterial ?? 0) * pick.materials.length;
  if (dmg > 0) {
    const opp = (1 - p) as PlayerId;
    s.players[opp].lp = Math.max(0, s.players[opp].lp - dmg);
    events.push({ type: 'effectDamage', player: opp, amount: dmg });
    s.log.push(`Người chơi ${opp + 1} nhận ${dmg} sát thương.`);
  }
  return events;
}
