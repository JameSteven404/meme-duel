import { defOf, matches } from './effects/filter';
import { levelOf } from './overlay';
import { summonWindow } from './summon';
import type { GameEvent, GameState, PlayerId } from './types';
import { freeSummonZones, monstersOf, moveCard, zoneCode } from './zones';

// shortcut: cắt 50 tổ hợp mỗi quái (sân đầy quái sao thấp làm số tổ hợp bùng nổ); nâng khi bot (kế hoạch 5) cần duyệt đủ.
const MAX_SETS = 50;

/** Mã ô (zoneCode) cho quái từ Extra Deck sau khi các lá `gone` rời sân: freeSummonZones(s, p, true) trên trạng thái giả định. */
export function zonesAfter(s: GameState, p: PlayerId, gone: number[]): number[] {
  const free = (u: number | null) => u === null || gone.includes(u);
  const out = s.players[p].mmz.flatMap((u, i) => (free(u) ? [i] : []));
  if (!s.emz.some(u => !free(u) && s.cards[u!].controller === p)) s.emz.forEach((u, i) => { if (free(u)) out.push(5 + i); });
  return out;
}
const zoneAfter = (s: GameState, p: PlayerId, gone: number[]) => zonesAfter(s, p, gone).length > 0;

/**
 * Mỗi quái Synchro trong Extra Deck của p cùng các tổ hợp nguyên liệu: đúng 1 Tuner ngửa khớp `tuner` và
 * nonTunerMin..nonTunerMax quái ngửa không phải Tuner khớp `nonTuner`, tổng sao bằng đúng sao quái Synchro.
 * Quái không có sao (Xyz, Link) và quái úp không dùng được; token dùng được.
 */
export function synchroOptions(s: GameState, p: PlayerId): { monster: number; materialSets: number[][] }[] {
  const pool = monstersOf(s, p).filter(u => s.cards[u].faceUp && (levelOf(defOf(s, u)) ?? 0) > 0);
  const lv = (u: number) => levelOf(defOf(s, u))!;
  return s.players[p].extra.flatMap(monster => {
    const def = defOf(s, monster);
    if (def.monsterType !== 'synchro' || !def.level) return [];
    const sm = def.synchroMaterials ?? {};
    const min = sm.nonTunerMin ?? 1, max = sm.nonTunerMax ?? Infinity;
    const tuners = pool.filter(u => defOf(s, u).tuner && matches(s, p, u, sm.tuner ?? {}));
    const others = pool.filter(u => !defOf(s, u).tuner && matches(s, p, u, sm.nonTuner ?? {}));
    const materialSets: number[][] = [];
    for (const t of tuners) {
      const go = (start: number, cur: number[], sum: number) => {
        if (materialSets.length >= MAX_SETS || sum > def.level! || cur.length > max) return;
        if (sum === def.level && cur.length >= min) {
          if (zoneAfter(s, p, [t, ...cur])) materialSets.push([t, ...cur]);
          return; // sao luôn ≥ 1: thêm lá nữa thì vượt
        }
        for (let i = start; i < others.length; i++) go(i + 1, [...cur, others[i]], sum + lv(others[i]));
      };
      go(0, [], lv(t));
    }
    return materialSets.length ? [{ monster, materialSets }] : [];
  });
}

/**
 * Thủ tục gốc Synchro, chạy lại sau mỗi prompt (s.pendingExtra giữ lựa chọn): chọn tổ hợp → nguyên liệu vào mộ →
 * chọn ô (nếu > 1) → quái lên sân ngửa thế công → cửa sổ summoning. Event nguyên liệu phát khi cửa sổ đóng.
 */
export function synchroStep(s: GameState): GameEvent[] {
  const x = s.pendingExtra!;
  const { player: p, uid: m } = x;
  if (!x.materials) {
    // Giữa extraSummon và prompt không có gì xảy ra, nên quái vẫn còn tổ hợp (legalActions đã kiểm).
    const sets = synchroOptions(s, p).find(o => o.monster === m)!.materialSets;
    const lens = sets.map(a => a.length);
    s.prompt = { id: s.nextUid++, player: p, kind: 'materials', options: [...new Set(sets.flat())].sort((a, b) => a - b),
      min: Math.min(...lens), max: Math.max(...lens), context: { sets } };
    return [];
  }
  if (!x.events) {
    x.events = [];
    for (const u of x.materials) {
      const owner = s.cards[u].owner;
      x.events.push(...moveCard(s, u, 'gy').map(e => (e.type === 'sentToGrave' ? { ...e, reason: 'material' as const } : e)),
        { type: 'usedAsMaterial', player: owner, card: u, materialFor: 'synchro', host: m });
    }
    s.log.push(`Người chơi ${p + 1} gửi ${x.materials.length} nguyên liệu Synchro vào mộ.`);
    const zones = freeSummonZones(s, p, true);
    if (zones.length > 1) {
      s.prompt = { id: s.nextUid++, player: p, kind: 'zone', options: zones.map(zoneCode), min: 1, max: 1 };
      return [];
    }
    x.zone = zoneCode(zones[0]);
  }
  const z = x.zone!;
  delete s.pendingExtra;
  moveCard(s, m, z < 5 ? 'mmz' : 'emz', { index: z < 5 ? z : z - 5, faceUp: true, position: 'atk', controller: p });
  s.cards[m].summonedTurn = s.turn;
  s.log.push(`Người chơi ${p + 1} Triệu hồi Synchro ${defOf(s, m).name}.`);
  const events = summonWindow(s, p, m, [{ type: 'summoned', player: p, card: m, from: 'extra' },
    { type: 'specialSummoned', player: p, card: m, from: 'extra' }, { type: 'synchroSummoned', player: p, card: m, from: 'extra' }],
  { before: x.events, special: true });
  if (!s.pendingSummon) s.eventsThisStep = events; // thành công ngay: đối thủ phản hồi được việc triệu hồi (applyAction không ghi event của respond)
  return events;
}

/** Action extraSummon (synchro): legalActions đã kiểm người có lượt, Pha Chính, trạng thái mở và có tổ hợp. */
export function startSynchro(s: GameState, p: PlayerId, uid: number): GameEvent[] {
  s.pendingExtra = { uid, method: 'synchro', player: p };
  return synchroStep(s);
}
