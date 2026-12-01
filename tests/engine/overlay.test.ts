import { canActivate } from '../../src/engine/activate';
import { currentAtk } from '../../src/engine/continuous';
import { runAction, type EffectCtx } from '../../src/engine/effects/actions';
import { candidates } from '../../src/engine/effects/filter';
import { attach, detach, levelOf } from '../../src/engine/overlay';
import { viewFor } from '../../src/engine/view';
import { scenario, uid } from '../helpers/scenario';

const ctx = (source: number, over: Partial<EffectCtx> = {}): EffectCtx => ({ source, controller: 0, targets: [], targetSeqs: [], ...over });

test('attach 2 lá vào Đông như kiến: overlay 2 lá, zone overlay, ATK 2800', () => {
  const s = scenario({ p0: { mmz: [{ id: 'dong-nhu-kien' }, { id: 'thu-hai' }], hand: ['chan-zn'] } });
  const x = uid(s, 0, 'mmz', 0), m1 = uid(s, 0, 'mmz', 1), m2 = uid(s, 0, 'hand', 0);
  const ev = attach(s, x, [m1, m2]);
  expect(s.cards[x].overlay).toEqual([m1, m2]);
  expect([s.cards[m1].zone, s.cards[m2].zone]).toEqual(['overlay', 'overlay']);
  expect(s.players[0].mmz[1]).toBeNull();
  expect(s.players[0].hand).toEqual([]);
  expect(ev.some(e => e.type === 'leftField' && e.card === m1)).toBe(true);
  expect(currentAtk(s, x)).toBe(2800);
});

test('attach một quái Xyz có nguyên liệu: nguyên liệu của nó chuyển theo', () => {
  const s = scenario({ p0: { mmz: [{ id: 'bd-e5' }, { id: 'tong-tai', overlay: ['thu-hai', 'thu-hai'] }] } });
  const x = uid(s, 0, 'mmz', 0), old = uid(s, 0, 'mmz', 1);
  const [a, b] = s.cards[old].overlay;
  attach(s, x, [old]);
  expect(s.cards[x].overlay).toEqual([old, a, b]);
  expect(s.cards[old].overlay).toEqual([]);
  expect([old, a, b].map(u => s.cards[u].zone)).toEqual(['overlay', 'overlay', 'overlay']);
  expect(s.players[0].gy).toEqual([]);
});

test('detachMaterial 1: 1 lá vào mộ, event detached, ATK còn 2500', () => {
  const s = scenario({ p0: { mmz: [{ id: 'dong-nhu-kien', overlay: ['thu-hai', 'chan-zn'] }] } });
  const x = uid(s, 0, 'mmz', 0);
  const [m1, m2] = s.cards[x].overlay;
  const ev = runAction(s, ctx(x, { isCost: true }), { type: 'detachMaterial', count: 1 });
  expect(s.cards[x].overlay).toEqual([m2]);
  expect(s.players[0].gy).toEqual([m1]);
  expect(ev).toContainEqual(expect.objectContaining({ type: 'detached', card: m1, host: x }));
  expect(ev).toContainEqual(expect.objectContaining({ type: 'sentToGrave', card: m1, from: 'overlay' }));
  expect(currentAtk(s, x)).toBe(2500);
});

test('detach trực tiếp bỏ qua lá không nằm dưới quái Xyz', () => {
  const s = scenario({ p0: { mmz: [{ id: 'dong-nhu-kien', overlay: ['thu-hai'] }, { id: 'chan-zn' }] } });
  const x = uid(s, 0, 'mmz', 0), other = uid(s, 0, 'mmz', 1);
  expect(detach(s, x, [other])).toEqual([]);
  expect(s.cards[other].zone).toBe('mmz');
});

test('bounce Đông như kiến có 2 nguyên liệu: về Extra Deck, 2 lá vào mộ, không lá nào còn ở overlay', () => {
  const s = scenario({ p0: { mmz: [{ id: 'dong-nhu-kien', overlay: ['thu-hai', 'chan-zn'] }] } });
  const x = uid(s, 0, 'mmz', 0);
  const mats = [...s.cards[x].overlay];
  const ev = runAction(s, ctx(x, { targets: [x], targetSeqs: [s.cards[x].moveSeq] }), { type: 'bounce' });
  expect(s.cards[x].zone).toBe('extra');
  expect(s.cards[x].overlay).toEqual([]);
  expect(s.players[0].gy).toEqual(mats);
  expect(Object.values(s.cards).filter(c => c.zone === 'overlay')).toEqual([]);
  expect(ev.filter(e => e.type === 'sentToGrave').map(e => e.card)).toEqual(mats);
});

test('quái Xyz không có sao; filter mặc định không chọn lá trong overlay', () => {
  const s = scenario({ p0: { mmz: [{ id: 'dong-nhu-kien', overlay: ['thu-hai'] }, { id: 'chan-zn' }] } });
  const x = uid(s, 0, 'mmz', 0), m = s.cards[x].overlay[0], tuner = uid(s, 0, 'mmz', 1);
  expect(levelOf(s.db['dong-nhu-kien'])).toBeNull();
  expect(levelOf(s.db['thu-hai'])).toBe(4);
  expect(candidates(s, 0, { levelMax: 4 })).not.toContain(x);
  expect(candidates(s, 0, { levelMin: 1 })).not.toContain(x);
  expect(candidates(s, 0, { levelMax: 4, zone: 'mmz' })).toEqual([tuner]);
  expect(candidates(s, 0, {})).not.toContain(m);
  expect(candidates(s, 0, { kind: 'monster' })).not.toContain(m);
  expect(candidates(s, 0, { zone: 'overlay' })).toEqual([m]);
});

test('viewFor của đối thủ thấy số lượng và mặt ngửa của nguyên liệu', () => {
  const s = scenario({ p0: { mmz: [{ id: 'dong-nhu-kien', overlay: ['thu-hai', 'chan-zn'] }] } });
  const x = uid(s, 0, 'mmz', 0);
  const v = viewFor(s, 1);
  const host = v.cards[x];
  expect('overlay' in host && host.overlay).toHaveLength(2);
  const mats = s.cards[x].overlay.map(u => v.cards[u]);
  expect(mats.map(c => 'defId' in c && c.defId)).toEqual(['thu-hai', 'chan-zn']);
  expect(mats.every(c => 'faceUp' in c && c.faceUp)).toBe(true);
});

test('cost detachMaterial: không đủ nguyên liệu thì không kích hoạt được', () => {
  const s = scenario({ p0: { mmz: [{ id: 'dong-nhu-kien' }, { id: 'dong-nhu-kien', overlay: ['thu-hai'] }] }, p1: { mmz: [{ id: 'thu-hai' }] } });
  expect(canActivate(s, 0, uid(s, 0, 'mmz', 0), 1)).toBe(false);
  expect(canActivate(s, 0, uid(s, 0, 'mmz', 1), 1)).toBe(true);
});

test('quái đối thủ úp: nguyên liệu của nó cũng ẩn', () => {
  const s = scenario({ p0: { mmz: [{ id: 'dong-nhu-kien', faceDown: true, overlay: ['thu-hai'] }] } });
  const m = s.cards[uid(s, 0, 'mmz', 0)].overlay[0];
  expect(viewFor(s, 1).cards[m]).toEqual({ uid: m, hidden: true });
  expect(viewFor(s, 0).cards[m]).toMatchObject({ defId: 'thu-hai' });
});
