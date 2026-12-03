import type { Filter } from '../cards/schema';
import { canUseMaterial } from './materials';
import { currentName, defOf, hasTag, matches, materialGroups } from './effects/filter';
import { extraZones } from './link';
import { countersOn, setCounters } from './effects/counters';
import { summonWindow } from './summon';
import { canSpecialSummon } from './summonLimits';
import type { GameEvent, GameState, PlayerId } from './types';
import { monstersOf, moveCard } from './zones';

// shortcut: cắt 50 tổ hợp mỗi quái như synchroOptions; nâng khi bot (kế hoạch 5) cần duyệt đủ.
const MAX_SETS = 50;

/** Tổng nguyên liệu có thể bằng đúng n không: quái Link tính 1 hoặc bằng Link Rating của nó, lá khác tính 1. */
function sumsTo(s: GameState, set: number[], n: number): boolean {
  let reach = new Set([0]);
  for (const u of set) {
    const r = defOf(s, u).monsterType === 'link' ? defOf(s, u).linkRating ?? 1 : 1;
    reach = new Set([...reach].flatMap(x => (r > 1 ? [x + 1, x + r] : [x + 1])));
  }
  return reach.has(n);
}

function includesRequired(s: GameState, p: PlayerId, set: number[], remaining: Filter[], monster: number): boolean {
  const [filter, ...rest] = remaining;
  return !filter || set.some(uid => matches(s, p, uid, filter, monster)
    && includesRequired(s, p, set.filter(other => other !== uid), rest, monster));
}

const tagsDistinct = (s: GameState, set: number[]): boolean => {
  const tags = set.flatMap(u => defOf(s, u).tags);
  return new Set(tags).size === tags.length;
};

/**
 * Mỗi quái Link trong Extra Deck của p cùng các tổ hợp nguyên liệu: min..max quái ngửa của p khớp filter (token được),
 * ít nhất một lá khớp include, thoả distinctTags, tổng bằng đúng Link Rating, và còn ô sau khi nguyên liệu rời sân.
 */
export function linkOptions(s: GameState, p: PlayerId): { monster: number; materialSets: number[][] }[] {
  const field = monstersOf(s, p);
  return s.players[p].extra.flatMap(monster => {
    const def = defOf(s, monster);
    const lm = def.linkMaterials;
    if (def.monsterType !== 'link' || !def.linkRating || !lm || !canSpecialSummon(s, p, def, 'link', 'extra')) return [];
    const rating = def.linkRating;
    const max = Math.min(lm.max ?? rating, rating); // mỗi lá tính ít nhất 1
    const opposing = lm.includeOpponent ? monstersOf(s, p === 0 ? 1 : 0).filter(uid =>
      matches(s, p, uid, lm.includeOpponent!, monster)) : [];
    const actual = [...field, ...opposing].filter(u => {
      if (!s.cards[u].faceUp || defOf(s, u).cannotBeLinkMaterial || !canUseMaterial(s, u, 'link', monster)) return false;
      const restriction = defOf(s, u).cannotBeLinkMaterialFor;
      return matches(s, p, u, lm.filter ?? {}, monster) && (!restriction || !matches(s, p, monster, restriction, u));
    });
    const equips = !lm.equippedStandPair ? [] : s.players[p].stz.filter((uid): uid is number => {
      const equip = uid === null ? undefined : s.cards[uid];
      return !!equip?.faceUp && equip.equippedTo !== null && actual.includes(equip.equippedTo)
        && hasTag(s, equip.uid, 'stand') && canUseMaterial(s, equip.uid, 'link');
    });
    const pool = [...actual, ...equips];
    const materialSets: number[][] = [];
    if (lm.upgrade) for (const uid of field.filter(u => s.cards[u].faceUp && !defOf(s, u).cannotBeLinkMaterial
      && canUseMaterial(s, u, 'link', monster))) {
      const { id, counter, min } = lm.upgrade;
      if (defOf(s, uid).id === id && countersOn(s.cards[uid], counter) >= min
        && extraZones(s, p, { gone: [uid], arrowsOnly: true }).length) materialSets.push([uid]);
    }
    const go = (start: number, cur: number[]) => {
      if (materialSets.length >= MAX_SETS) return;
      if (cur.length >= lm.min && sumsTo(s, cur, rating)
          && (!lm.distinctNames || new Set(cur.map(u => currentName(s, u))).size === cur.length)
        && (!lm.equippedStandPair || cur.filter(u => equips.includes(u)).length === 1
          && cur.some(u => equips.includes(u) && cur.includes(s.cards[u].equippedTo!)))
        && (!lm.include || cur.some(u => matches(s, p, u, lm.include!, monster)))
        && (!lm.includeEach || includesRequired(s, p, cur, lm.includeEach, monster))
        && (!lm.distinctTags || tagsDistinct(s, cur))
        && (!lm.distinctGroups || materialGroups(s, cur).size === cur.length)
        && extraZones(s, p, { gone: cur, arrowsOnly: true }).length) materialSets.push(cur);
      if (cur.length >= max) return;
      for (let i = start; i < pool.length; i++) go(i + 1, [...cur, pool[i]]);
    };
    go(0, []);
    return materialSets.length ? [{ monster, materialSets }] : [];
  });
}

