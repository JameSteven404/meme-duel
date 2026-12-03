import type { ActionDef } from '../cards/schema';
import type { EffectCtx } from './effects/actions';
import { evalCondition } from './effects/condition';
import { defOf, hasTag, matches } from './effects/filter';
import { lockedMmz } from './link';
import { attach, canUseXyzMaterial } from './overlay';
import { currentLevel } from './continuous';
import { combos } from './fusion';
import { summonWindow } from './summon';
import { canSpecialSummon, registerSpecialSummon } from './summonLimits';
import { zonesAfter } from './synchro';
import type { GameEvent, GameState, PlayerId } from './types';
import { monstersOf, moveCard, zoneCode } from './zones';

// shortcut: cắt 50 tổ hợp mỗi quái như synchroOptions; nâng khi bot (kế hoạch 5) cần duyệt đủ.
const MAX_SETS = 50;

/** Mã ô (zoneCode) quái uid đang đứng trên sân. */
function codeOf(s: GameState, uid: number): number {
  const c = s.cards[uid];
  return c.zone === 'emz' ? zoneCode({ zone: 'emz', index: s.emz.indexOf(uid) })
    : zoneCode({ zone: 'mmz', index: s.players[c.controller].mmz.indexOf(uid) });
}

function hasXyzLevel(s: GameState, p: PlayerId, uid: number, host: number): boolean {
  const card = defOf(s, uid);
  const rank = defOf(s, host).rank;
  const substitute = card.xyzLevel;
  if (!substitute || !matches(s, p, host, substitute.filter ?? {}, uid)) return currentLevel(s, uid) === rank;
  return substitute.value === rank || substitute.alternative === rank || (!substitute.replace && currentLevel(s, uid) === rank);
}

function includesRequired(s: GameState, p: PlayerId, host: number, set: number[]): boolean {
  const filters = defOf(s, host).xyzMaterials?.include;
  return !filters || filters.every(filter => set.some(u => matches(s, p, u, filter, host)));
}

/**
 * Mỗi quái Xyz trong Extra Deck của p cùng các tổ hợp nguyên liệu.
 * xyz: quái ngửa không phải token, có sao bằng rank, khớp filter; tổng giá trị nằm trong count..max, mặc định đúng count.
 * xyzAlt: mỗi quái Xyz ngửa của p khớp alt.onTopOf, khi alt.condition đúng, là một tổ hợp 1 lá (quái mới thay ô của nó).
 */
export function xyzOptions(s: GameState, p: PlayerId): { monster: number; method: 'xyz' | 'xyzAlt'; materialSets: number[][] }[] {
  const field = monstersOf(s, p).filter(u => s.cards[u].faceUp);
  return s.players[p].extra.flatMap(monster => {
    const def = defOf(s, monster);
    const xm = def.xyzMaterials;
    if (def.monsterType !== 'xyz' || !def.rank || !xm || !canSpecialSummon(s, p, def, 'xyz', 'extra')) return [];
    const out: { monster: number; method: 'xyz' | 'xyzAlt'; materialSets: number[][] }[] = [];
    if (!xm.onlyAlt && xm.count !== undefined) {
      const pool = field.filter(u => canUseXyzMaterial(s, monster, u) && hasXyzLevel(s, p, u, monster) && matches(s, p, u, xm.filter ?? {}));
      const value = (u: number) => {
        const d = defOf(s, u);
        if (d.materialCountForTag && !hasTag(s, monster, d.materialCountForTag)) return 1;
        return d.materialCountAs ?? 1;
      };
      const min = xm.count, max = xm.max ?? min;
      const sets: number[][] = [];
      const go = (start: number, cur: number[], sum: number) => {
        if (sets.length >= MAX_SETS) return;
        if (sum >= min && includesRequired(s, p, monster, cur) && zonesAfter(s, p, cur).length) sets.push(cur);
        for (let i = start; i < pool.length; i++) if (sum + value(pool[i]) <= max) go(i + 1, [...cur, pool[i]], sum + value(pool[i]));
      };
      go(0, [], 0);
      if (sets.length) out.push({ monster, method: 'xyz', materialSets: sets });
    }
    if (xm.alt && !xm.alt.spell && evalCondition(s, p, xm.alt.condition, monster)) {
      // Quái mới thay ô quái cũ, nên quái cũ ở MMZ bị khoá thì không chồng được (ô khoá cấm mọi cách đưa quái vào MMZ).
      const locked = lockedMmz(s, p);
      const alt = field.filter(u => defOf(s, u).monsterType === 'xyz' && canUseXyzMaterial(s, monster, u)
        && matches(s, p, u, xm.alt!.onTopOf, monster)
        && !(s.cards[u].zone === 'mmz' && locked.includes(s.players[p].mmz.indexOf(u)))).map(u => [u]);
      if (alt.length) out.push({ monster, method: 'xyzAlt', materialSets: alt.slice(0, MAX_SETS) });
    }
    return out;
  });
}

