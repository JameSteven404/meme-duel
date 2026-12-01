import { validateCard } from '../../src/cards/validate';
import { CARDS } from '../fixtures/cards';

const errorsOf = (c: unknown): string[] => {
  const r = validateCard(c);
  return r.ok ? [] : r.errors;
};

const monster = { id: 'x', name: 'X', kind: 'monster', monsterType: 'normal', level: 4, atk: 1000, def: 1000, tags: [], effects: [] };
const spell = { id: 'y', name: 'Y', kind: 'spell', subtype: 'normal', tags: [], effects: [{ type: 'activate', actions: [{ type: 'draw', amount: 1 }] }] };

describe('validateCard', () => {
  it.each(CARDS.map((c) => [c.id, c] as const))('chấp nhận lá fixture %s', (_id, c) => {
    expect(validateCard(c)).toEqual({ ok: true, card: c });
  });

  it('fixture có đủ các lá brief yêu cầu và id không trùng', () => {
    const ids = CARDS.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ['vo-tri', 'hoi-gi-noi-nay', 'oi-doi-oi', 'bao-thu', 'toang-roi', 'thi', 'mat-cuoi', 'khum-quan-tam', 'chan-luon',
      'seen-khong-rep', 'ai-hoi-trap', 'ai-muon', 'et-o-et', 'khau-nghiep', 'tuyet-doi-dien-anh', 'dinh-noc', 'block', 'group-anti-fan',
      'luong-ve', 'cuoi-trong-dau-kho', 'doi-trang-thay-den', 'to-be-continued', 'phong-an-dau', 'phong-an-tay-phai', 'phong-an-tay-trai',
      'phong-an-chan-phai', 'phong-an-chan-trai', 'test-flip', 'ight-imma-head-out', 'test-cost-spell', 'y-kien-hay'])
      expect(ids).toContain(id);
  });

  it('chấp nhận lá tối thiểu hợp lệ', () => {
    expect(validateCard(monster).ok).toBe(true);
    expect(validateCard(spell).ok).toBe(true);
  });

  it('từ chối quái thiếu level', () => {
    const { level: _drop, ...noLevel } = monster;
    expect(errorsOf(noLevel).some((e) => e.startsWith('level'))).toBe(true);
  });

  it('từ chối hiệu ứng có type lạ', () => {
    const bad = { ...spell, effects: [{ type: 'teleport' }] };
    expect(errorsOf(bad).some((e) => e.startsWith('effects[0].type'))).toBe(true);
  });

  it('từ chối lá phép có atk', () => {
    expect(errorsOf({ ...spell, atk: 1000 }).some((e) => e.startsWith('atk'))).toBe(true);
  });

  it('từ chối action lạ, static lạ, event lạ và đầu vào không phải object', () => {
    const e1 = errorsOf({ ...spell, effects: [{ type: 'activate', actions: [{ type: 'explode' }] }] });
    expect(e1.some((e) => e.startsWith('effects[0].actions[0].type'))).toBe(true);
    const e2 = errorsOf({ ...monster, effects: [{ type: 'continuous', static: ['flying'] }] });
    expect(e2.some((e) => e.startsWith('effects[0].static[0]'))).toBe(true);
    const e3 = errorsOf({ ...monster, effects: [{ type: 'trigger', when: { event: 'sneezed' } }] });
    expect(e3.some((e) => e.startsWith('effects[0].when.event'))).toBe(true);
    expect(validateCard(null).ok).toBe(false);
    expect(errorsOf({ ...spell, subtype: 'counter' }).some((e) => e.startsWith('subtype'))).toBe(true);
  });

  it('Phép/Bẫy phải có hiệu ứng activate (Phép Sân/Duy trì cũng vậy)', () => {
    const field = { ...spell, subtype: 'field', effects: [{ type: 'continuous', modifiers: [{ stat: 'atk', amount: 100, filter: { side: 'any', zone: 'mmz', kind: 'monster' } }] }] };
    expect(errorsOf(field)).toContain('effects: lá phép/bẫy cần một hiệu ứng activate');
    expect(validateCard({ ...field, effects: [{ type: 'activate' }, ...field.effects] }).ok).toBe(true);
  });

  it('sự kiện summoning (vô hiệu triệu hồi) chỉ cho Tốc độ 3, và Ý kiến hay dùng nó', () => {
    const trap = { id: 't', name: 'T', kind: 'trap', subtype: 'counter', tags: [],
      effects: [{ type: 'activate', speed: 2, when: { event: 'summoning' }, actions: [{ type: 'negate', target: { select: 'eventCard' } }] }] };
    expect(errorsOf(trap).some((e) => e.startsWith('effects[0].speed'))).toBe(true);
    expect(validateCard({ ...trap, effects: [{ ...trap.effects[0], speed: 3 }] }).ok).toBe(true);
    const yKien = CARDS.find((c) => c.id === 'y-kien-hay')!;
    expect(yKien.effects[0].when?.event).toBe('summoning');
  });

  it('Dung hợp/Nghi lễ: fusion cần fusionMaterials, ritual cần ritualSpell, fusionMaterials chỉ cho fusion', () => {
    expect(errorsOf({ ...monster, monsterType: 'fusion' }).some((e) => e.startsWith('fusionMaterials'))).toBe(true);
    expect(errorsOf({ ...monster, monsterType: 'ritual' }).some((e) => e.startsWith('ritualSpell'))).toBe(true);
    expect(errorsOf({ ...monster, fusionMaterials: [{ id: 'thi' }] }).some((e) => e.startsWith('fusionMaterials'))).toBe(true);
    expect(errorsOf({ ...monster, monsterType: 'fusion', fusionMaterials: [{}] }).some((e) => e.startsWith('fusionMaterials[0]'))).toBe(true);
    expect(validateCard({ ...monster, monsterType: 'fusion', fusionMaterials: [{ id: 'thi' }, { filter: { tag: 'ca-khia' }, count: 2 }] }).ok).toBe(true);
    expect(validateCard({ ...monster, monsterType: 'ritual', ritualSpell: 'le-cung-deadline' }).ok).toBe(true);
    const ritualSpell = { ...spell, subtype: 'ritual', effects: [{ type: 'activate', actions: [{ type: 'ritualSummon', ritual: {} }] }] };
    expect(errorsOf(ritualSpell).some((e) => e.includes('ritual.levelMode'))).toBe(true);
  });
});

