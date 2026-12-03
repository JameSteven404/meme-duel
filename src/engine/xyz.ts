import { evalCondition } from './effects/condition';
import { defOf, matches } from './effects/filter';
import { lockedMmz } from './link';
import { attach, levelOf } from './overlay';
import { summonWindow } from './summon';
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
    if (def.monsterType !== 'xyz' || !def.rank || !xm) return [];
    const out: { monster: number; method: 'xyz' | 'xyzAlt'; materialSets: number[][] }[] = [];
    if (!xm.onlyAlt && xm.count !== undefined) {
      const pool = field.filter(u => !s.cards[u].token && levelOf(defOf(s, u)) === def.rank && matches(s, p, u, xm.filter ?? {}));
      const value = (u: number) => defOf(s, u).materialCountAs ?? 1;
      const min = xm.count, max = xm.max ?? min;
      const sets: number[][] = [];
      const go = (start: number, cur: number[], sum: number) => {
        if (sets.length >= MAX_SETS) return;
        if (sum >= min && zonesAfter(s, p, cur).length) sets.push(cur);
        for (let i = start; i < pool.length; i++) if (sum + value(pool[i]) <= max) go(i + 1, [...cur, pool[i]], sum + value(pool[i]));
      };
      go(0, [], 0);
      if (sets.length) out.push({ monster, method: 'xyz', materialSets: sets });
    }
    if (xm.alt && evalCondition(s, p, xm.alt.condition, monster)) {
      // Quái mới thay ô quái cũ, nên quái cũ ở MMZ bị khoá thì không chồng được (ô khoá cấm mọi cách đưa quái vào MMZ).
      const locked = lockedMmz(s, p);
      const alt = field.filter(u => defOf(s, u).monsterType === 'xyz' && matches(s, p, u, xm.alt!.onTopOf, monster)
        && !(s.cards[u].zone === 'mmz' && locked.includes(s.players[p].mmz.indexOf(u)))).map(u => [u]);
      if (alt.length) out.push({ monster, method: 'xyzAlt', materialSets: alt.slice(0, MAX_SETS) });
    }
    return out;
  });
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
  // Gắn trước khi quái lên sân để ô của nguyên liệu trống; quái rời Extra Deck không làm rơi overlay (moveCard chỉ xả khi rời sân).
  const before = x.materials.flatMap(u => [...attach(s, m, [u]),
    { type: 'usedAsMaterial' as const, player: s.cards[u].owner, card: u, materialFor: 'xyz' as const, host: m }]);
  s.log.push(`Người chơi ${p + 1} gắn ${x.materials.length} nguyên liệu Xyz.`);
  moveCard(s, m, z < 5 ? 'mmz' : 'emz', { index: z < 5 ? z : z - 5, faceUp: true, position: 'atk', controller: p });
  Object.assign(s.cards[m], { summonedTurn: s.turn, summonMaterials: x.materials });
  s.log.push(`Người chơi ${p + 1} Triệu hồi Xyz ${defOf(s, m).name}.`);
  const events = summonWindow(s, p, m, [{ type: 'summoned', player: p, card: m, from: 'extra' },
    { type: 'specialSummoned', player: p, card: m, from: 'extra' }, { type: 'xyzSummoned', player: p, card: m, from: 'extra' }],
  { before, special: true });
  if (!s.pendingSummon) s.eventsThisStep = events; // như synchroStep: đối thủ phản hồi được việc triệu hồi
  return events;
}

/** Action extraSummon (xyz / xyzAlt): legalActions đã kiểm người có lượt, Pha Chính, trạng thái mở và có tổ hợp. */
export function startXyz(s: GameState, p: PlayerId, uid: number, method: 'xyz' | 'xyzAlt'): GameEvent[] {
  s.pendingExtra = { uid, method, player: p };
  return xyzStep(s);
}