type XyzEffect = NonNullable<ActionDef['xyz']>;
interface XyzEffectOption { monster: number; materials: number[]; sets?: number[][] }

/** Các lựa chọn khi một Phép/hiệu ứng gọi Xyz bằng nguyên liệu trên tay hoặc chồng hạng. */
export function xyzEffectOptions(s: GameState, p: PlayerId, spec: XyzEffect, source: number, host?: number): XyzEffectOption[] {
  if (spec.mode === 'field') return xyzOptions(s, p).flatMap(o => {
    if (o.method !== 'xyz' || !matches(s, p, o.monster, spec.filter, source)) return [];
    const sets = o.materialSets.filter(set => set.every(u => matches(s, p, u, spec.materialFilter ?? {}, o.monster)));
    return sets.length ? [{ monster: o.monster, materials: [...new Set(sets.flat())], sets }] : [];
  });
  const onTop = host === undefined ? undefined : s.cards[host];
  const rank = onTop ? defOf(s, onTop.uid).rank : undefined;
  if (spec.mode === 'rankUp' && (!rank || !onTop?.faceUp || onTop.controller !== p
    || (onTop.zone !== 'mmz' && onTop.zone !== 'emz') || !zonesAfter(s, p, [onTop.uid]).includes(codeOf(s, onTop.uid)))) return [];
  if (spec.mode === 'hand' && !zonesAfter(s, p, []).length) return [];
  return s.players[p].extra.flatMap(monster => {
    const def = defOf(s, monster);
    if (def.monsterType !== 'xyz' || !canSpecialSummon(s, p, def, 'xyz', 'extra')
      || !matches(s, p, monster, spec.filter, source)) return [];
    if (spec.mode === 'rankUp') {
      if (!canUseXyzMaterial(s, monster, onTop!.uid)
        || def.rank === undefined || (spec.higherRank ? def.rank <= rank! : def.rank !== rank! + 1)) return [];
      const alt = def.xyzMaterials?.alt;
      if (alt?.spell && alt.spell !== defOf(s, source).id) return [];
      if ((def.xyzMaterials?.onlyAlt || alt?.spell)
        && (!alt || !matches(s, p, onTop!.uid, alt.onTopOf, monster) || !evalCondition(s, p, alt.condition, monster))) return [];
      return [{ monster, materials: [onTop!.uid] }];
    }
    if (def.xyzMaterials?.onlyAlt) return [];
    const materials = s.players[p].hand.filter(u => canUseXyzMaterial(s, monster, u) && hasXyzLevel(s, p, u, monster)
      && matches(s, p, u, spec.materialFilter ?? {}, monster) && matches(s, p, u, def.xyzMaterials?.filter ?? {}, monster));
    if (def.xyzMaterials?.include) {
      const sets = combos(materials, 2, Infinity).filter(set => includesRequired(s, p, monster, set)).slice(0, MAX_SETS);
      return sets.length ? [{ monster, materials: [...new Set(sets.flat())], sets }] : [];
    }
    return materials.length >= 2 ? [{ monster, materials }] : [];
  });
}

