import { describe, expect, it } from 'vitest';
import {
  buyCosmetic, checkIn, claimMission, claimPass, earn, equip, exportSave, fresh, importSave, passLevel,
  recordDuel, roll, spend, track, weekKey,
} from '../../src/economy/wallet';
import { withGachaSave } from '../../src/economy/gacha-bridge';
import { DAILY_POOL, DUEL, LEDGER_MAX, LOGIN, PASS, WEEKLY_POOL } from '../../src/economy/content';

const at = (d: number, h = 10) => new Date(2026, 11, d, h); // tháng 12/2026, giờ máy
const D1 = at(1);

describe('sổ cái', () => {
  it('ví mới có 1000 Like và một dòng lịch sử', () => {
    const s = fresh(D1);
    expect(s.bal).toEqual({ like: 1000, dust: 0, flex: 0 });
    expect(s.ledger).toHaveLength(1);
  });

  it('spend kiểm tra số dư, không đủ thì không đổi gì', () => {
    const s = fresh(D1);
    expect(spend(s, 'like', 1001, 'x', D1)).toBeNull();
    expect(s.bal.like).toBe(1000);
    expect(spend(s, 'like', 100, 'pack', D1)?.bal).toBe(900);
    expect(s.ledger.at(-1)).toMatchObject({ cur: 'like', delta: -100, bal: 900, reason: 'pack' });
  });

  it('từ chối số âm / số lẻ', () => {
    const s = fresh(D1);
    expect(() => earn(s, 'like', -5, 'x', D1)).toThrow();
    expect(() => spend(s, 'like', 1.5, 'x', D1)).toThrow();
  });

  it('cắt lịch sử ở LEDGER_MAX, giữ dòng mới nhất', () => {
    const s = fresh(D1);
    for (let i = 0; i < LEDGER_MAX + 20; i++) earn(s, 'dust', 1, 'r' + i, D1);
    expect(s.ledger).toHaveLength(LEDGER_MAX);
    expect(s.ledger.at(-1)!.reason).toBe('r' + (LEDGER_MAX + 19));
  });
});

describe('trận đấu', () => {
  it('thắng đầu ngày +50, có trần Like từ trận, sang ngày mới thì reset', () => {
    const s = fresh(D1);
    expect(recordDuel(s, { won: true, vs: 'bot' }, D1).like).toBe(DUEL.win + DUEL.firstWin);
    for (let i = 0; i < 20; i++) recordDuel(s, { won: true, vs: 'bot' }, D1);
    expect(s.day.duelLike).toBe(DUEL.likeCapPerDay);
    expect(recordDuel(s, { won: true, vs: 'bot' }, D1).like).toBe(0);
    expect(recordDuel(s, { won: false, vs: 'bot' }, at(2)).like).toBe(DUEL.loss);
  });

  it('đầu hàng không nhận gì; thắng bạn quá trần tính như thua', () => {
    const s = fresh(D1);
    expect(recordDuel(s, { won: false, vs: 'bot', surrendered: true }, D1)).toEqual({ like: 0, xp: 0 });
    for (let i = 0; i < DUEL.friendWinsPerDay; i++) recordDuel(s, { won: true, vs: 'friend' }, D1);
    expect(recordDuel(s, { won: true, vs: 'friend' }, D1)).toEqual({ like: DUEL.loss, xp: DUEL.xpLoss });
    expect(s.stats['win:friend']).toBe(DUEL.friendWinsPerDay);
  });
});

describe('nhiệm vụ', () => {
  it('chọn 3 nhiệm vụ ngày tất định, đổi theo ngày', () => {
    const a = fresh(D1), b = fresh(D1);
    roll(a, D1); roll(b, at(1, 23));
    expect(a.daily.slots).toEqual(b.daily.slots);
    expect(a.daily.slots).toHaveLength(3);
    roll(a, at(2));
    expect(a.daily.key).toBe('2026-12-02');
  });

  it('chỉ nhận khi đủ tiến độ, nhận 1 lần', () => {
    const s = fresh(D1);
    roll(s, D1);
    const slot = s.daily.slots[0];
    const def = DAILY_POOL.find((m) => m.id === slot.id)!;
    expect(claimMission(s, slot.id, D1)).toBeNull();
    track(s, def.event, D1, def.goal);
    const before = s.bal.like;
    expect(claimMission(s, slot.id, D1)).toEqual(def.reward);
    expect(s.bal.like).toBe(before + def.reward.like!);
    expect(claimMission(s, slot.id, D1)).toBeNull();
  });

  it('tuần reset vào thứ Hai', () => {
    expect(weekKey(at(6))).toBe('2026-11-30'); // CN 6/12 thuộc tuần bắt đầu 30/11
    expect(weekKey(at(7))).toBe('2026-12-07');
    const s = fresh(D1);
    roll(s, at(6));
    const def = WEEKLY_POOL.find((m) => m.id === s.weekly.slots[0].id)!;
    track(s, def.event, at(6));
    roll(s, at(7));
    expect(s.weekly.slots.every((m) => m.n === 0)).toBe(true);
  });
});