/**
 * Thủ tục gốc Link, chạy lại sau mỗi prompt (s.pendingExtra giữ lựa chọn), cùng khuôn synchroStep: chọn tổ hợp → nguyên liệu rời sân
 * → chọn ô được trỏ tới / EMZ (nếu > 1) → quái lên sân ngửa thế công → cửa sổ summoning.
 */
export function linkStep(s: GameState): GameEvent[] {
  const x = s.pendingExtra!;
  const { player: p, uid: m } = x;
  if (!x.materials) {
    // Giữa extraSummon và prompt không có gì xảy ra, nên quái vẫn còn tổ hợp (legalActions đã kiểm).
    const sets = linkOptions(s, p).find(o => o.monster === m)!.materialSets;
    const lens = sets.map(a => a.length);
    s.prompt = { id: s.nextUid++, player: p, kind: 'materials', options: [...new Set(sets.flat())].sort((a, b) => a - b),
      min: Math.min(...lens), max: Math.max(...lens), context: { sets } };
    return [];
  }
  if (!x.events) {
    x.events = [];
    const upgrade = defOf(s, m).linkMaterials?.upgrade;
    const first = s.cards[x.materials[0]];
    if (upgrade && x.materials.length === 1 && first.defId === upgrade.id) {
      const count = countersOn(first, upgrade.counter);
      if (count >= upgrade.min) x.inheritedCounter = { name: upgrade.counter, count };
    }
    // Gửi Trang bị được tính nguyên liệu trước người dùng, tránh tự phá Trang bị khi quái rời sân.
    const ordered = [...x.materials.filter(u => s.cards[u].zone === 'stz'), ...x.materials.filter(u => s.cards[u].zone !== 'stz')];
    for (const u of ordered) {
      const owner = s.cards[u].owner;
      const countersBefore = s.cards[u].namedCounters;
      // Pendulum ngửa vào Extra Deck (moveCard tự đổi), không phát sentToGrave.
      x.events.push(...moveCard(s, u, 'gy').map(e => (e.type === 'sentToGrave' ? { ...e, reason: 'material' as const } : e)),
        { type: 'usedAsMaterial', player: owner, card: u, materialFor: 'link', host: m,
          ...(countersBefore && { countersBefore: { ...countersBefore } }) });
    }
    s.log.push(`Người chơi ${p + 1} dùng ${x.materials.length} nguyên liệu Link.`);
    const zones = extraZones(s, p, { arrowsOnly: true });
    if (zones.length > 1) {
      s.prompt = { id: s.nextUid++, player: p, kind: 'zone', options: zones, min: 1, max: 1 };
      return [];
    }
    x.zone = zones[0];
  }
  const z = x.zone!;
  delete s.pendingExtra;
  moveCard(s, m, z < 5 ? 'mmz' : 'emz', { index: z < 5 ? z : z - 5, faceUp: true, position: 'atk', controller: p });
  Object.assign(s.cards[m], { summonedTurn: s.turn, summonMaterials: x.materials });
  const inherited = defOf(s, m).linkMaterials?.inheritCounter;
  if (inherited) s.cards[m].summonMaterialCounters = { [inherited]: x.events.reduce((sum, event) =>
    sum + (event.type === 'usedAsMaterial' ? event.countersBefore?.[inherited] ?? 0 : 0), 0) };
  if (x.inheritedCounter) setCounters(s.cards[m], x.inheritedCounter.count, x.inheritedCounter.name);
  s.log.push(`Người chơi ${p + 1} Triệu hồi Link ${defOf(s, m).name}.`);
  const events = summonWindow(s, p, m, [{ type: 'summoned', player: p, card: m, from: 'extra' },
    { type: 'specialSummoned', player: p, card: m, from: 'extra' }, { type: 'linkSummoned', player: p, card: m, from: 'extra', ...(x.inheritedCounter && { linkUpgrade: true }) }],
  { before: x.events, special: true });
  if (!s.pendingSummon) s.eventsThisStep = events; // như synchroStep: đối thủ phản hồi được việc triệu hồi
  return events;
}

/** Action extraSummon (link): legalActions đã kiểm người có lượt, Pha Chính, trạng thái mở và có tổ hợp. */
export function startLink(s: GameState, p: PlayerId, uid: number): GameEvent[] {
  s.pendingExtra = { uid, method: 'link', player: p };
  return linkStep(s);
}
