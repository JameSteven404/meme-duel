// Mô phỏng cân đối kinh tế (DESIGN.md mục 5): người chơi ~1 giờ/ngày, dùng mã thật của ví và gacha.
import { describe, expect, it } from 'vitest';
import { buildCatalog, type GachaCard } from '../../src/ui/gacha/catalog';
import * as G from '../../src/ui/gacha/gacha';
import * as W from '../../src/economy/wallet';
import { withGachaSave } from '../../src/economy/gacha-bridge';
import v1 from '../../docs/card-list-v1.md?raw';
import e1 from '../../docs/cards/expansion-01.md?raw';
import e2 from '../../docs/cards/expansion-02.md?raw';
import e3 from '../../docs/cards/expansion-03.md?raw';
import e4 from '../../docs/cards/expansion-04.md?raw';
import s1 from '../../docs/balance/scores-v1.md?raw';
import s2 from '../../docs/balance/scores-expansion.md?raw';

const catalog = buildCatalog(
  [{ set: 'v1', md: v1 }, { set: 'exp-01', md: e1 }, { set: 'exp-02', md: e2 }, { set: 'exp-03', md: e3 }, { set: 'exp-04', md: e4 }],
  [s1, s2],
);
const HE = ['ai-hoi', 'lat-keo', 'ca-khia', 'toang', 'hoi-ae', 'brainrot', 'meo', 'sinh-vien', 'tong-tai'];
const isExtra = (c: GachaCard) => ['fusion', 'synchro', 'xyz', 'link'].includes(c.monsterType ?? '');

/** Rng tất định (mulberry32). */
function rng(seed: number) {
  return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
}

/** Một ngày chơi ~1 giờ: điểm danh, 8 trận (5 thắng: 4 bot + 1 bạn, 3 thua), nhận mọi nhiệm vụ/Pass đạt được. */
function playDay(s: W.EconomyState, day: Date) {
  W.checkIn(s, day);
  for (let i = 0; i < 8; i++) W.recordDuel(s, { won: i < 5, vs: i === 4 ? 'friend' : 'bot' }, day);
  const claimAll = () => { for (const m of [...s.daily.slots, ...s.weekly.slots]) W.claimMission(s, m.id, day); for (let l = 1; l <= W.passLevel(s); l++) W.claimPass(s, l, day); };
  claimAll();
  return claimAll;
}

/** Bộ hoàn chỉnh: mọi UR + SR của hệ, Main 3 bản, Extra 1 bản. Trả số ngày (ngày 0 = ngày tải game). */
function daysToFullDeck(tag: string, seed: number) {
  const r = rng(seed);
  const start = new Date(2026, 11, 1, 20);
  const s = W.fresh(start);
  const g = G.fresh();
  G.claimStarter(g, catalog, tag);
  const pack = G.PACKS.find((p) => p.id === 'he:' + tag)!;
  const want = catalog.filter((c) => c.tags.includes(tag) && (c.rarity === 'UR' || c.rarity === 'SR')).map((c) => [c, isExtra(c) ? 1 : 3] as const);
  const missing = () => want.filter(([c, n]) => G.copies(g, c.id) < n);
  let firstUR = -1;
  for (let d = 0; d < 60; d++) {
    const day = new Date(2026, 11, 1 + d, 20);
    const claimAll = playDay(s, day);
    while (s.bal.like >= G.PACK_PRICE) { withGachaSave(s, g, 'pack', day, () => G.openPack(g, pack, catalog, r), 'pack'); claimAll(); }
    withGachaSave(s, g, 'phá dư', day, () => G.dismantleExtras(g, catalog));
    // Chế lá thiếu, ưu tiên UR (đắt) khi đủ Bụi.
    for (const [c] of missing().sort((a, b) => G.DUST_COST[b[0].rarity] - G.DUST_COST[a[0].rarity])) {
      while (G.copies(g, c.id) < (isExtra(c) ? 1 : 3) && withGachaSave(s, g, 'chế', day, () => G.craft(g, c, r), 'craft'));
    }
    if (firstUR < 0 && want.some(([c]) => c.rarity === 'UR' && G.copies(g, c.id) > 0)) firstUR = d;
    if (missing().length === 0) return { full: d, firstUR, packs: s.stats.pack ?? 0, pool: catalog.filter(pack.filter).length };
  }
  return { full: 60, firstUR };
}

describe('cân đối: chơi ~1 giờ/ngày', () => {
  it('bộ hệ hoàn chỉnh trong khoảng 1 tuần (trung vị 4–10 ngày), UR đầu tiên trong 1–2 ngày', () => {
    const rows = HE.map((tag) => {
      const runs = [1, 2, 3, 4, 5].map((k) => daysToFullDeck(tag, k * 7919));
      const med = (xs: number[]) => xs.sort((a, b) => a - b)[2];
      return { tag, full: med(runs.map((x) => x.full)), firstUR: med(runs.map((x) => x.firstUR)), packs: med(runs.map((x: any) => x.packs)), pool: (runs[0] as any).pool };
    });
    console.table(rows);
    const fulls = rows.map((r) => r.full).sort((a, b) => a - b);
    expect(fulls[4]).toBeGreaterThanOrEqual(4);
    expect(fulls[4]).toBeLessThanOrEqual(10);
    for (const r of rows) expect(r.firstUR).toBeLessThanOrEqual(2);
  });
});