export function runXyzEffect(s: GameState, ctx: EffectCtx, spec: XyzEffect): GameEvent[] {
  if (!s.resolving) return [];
  const p = ctx.controller;
  const host = ctx.targets.find((u, i) => s.cards[u]?.moveSeq === ctx.targetSeqs[i]);
  const options = xyzEffectOptions(s, p, spec, ctx.source, host);
  const pick = (s.resolving.pick ??= {});
  if (!pick.targets) {
    if (options.length) s.prompt = { id: s.nextUid++, player: p, kind: 'target', options: options.map(o => o.monster), min: 1, max: 1 };
    return [];
  }
  const selected = options.find(o => o.monster === pick.targets![0]);
  if (!selected) return [];
  let z: number;
  let materials: number[];
  if (spec.mode === 'rankUp') {
    materials = selected.materials;
    z = codeOf(s, materials[0]);
  } else {
    if (!pick.materials) {
      const counts = selected.sets?.map(set => set.length) ?? [2];
      s.prompt = { id: s.nextUid++, player: p, kind: 'materials', options: selected.materials,
        min: Math.min(...counts), max: Math.max(...counts), context: selected.sets ? { sets: selected.sets } : undefined };
      return [];
    }
    materials = pick.materials;
    const zones = zonesAfter(s, p, spec.mode === 'field' ? materials : []);
    if (pick.zone === undefined && zones.length > 1) {
      s.prompt = { id: s.nextUid++, player: p, kind: 'zone', options: zones, min: 1, max: 1 };
      return [];
    }
    z = pick.zone ?? zones[0];
  }
  const { before, summoned } = placeXyz(s, p, selected.monster, materials, z);
  const card = s.cards[selected.monster];
  card.properlySummoned = true;
  registerSpecialSummon(s, p, [{ def: defOf(s, card.uid), method: 'xyz', from: 'extra' }]);
  if (spec.cannotAttack) (card.grants ??= []).push({ k: 'cannotAttack', untilTurn: s.turn });
  return [...before, ...summoned];
}

/**
 * Thủ tục gốc Xyz, chạy lại sau mỗi prompt (s.pendingExtra giữ lựa chọn): chọn tổ hợp → chọn ô (nếu > 1; xyzAlt dùng ô quái cũ)
 * → nguyên liệu gắn dưới quái Xyz, quái lên sân ngửa thế công → cửa sổ summoning. Event nguyên liệu phát khi cửa sổ đóng.
 */
export function xyzStep(s: GameState): GameEvent[] {
  const x = s.pendingExtra!;
  const { player: p, uid: m, method } = x;
  if (!x.materials) {
    // Giữa extraSummon và prompt không có gì xảy ra, nên quái vẫn còn tổ hợp (legalActions đã kiểm).
    const sets = xyzOptions(s, p).find(o => o.monster === m && o.method === method)!.materialSets;
    const lens = sets.map(a => a.length);
    s.prompt = { id: s.nextUid++, player: p, kind: 'materials', options: [...new Set(sets.flat())].sort((a, b) => a - b),
      min: Math.min(...lens), max: Math.max(...lens), context: { sets } };
    return [];
  }
  if (x.zone === undefined) {
    const zones = method === 'xyzAlt' ? [codeOf(s, x.materials[0])] : zonesAfter(s, p, x.materials);
    if (zones.length > 1) {
      s.prompt = { id: s.nextUid++, player: p, kind: 'zone', options: zones, min: 1, max: 1 };
      return [];
    }
    x.zone = zones[0];
  }
  const z = x.zone;
  delete s.pendingExtra;
  const { before, summoned } = placeXyz(s, p, m, x.materials, z);
  const events = summonWindow(s, p, m, summoned, { before, special: true });
  if (!s.pendingSummon) s.eventsThisStep = events; // như synchroStep: đối thủ phản hồi được việc triệu hồi
  return events;
}

function placeXyz(s: GameState, p: PlayerId, m: number, materials: number[], z: number) {
  // Gắn trước khi quái lên sân để ô của nguyên liệu trống; quái rời Extra Deck không làm rơi overlay (moveCard chỉ xả khi rời sân).
  const before = materials.flatMap(u => [...attach(s, m, [u]),
    { type: 'usedAsMaterial' as const, player: s.cards[u].owner, card: u, materialFor: 'xyz' as const, host: m }]);
  s.log.push(`Người chơi ${p + 1} gắn ${materials.length} nguyên liệu Xyz.`);
  moveCard(s, m, z < 5 ? 'mmz' : 'emz', { index: z < 5 ? z : z - 5, faceUp: true, position: 'atk', controller: p });
  Object.assign(s.cards[m], { summonedTurn: s.turn, summonMaterials: materials });
  s.log.push(`Người chơi ${p + 1} Triệu hồi Xyz ${defOf(s, m).name}.`);
  const summoned: GameEvent[] = [{ type: 'summoned', player: p, card: m, from: 'extra' },
    { type: 'specialSummoned', player: p, card: m, from: 'extra' }, { type: 'xyzSummoned', player: p, card: m, from: 'extra' }];
  return { before, summoned };
}

/** Action extraSummon (xyz / xyzAlt): legalActions đã kiểm người có lượt, Pha Chính, trạng thái mở và có tổ hợp. */
export function startXyz(s: GameState, p: PlayerId, uid: number, method: 'xyz' | 'xyzAlt'): GameEvent[] {
  s.pendingExtra = { uid, method, player: p };
  return xyzStep(s);
}
