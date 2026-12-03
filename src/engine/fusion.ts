import type { ActionDef, MaterialSpec } from '../cards/schema';
import { hasStatic } from './continuous';
import type { EffectCtx } from './effects/actions';
import { defOf, matches } from './effects/filter';
import type { GameEvent, GameState, PlayerId, Prompt } from './types';
import { extraZones } from './link';
import { shuffle } from './rng';
import { summonWindow } from './summon';
import { freeSummonZones, moveCard, setPlayerLp, zoneCode } from './zones';

export type FusionSpec = NonNullable<ActionDef['fusion']>;

/** Tổ hợp k phần tử (giữ thứ tự mảng vào), dừng khi đủ `limit`. */
export function combos(xs: number[], k: number, limit: number, canAdd?: (chosen: number[], u: number) => boolean): number[][] {
  const out: number[][] = [];
  const go = (start: number, cur: number[]) => {
    if (out.length >= limit) return;
    if (cur.length === k) { out.push(cur); return; }
    for (let i = start; i < xs.length; i++)
      if (!canAdd || canAdd(cur, xs[i])) go(i + 1, [...cur, xs[i]]);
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
const fits = (s: GameState, p: PlayerId, u: number, m: MaterialSpec, contact: boolean): boolean =>
  m.id !== undefined ? defOf(s, u).id === m.id || (!contact && isSubstitute(s, u)) : matches(s, p, u, m.filter ?? {});

/** Gán được mỗi lá của set vào đúng một ô nguyên liệu không (thử lần lượt). */
function assignable(s: GameState, p: PlayerId, set: number[], slots: MaterialSpec[], contact: boolean): boolean {
  const used = new Set<number>();
  const go = (i: number): boolean => i === slots.length || set.some(u => {
    if (used.has(u) || !fits(s, p, u, slots[i], contact)) return false;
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
export function fusionOptions(s: GameState, p: PlayerId, spec: FusionSpec, procedure = false): { monster: number; materialSets: number[][] }[] {
  const free = freeSummonZones(s, p, true).length > 0;
  const contact = spec.contact === true;
  const owned = Object.values(s.cards).filter(c => c.controller === p && defOf(s, c.uid).kind === 'monster');
  return s.players[p].extra.flatMap(monster => {
    const def = defOf(s, monster);
    if (def.monsterType !== 'fusion' || !matches(s, p, monster, spec.filter ?? {})) return [];
    const recipe = contact ? def.contactFusion : undefined;
    if (contact && !recipe) return [];
    if (def.contactFusion?.only && !contact) return [];
    if (procedure && recipe?.oncePerTurn && s.players[p].usedOnce.includes(`contactFusion:${recipe.oncePerTurn}`)) return [];
    const zones = spec.materialZones ?? recipe?.materialZones ?? (contact ? ON_FIELD : ['hand', ...ON_FIELD]);
    const slots = (def.fusionMaterials ?? []).flatMap(m => Array<MaterialSpec>(m.count ?? 1).fill(m));
    if (!slots.length) return [];
    const pool = owned.filter(c => (zones.includes(c.zone) || (c.zone === 'emz' && zones.includes('mmz')))
      && (!contact || recipe?.destination === 'gy' || !c.token)
      && slots.some(m => fits(s, p, c.uid, m, contact))).map(c => c.uid);
    const materialSets = combos(pool, slots.length, Infinity).filter(set =>
      (!recipe?.distinctNames || new Set(set.map(u => defOf(s, u).id)).size === set.length)
      && (!spec.requiredMaterial || set.some(u => matches(s, p, u, spec.requiredMaterial!, monster)))
      && (contact || set.filter(u => isSubstitute(s, u)).length <= 1) && assignable(s, p, set, slots, contact)
      && (free || extraZones(s, p, { gone: set, arrowsOnly: false }).length > 0));
    return materialSets.length ? [{ monster, materialSets }] : [];
  });
}

function useMaterials(s: GameState, monster: number, materials: number[], contact: boolean): GameEvent[] {
  const destination = contact ? defOf(s, monster).contactFusion?.destination ?? 'deck' : 'gy';
  const owners = new Set<PlayerId>();
  const events: GameEvent[] = [];
  for (const u of materials) {
    const { owner, controller } = s.cards[u];
    events.push(...moveCard(s, u, destination).map(e => e.type === 'sentToGrave' ? { ...e, reason: 'material' as const } : e));
    if (destination === 'deck' && s.cards[u]?.zone === 'deck') owners.add(owner);
    events.push({ type: 'usedAsMaterial', player: controller, card: u, materialFor: 'fusion', host: monster });
    if (contact) events.push({ type: 'usedAsContactMaterial', player: controller, card: u, host: monster });
  }
  for (const owner of owners) [s.players[owner].deck, s.rng] = shuffle(s.players[owner].deck, s.rng);
  return events;
}

function fusionEvents(p: PlayerId, m: number, contact: boolean): GameEvent[] {
  const event = { player: p, card: m, from: 'extra' as const };
  const events: GameEvent[] = [{ ...event, type: 'summoned' }, { ...event, type: 'specialSummoned' }, { ...event, type: 'fusionSummoned' }];
  if (contact) events.push({ ...event, type: 'contactFusionSummoned' });
  return events;
}

export function contactFusionOptions(s: GameState, p: PlayerId) {
  if (!s.players[p].extra.some(u => defOf(s, u).contactFusion)) return [];
  return fusionOptions(s, p, { contact: true }, true);
}

export function startContactFusion(s: GameState, player: PlayerId, uid: number): GameEvent[] {
  s.pendingExtra = { uid, player, method: 'contactFusion' };
  return contactFusionStep(s);
}

export function contactFusionStep(s: GameState): GameEvent[] {
  const x = s.pendingExtra!;
  const { player: p, uid: m } = x;
  if (!x.materials) {
    const { materialSets: sets } = contactFusionOptions(s, p).find(o => o.monster === m)!;
    s.prompt = { id: s.nextUid++, player: p, kind: 'materials', options: [...new Set(sets.flat())],
      min: sets[0].length, max: sets[0].length, context: { sets } };
    return [];
  }
  if (!x.events) {
    const group = defOf(s, m).contactFusion?.oncePerTurn;
    if (group) s.players[p].usedOnce.push(`contactFusion:${group}`);
    x.events = useMaterials(s, m, x.materials, true);
    const options = freeSummonZones(s, p, true).map(zoneCode);
    if (options.length > 1) {
      s.prompt = { id: s.nextUid++, player: p, kind: 'zone', options, min: 1, max: 1 };
      return [];
    }
    x.zone = options[0];
  }
  const z = x.zone!;
  delete s.pendingExtra;
  moveCard(s, m, z < 5 ? 'mmz' : 'emz', { index: z < 5 ? z : z - 5, faceUp: true, controller: p, position: 'atk' });
  Object.assign(s.cards[m], { summonedTurn: s.turn, summonMaterials: x.materials });
  s.log.push(`Người chơi ${p + 1} Triệu hồi Dung hợp tiếp xúc ${defOf(s, m).name}.`);
  const events = summonWindow(s, p, m, fusionEvents(p, m, true), { before: x.events, special: true });
  if (!s.pendingSummon) s.eventsThisStep = events;
  return events;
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
    events.push(...useMaterials(s, m, pick.materials, spec.contact === true));
    const zones = freeSummonZones(s, p, true);
    if (zones.length > 1) return [...events, ...ask('zone', zones.map(zoneCode))];
    pick.zone = zoneCode(zones[0]);
  }
  const z = pick.zone!;
  events.push(...moveCard(s, m, z < 5 ? 'mmz' : 'emz', { index: z < 5 ? z : z - 5, faceUp: true, position: 'atk', controller: p }));
  Object.assign(s.cards[m], { properlySummoned: true, summonedTurn: s.turn, summonMaterials: pick.materials });
  s.players[p].specialSummonsThisTurn++;
  s.log.push(`Người chơi ${p + 1} Triệu hồi Dung hợp ${defOf(s, m).name}.`);
  events.push(...fusionEvents(p, m, spec.contact === true));
  const dmg = (spec.afterDamagePerMaterial ?? 0) * pick.materials.length;
  if (dmg > 0) {
    const opp = (1 - p) as PlayerId;
    setPlayerLp(s, opp, Math.max(0, s.players[opp].lp - dmg));
    events.push({ type: 'effectDamage', player: opp, amount: dmg });
    s.log.push(`Người chơi ${opp + 1} nhận ${dmg} sát thương.`);
  }
  return events;
}
