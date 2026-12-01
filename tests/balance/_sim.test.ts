// Mô phỏng bot đấu bot theo spec §9. Chỉ chạy khi SIM=1 (lâu: ~30 phút với 500 ván/cặp).
// SIM=1 SIM_N=500 npx vitest run tests/balance/_sim.test.ts  → ghi docs/balance/sim-v1.json
// Không dùng kiểu Node (repo chưa có @types/node): lấy env và fs qua globalThis / import động.
const env: Record<string, string | undefined> = (globalThis as any).process?.env ?? {};
const FS = 'node:fs';
import { describe, it, expect } from 'vitest';
import { simulate, DECKS } from '../../src/game';

const N = Number(env.SIM_N ?? 500);

describe.skipIf(!env.SIM)('balance sim', () => {
  it('bot đấu bot giữa các bộ mẫu', async () => {
    const pairs: Record<string, { a: string; b: string; n: number; winA: number; winB: number; draw: number; stuck: number; avgTurns: number }> = {};
    const deckStat: Record<string, { n: number; w: number }> = {};
    const card: Record<string, { seen: number; seenWin: number; notSeen: number; notSeenWin: number; deck: string }> = {};
    for (let i = 0; i < DECKS.length; i++) for (let j = i + 1; j < DECKS.length; j++) {
      const A = DECKS[i], B = DECKS[j];
      const p = (pairs[`${A.id}|${B.id}`] = { a: A.id, b: B.id, n: 0, winA: 0, winB: 0, draw: 0, stuck: 0, avgTurns: 0 });
      for (let g = 0; g < N; g++) {
        const r = simulate({ decks: [A.list, B.list], seed: 1000 * (i * 10 + j) + g, firstPlayer: (g % 2) as 0 | 1 });
        p.n++; p.avgTurns += r.turns;
        if (r.stuck) { p.stuck++; continue; }
        if (r.winner === 'draw') { p.draw++; continue; }
        if (r.winner === 0) p.winA++; else p.winB++;
        for (const [side, D] of [[0, A], [1, B]] as const) {
          const won = r.winner === side;
          const st = (deckStat[D.id] ??= { n: 0, w: 0 }); st.n++; if (won) st.w++;
          const seen = new Set(r.seen[side]);
          for (const id of new Set(D.list.main)) {
            const c = (card[`${D.id}:${id}`] ??= { seen: 0, seenWin: 0, notSeen: 0, notSeenWin: 0, deck: D.id });
            if (seen.has(id)) { c.seen++; if (won) c.seenWin++; } else { c.notSeen++; if (won) c.notSeenWin++; }
          }
        }
      }
      p.avgTurns = Math.round((p.avgTurns / p.n) * 10) / 10;
    }
    // Lá có tỉ lệ thắng-khi-có-trên-tay lệch >10 điểm so với khi không thấy (spec §9) → đánh dấu.
    const flagged = Object.entries(card)
      .filter(([, c]) => c.seen >= 30 && c.notSeen >= 30)
      .map(([k, c]) => ({ key: k, wSeen: c.seenWin / c.seen, wNot: c.notSeenWin / c.notSeen, seen: c.seen }))
      .map((x) => ({ ...x, delta: Math.round((x.wSeen - x.wNot) * 1000) / 10 }))
      .filter((x) => Math.abs(x.delta) > 10)
      .sort((a, b) => b.delta - a.delta);
    const decks = Object.fromEntries(Object.entries(deckStat).map(([k, v]) => [k, Math.round((v.w / v.n) * 1000) / 10]));
    const { writeFileSync } = await import(/* @vite-ignore */ FS);
    writeFileSync('docs/balance/sim-v1.json', JSON.stringify({ N, decks, pairs, flagged }, null, 2));
    expect(Object.keys(pairs).length).toBeGreaterThan(0);
  }, 6 * 3600 * 1000);
});