describe('validateCard: Synchro/Xyz', () => {
  const synchro = { ...monster, monsterType: 'synchro', level: 6, synchroMaterials: {} };
  const xyz = { id: 'z', name: 'Z', kind: 'monster', monsterType: 'xyz', rank: 4, atk: 2000, def: 2000, tags: [], effects: [],
    xyzMaterials: { count: 2 } };

  it('chấp nhận Synchro/Xyz tối thiểu hợp lệ', () => {
    expect(errorsOf(synchro)).toEqual([]);
    expect(errorsOf(xyz)).toEqual([]);
  });

  it('từ chối Synchro thiếu synchroMaterials hoặc level', () => {
    const { synchroMaterials: _m, ...noMats } = synchro;
    expect(errorsOf(noMats).some((e) => e.startsWith('synchroMaterials'))).toBe(true);
    const { level: _l, ...noLevel } = synchro;
    expect(errorsOf(noLevel).some((e) => e.startsWith('level'))).toBe(true);
  });

  it('từ chối Xyz có level, thiếu rank hoặc thiếu xyzMaterials', () => {
    expect(errorsOf({ ...xyz, level: 4 }).some((e) => e.startsWith('level'))).toBe(true);
    const { rank: _r, ...noRank } = xyz;
    expect(errorsOf(noRank).some((e) => e.startsWith('rank'))).toBe(true);
    const { xyzMaterials: _m, ...noMats } = xyz;
    expect(errorsOf(noMats).some((e) => e.startsWith('xyzMaterials'))).toBe(true);
    expect(errorsOf({ ...xyz, xyzMaterials: { count: 0 } }).some((e) => e.startsWith('xyzMaterials.count'))).toBe(true);
  });

  it('từ chối rank ở lá không phải Xyz, và nguyên liệu sai loại quái', () => {
    expect(errorsOf({ ...monster, rank: 4 }).some((e) => e.startsWith('rank'))).toBe(true);
    expect(errorsOf({ ...monster, synchroMaterials: {} }).some((e) => e.startsWith('synchroMaterials'))).toBe(true);
    expect(errorsOf({ ...monster, xyzMaterials: { count: 2 } }).some((e) => e.startsWith('xyzMaterials'))).toBe(true);
    expect(errorsOf({ ...monster, materialCountAs: 0 }).some((e) => e.startsWith('materialCountAs'))).toBe(true);
  });

  it('chấp nhận vùng overlay, action/event mới và amount overlayCount', () => {
    const fx = [
      { type: 'ignition', cost: [{ type: 'detachMaterial', count: 1 }], actions: [{ type: 'attachMaterial', target: { select: 'chosen', filter: { zone: 'overlay' } } }] },
      { type: 'trigger', when: { event: 'usedAsMaterial', card: 'self', materialFor: 'xyz' }, actions: [{ type: 'changeStat', stat: 'atk', amount: 500, target: { select: 'summonedWithMaterial' } }] },
      { type: 'continuous', modifiers: [{ stat: 'atk', amount: { per: 'overlayCount', value: 300 }, filter: { self: true } }] },
    ];
    expect(errorsOf({ ...xyz, effects: fx })).toEqual([]);
    const bad = { ...xyz, effects: [{ type: 'trigger', when: { event: 'usedAsMaterial', materialFor: 'pendulum' } }] };
    expect(errorsOf(bad).some((e) => e.startsWith('effects[0].when.materialFor'))).toBe(true);
  });

  it('fixture có đủ các lá Synchro/Xyz của kế hoạch 3', () => {
    const ids = CARDS.map((c) => c.id);
    for (const id of ['toang-toan-tap', 'on-ma', 'dong-nhu-kien', 'hoi-ae-cot-cheo', 'tong-tai', 'dai-dai-di', 'thang-ban-than', 'ck10',
      'bd-e5', 'toang-roi', 'chan-zn', 'mat-cuoi', 'vo-tri', 'thu-hai', 'y-kien-hay'])
      expect(ids).toContain(id);
  });
});

