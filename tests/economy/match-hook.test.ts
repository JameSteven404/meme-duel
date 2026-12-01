import { describe, expect, it } from 'vitest';
import { DUEL } from '../../src/economy/content';
import { reportMatchEnd, settleMatch, settlementText, type MatchEnd } from '../../src/economy/match-hook';
import { fresh, load } from '../../src/economy/wallet';

const now = new Date(2026, 11, 1, 10);
const end = (o: Partial<MatchEnd> = {}): MatchEnd => ({ matchId: 'm1', me: 0, winner: 0, vs: 'bot', turns: 6, ...o });

describe('settleMatch', () => {
  it('thắng bot: Like thắng + thưởng thắng đầu ngày, XP thắng', () => {
    const s = fresh(now);
    const before = s.bal.like;
    const r = settleMatch(s, end(), now);
    expect(r).toMatchObject({ paid: true, won: true, like: DUEL.win + DUEL.firstWin, xp: DUEL.xpWin });
    expect(s.bal.like - before).toBe(DUEL.win + DUEL.firstWin + 100); // + thành tựu "Lần đầu biết thắng"
    expect(s.stats.win).toBe(1);
  });

  it('thua và hoà đều tính là thua (vẫn có công)', () => {
    const s = fresh(now);
    expect(settleMatch(s, end({ matchId: 'a', winner: 1 }), now)).toMatchObject({ won: false, like: DUEL.loss });
    expect(settleMatch(s, end({ matchId: 'b', winner: 'draw' }), now)).toMatchObject({ won: false, like: DUEL.loss });
  });

  it('cùng matchId chỉ cộng một lần', () => {
    const s = fresh(now);
    settleMatch(s, end(), now);
    const bal = s.bal.like;
    expect(settleMatch(s, end(), now)).toMatchObject({ paid: false, why: 'duplicate' });
    expect(s.bal.like).toBe(bal);
  });

  it('mình đầu hàng: không có gì; đối thủ đầu hàng: mình thắng', () => {
    const s = fresh(now);
    expect(settleMatch(s, end({ matchId: 'x', winner: 1, resignedBy: 0 }), now).why).toBe('resigned');
    expect(settleMatch(s, end({ matchId: 'y', winner: 0, resignedBy: 1, vs: 'friend' }), now)).toMatchObject({ paid: true, won: true });
  });

  it('ván quá ngắn không tính thưởng', () => {
    const s = fresh(now);
    const r = settleMatch(s, end({ turns: DUEL.minTurns - 1, resignedBy: 1 }), now);
    expect(r).toMatchObject({ paid: false, why: 'too-short' });
    expect(settlementText(r)).toContain(String(DUEL.minTurns));
  });

  it('trần Like/ngày vẫn áp qua hook', () => {
    const s = fresh(now);
    let total = 0;
    for (let i = 0; i < 20; i++) total += settleMatch(s, end({ matchId: `c${i}` }), now).like;
    expect(total).toBe(DUEL.likeCapPerDay + DUEL.firstWin);
  });

  it('reportMatchEnd đọc và ghi localStorage', () => {
    const mem = new Map<string, string>();
    const storage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v) } as Storage;
    reportMatchEnd(end(), now, storage);
    expect(reportMatchEnd(end(), now, storage).why).toBe('duplicate');
    expect(load(storage, now).settled).toEqual(['m1']);
  });
});

describe('exchangeDust', () => {
  it('đổi Bụi sang Flex theo lô, thiếu Bụi hoặc sai lô thì từ chối', async () => {
    const { exchangeDust, earn } = await import('../../src/economy/wallet');
    const { DUST_TO_FLEX } = await import('../../src/economy/content');
    const s = fresh(now);
    earn(s, 'dust', DUST_TO_FLEX.rate * DUST_TO_FLEX.step, 'test', now);
    expect(exchangeDust(s, 7, now)).toBe(false);
    expect(exchangeDust(s, DUST_TO_FLEX.step * 2, now)).toBe(false);
    expect(exchangeDust(s, DUST_TO_FLEX.step, now)).toBe(true);
    expect(s.bal).toMatchObject({ dust: 0, flex: DUST_TO_FLEX.step });
  });
});