describe('điểm danh', () => {
  it('chuỗi 7 ngày có thưởng thêm, nghỉ 1 ngày thì về 1', () => {
    const s = fresh(D1);
    for (let d = 1; d <= 6; d++) expect(checkIn(s, at(d))!.reward.flex).toBeUndefined();
    const r7 = checkIn(s, at(7))!;
    expect(r7.streak).toBe(7);
    expect(r7.reward).toEqual({ like: LOGIN.daily + 100, flex: 30 });
    expect(checkIn(s, at(7, 22))).toBeNull();
    expect(checkIn(s, at(9))!.streak).toBe(1);
  });
});

describe('Duel Pass', () => {
  it('lên cấp theo XP, nhận mỗi cấp 1 lần, sang mùa thì reset', () => {
    const s = fresh(D1);
    s.pass.xp = PASS.xpPerLevel * 5;
    expect(passLevel(s)).toBe(5);
    expect(claimPass(s, 6, D1)).toBeNull();
    expect(claimPass(s, 5, D1)?.cosmetic).toBe('avatar-sigma');
    expect(s.owned).toContain('avatar-sigma');
    expect(claimPass(s, 5, D1)).toBeNull();
    roll(s, new Date(2027, 0, 5));
    expect(s.pass).toMatchObject({ xp: 0, claimed: [] });
  });
});

describe('cosmetic', () => {
  it('mua bằng Flex, không mua trùng, không mua đồ không bán, trang bị đồ đã có', () => {
    const s = fresh(D1);
    expect(buyCosmetic(s, 'avatar-doge', D1)).toBe(false);
    earn(s, 'flex', 100, 'test', D1);
    expect(buyCosmetic(s, 'avatar-doge', D1)).toBe(true);
    expect(s.bal.flex).toBe(40);
    expect(buyCosmetic(s, 'avatar-doge', D1)).toBe(false);
    expect(buyCosmetic(s, 'avatar-sigma', D1)).toBe(false);
    expect(equip(s, 'avatar-cat')).toBe(false);
    expect(equip(s, 'avatar-doge')).toBe(true);
    expect(s.equipped.avatar).toBe('avatar-doge');
  });
});

describe('thành tựu', () => {
  it('tự phát khi đạt mốc, chỉ 1 lần', () => {
    const s = fresh(D1);
    recordDuel(s, { won: true, vs: 'bot' }, D1);
    expect(s.achievements).toContain('a-first-win');
    const flex = s.bal.flex;
    recordDuel(s, { won: true, vs: 'bot' }, D1);
    expect(s.bal.flex).toBe(flex);
  });
});

describe('xuất / nhập', () => {
  it('khứ hồi giữ nguyên dữ liệu', () => {
    const s = fresh(D1);
    recordDuel(s, { won: true, vs: 'bot' }, D1);
    expect(importSave(exportSave(s))).toEqual(s);
  });

  it('phát hiện sửa tay và file lạ', () => {
    const f = JSON.parse(exportSave(fresh(D1)));
    f.data.bal.like = 99999;
    expect(() => importSave(JSON.stringify(f))).toThrow(/Checksum/);
    expect(() => importSave('{"kind":"khac"}')).toThrow(/không phải/);
    expect(() => importSave('ừ')).toThrow(/JSON/);
  });
});

describe('nối gacha', () => {
  it('chép số dư vào save, ghi chênh lệch vào sổ cái, tính sự kiện', () => {
    const s = fresh(D1);
    const save = { likes: 0, dust: 0 };
    const out = withGachaSave(s, save, 'Mở pack', D1, () => { save.likes -= 100; save.dust += 5; return 'ok'; }, 'pack');
    expect(out).toBe('ok');
    expect(s.bal).toMatchObject({ like: 900, dust: 5 });
    expect(save).toEqual({ likes: 900, dust: 5 });
    expect(s.stats.pack).toBe(1);
  });

  it('hàm gacha từ chối (null) thì không tính sự kiện', () => {
    const s = fresh(D1);
    withGachaSave(s, { likes: 0, dust: 0 }, 'x', D1, () => null, 'pack');
    expect(s.stats.pack).toBeUndefined();
  });
});