describe('validateCard: Pendulum/Link', () => {
  const link = { id: 'l', name: 'L', kind: 'monster', monsterType: 'link', linkRating: 2, linkArrows: ['bottomLeft', 'bottomRight'],
    atk: 1500, tags: [], effects: [], linkMaterials: { min: 2, max: 2 } };
  const pend = { ...monster, monsterType: 'effect', pendulum: true, pendulumScale: 4,
    pendulumEffects: [{ type: 'ignition', oncePerTurn: true, actions: [{ type: 'draw', amount: 1 }] }] };

  it('chấp nhận Link và Pendulum tối thiểu hợp lệ', () => {
    expect(errorsOf(link)).toEqual([]);
    expect(errorsOf(pend)).toEqual([]);
  });

  it('từ chối Link có def, level hoặc rank', () => {
    expect(errorsOf({ ...link, def: 1000 }).some((e) => e.startsWith('def'))).toBe(true);
    expect(errorsOf({ ...link, level: 2 }).some((e) => e.startsWith('level'))).toBe(true);
    expect(errorsOf({ ...link, rank: 2 }).some((e) => e.startsWith('rank'))).toBe(true);
  });

  it('từ chối Link có số mũi tên khác linkRating, mũi tên trùng/lạ, rating ngoài 1–6, thiếu linkMaterials', () => {
    expect(errorsOf({ ...link, linkRating: 3 }).some((e) => e.startsWith('linkArrows'))).toBe(true);
    expect(errorsOf({ ...link, linkArrows: ['top', 'top'] }).some((e) => e.startsWith('linkArrows'))).toBe(true);
    expect(errorsOf({ ...link, linkArrows: ['top', 'up'] }).some((e) => e.startsWith('linkArrows'))).toBe(true);
    expect(errorsOf({ ...link, linkRating: 7 }).some((e) => e.startsWith('linkRating'))).toBe(true);
    const { linkMaterials: _m, ...noMats } = link;
    expect(errorsOf(noMats).some((e) => e.startsWith('linkMaterials'))).toBe(true);
    expect(errorsOf({ ...link, linkMaterials: { min: 0 } }).some((e) => e.startsWith('linkMaterials.min'))).toBe(true);
    expect(errorsOf({ ...link, linkMaterials: { min: 2, filter: { monsterType: 'pendulum' } } })
      .some((e) => e.startsWith('linkMaterials.filter.monsterType'))).toBe(true);
  });

  it('từ chối linkRating/linkArrows ở lá không phải Link', () => {
    expect(errorsOf({ ...monster, linkRating: 1 }).some((e) => e.startsWith('linkRating'))).toBe(true);
    expect(errorsOf({ ...monster, linkArrows: ['top'] }).some((e) => e.startsWith('linkArrows'))).toBe(true);
  });

  it('từ chối pendulumScale/pendulumEffects khi thiếu pendulum: true, và Pendulum thiếu scale', () => {
    const { pendulum: _p, ...noFlag } = pend;
    expect(errorsOf(noFlag).some((e) => e.startsWith('pendulumScale'))).toBe(true);
    expect(errorsOf(noFlag).some((e) => e.startsWith('pendulumEffects'))).toBe(true);
    const { pendulumScale: _s, ...noScale } = pend;
    expect(errorsOf(noScale).some((e) => e.startsWith('pendulumScale'))).toBe(true);
    expect(errorsOf({ ...pend, pendulumScale: 14 }).some((e) => e.startsWith('pendulumScale'))).toBe(true);
    expect(errorsOf({ ...pend, pendulumEffects: [{ type: 'teleport' }] }).some((e) => e.startsWith('pendulumEffects[0].type'))).toBe(true);
  });

  it('fixture có đủ các lá Pendulum/Link của kế hoạch 4', () => {
    const ids = CARDS.map((c) => c.id);
    for (const id of ['quay-xe', 'toi-cong-chuyen', 'chon-sai-nen-van-minh', 'toi-biet', 'mission-failed', '6-7', 'seen-9-gio',
      'rep-tin-nhan', 'khong-ai-hoi', 'hoi-dong', 'cu-lua', 'ban-be-xa-giao', 'link-top', 'san-khau', 'ai-hoi-q', 'synchro-l7',
      'vo-tri', 'y-kien-hay', 'ai-hoi-trap', 'chan-zn'])
      expect(ids).toContain(id);
  });
});
