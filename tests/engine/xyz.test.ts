import type { CardDef } from '../../src/cards/schema';
import { canActivate } from '../../src/engine/activate';
import { applyAction } from '../../src/engine/apply';
import { currentAtk } from '../../src/engine/continuous';
import { legalActions } from '../../src/engine/legal';
import { newCard } from '../../src/engine/setup';
import type { Action, GameEvent, GameState, PlayerId } from '../../src/engine/types';
import { xyzOptions } from '../../src/engine/xyz';
import { CARDS } from '../fixtures/cards';
import { scenario, uid } from '../helpers/scenario';

let all: GameEvent[] = [];
let lastEvents: GameEvent[] = [];
const act = (s: GameState, p: PlayerId, a: Action) => {
  const r = applyAction(s, p, a);
  lastEvents = r.events;
  all.push(...r.events);
  return r.state;
};
const pick = (s: GameState, ...choice: number[]) => act(s, s.prompt!.player, { type: 'respond', promptId: s.prompt!.id, choice });
const passAll = (s: GameState) => { while (s.prompt?.kind === 'priority') s = act(s, s.prompt.player, { type: 'pass' }); return s; };
const byId = (s: GameState, id: string) => Object.values(s.cards).filter(c => c.defId === id).map(c => c.uid);

// Lá chỉ dùng trong file này.
const EXTRA: CardDef[] = [
  { id: 'quai-l3', name: 'Quái 3 sao', kind: 'monster', monsterType: 'normal', level: 3, atk: 100, def: 100, tags: [], effects: [] },
  { id: 'quai-l4-x2', name: 'Quái 4 sao tính 2', kind: 'monster', monsterType: 'normal', level: 4, atk: 100, def: 100, tags: [],
    materialCountAs: 2, effects: [] },
  { id: 'bd-xyz', name: 'Xyz Bóng Đá', kind: 'monster', monsterType: 'xyz', rank: 4, atk: 2000, def: 2000, tags: ['bong-da'],
    xyzMaterials: { count: 2 }, effects: [] },
];
const db = [...CARDS, ...EXTRA];

function putToken(s: GameState, p: PlayerId, i: number): number {
  const u = newCard(s, 'token', p, 'mmz', true);
  Object.assign(s.cards[u], { token: true,
    tokenDef: { id: 'token', name: 'Thằng bạn', kind: 'monster', monsterType: 'normal', level: 3, atk: 0, def: 0, tags: [], effects: [] } });
  s.players[p].mmz[i] = u;
  return u;
}

/** Triệu hồi Xyz bằng thủ tục gốc: chọn nguyên liệu, chọn ô nếu được hỏi, rồi bỏ qua mọi priority. */
function xyz(s: GameState, monster: number, mats: number[], zone = 0, method: 'xyz' | 'xyzAlt' = 'xyz') {
  s = act(s, 0, { type: 'extraSummon', uid: monster, method });
  expect(s.prompt).toMatchObject({ kind: 'materials', player: 0 });
  s = pick(s, ...mats);
  if (s.prompt?.kind === 'zone') s = pick(s, zone);
  return s;
}

beforeEach(() => { all = []; lastEvents = []; });

test('hai vo-tri L4 → tong-tai R4: 2 nguyên liệu, xyzSummoned, properlySummoned', () => {
  let s = scenario({ db, p0: { mmz: [{ id: 'vo-tri' }, { id: 'vo-tri' }], extra: ['tong-tai'] } });
  const mats = [uid(s, 0, 'mmz', 0), uid(s, 0, 'mmz', 1)];
  const [tt] = byId(s, 'tong-tai');
  expect(xyzOptions(s, 0)).toEqual([{ monster: tt, method: 'xyz', materialSets: [mats] }]);
  expect(legalActions(s, 0)).toContainEqual({ type: 'extraSummon', uid: tt, method: 'xyz' });

  s = act(s, 0, { type: 'extraSummon', uid: tt, method: 'xyz' });
  expect(s.prompt).toMatchObject({ kind: 'materials', options: mats, min: 2, max: 2 });
  s = pick(s, ...mats);
  // Nguyên liệu rời sân: 5 MMZ + 2 EMZ trống.
  expect(s.prompt).toMatchObject({ kind: 'zone', options: [0, 1, 2, 3, 4, 5, 6] });
  s = pick(s, 2);
  expect(s.players[0].mmz[2]).toBe(tt);
  expect(s.cards[tt]).toMatchObject({ zone: 'mmz', faceUp: true, position: 'atk', properlySummoned: true, overlay: mats });
  expect(mats.map(u => s.cards[u].zone)).toEqual(['overlay', 'overlay']);
  expect(s.players[0].mmz.filter(u => u !== null)).toEqual([tt]);
  expect(s.players[0].specialSummonsThisTurn).toBe(1);
  expect(lastEvents.filter(e => e.type === 'usedAsMaterial').map(e => [e.card, e.materialFor, e.host])).toEqual(mats.map(u => [u, 'xyz', tt]));
  expect(lastEvents.map(e => e.type)).toEqual(expect.arrayContaining(['summoned', 'specialSummoned', 'xyzSummoned']));
  expect(lastEvents.some(e => e.type === 'sentToGrave')).toBe(false);
});

test('dai-dai-di làm nguyên liệu → quái Xyz +500 ATK', () => {
  let s = scenario({ db, p0: { mmz: [{ id: 'dai-dai-di' }, { id: 'vo-tri' }], extra: ['tong-tai'] } });
  const [tt] = byId(s, 'tong-tai');
  s = passAll(xyz(s, tt, [uid(s, 0, 'mmz', 0), uid(s, 0, 'mmz', 1)]));
  expect(s.chain).toEqual([]);
  expect(currentAtk(s, tt)).toBe(2900);
});

test('thang-ban-than làm nguyên liệu → tạo 1 token', () => {
  let s = scenario({ db, p0: { mmz: [{ id: 'thang-ban-than' }, { id: 'quai-l3' }], extra: ['hoi-ae-cot-cheo'] } });
  const [h] = byId(s, 'hoi-ae-cot-cheo');
  s = passAll(xyz(s, h, [uid(s, 0, 'mmz', 0), uid(s, 0, 'mmz', 1)]));
  expect(s.chain).toEqual([]);
  expect(Object.values(s.cards).filter(c => c.token && c.zone === 'mmz')).toHaveLength(1);
});

test('(RF1) token "Thằng bạn" L3 + thang-ban-than L3 → không có trong xyzOptions, không có trong legalActions', () => {
  const s = scenario({ db, p0: { mmz: [{ id: 'thang-ban-than' }], extra: ['hoi-ae-cot-cheo'] } });
  putToken(s, 0, 1);
  expect(xyzOptions(s, 0)).toEqual([]);
  expect(legalActions(s, 0).some(a => a.type === 'extraSummon')).toBe(false);
});

test('ck10 (L2, tính là 2) không dùng cho R4; quái L4 materialCountAs 2 một mình đủ cho tong-tai', () => {
  const ck = scenario({ db, p0: { mmz: [{ id: 'ck10' }], extra: ['tong-tai'] } });
  expect(xyzOptions(ck, 0)).toEqual([]);
  const x2 = scenario({ db, p0: { mmz: [{ id: 'quai-l4-x2' }, { id: 'vo-tri' }], extra: ['tong-tai'] } });
  const [tt] = byId(x2, 'tong-tai');
  // Lá tính 2 lớn hơn phần còn thiếu (1) thì không dùng: không có tổ hợp [x2, vo-tri].
  expect(xyzOptions(x2, 0)).toEqual([{ monster: tt, method: 'xyz', materialSets: [[uid(x2, 0, 'mmz', 0)]] }]);
});

test('quái Xyz (không có sao) không làm nguyên liệu Xyz thường', () => {
  const s = scenario({ db, p0: { mmz: [{ id: 'dong-nhu-kien' }, { id: 'vo-tri' }], extra: ['tong-tai'] } });
  expect(xyzOptions(s, 0)).toEqual([]);
});

test('(RF4) dong-nhu-kien tháo 1 nguyên liệu (chọn) để phá 1 lá: detached; hết nguyên liệu thì canActivate false', () => {
  let s = scenario({ db, p0: { mmz: [{ id: 'dong-nhu-kien', overlay: ['vo-tri', 'ck10'] }], deck: ['vo-tri'] },
    p1: { mmz: [{ id: 'vo-tri' }, { id: 'vo-tri' }] } });
  const d = uid(s, 0, 'mmz', 0);
  const [m1, m2] = s.cards[d].overlay;
  const [o1, o2] = [uid(s, 1, 'mmz', 0), uid(s, 1, 'mmz', 1)];
  expect(canActivate(s, 0, d, 1)).toBe(true);
  s = act(s, 0, { type: 'activate', uid: d, effectIndex: 1 });
  // 2 nguyên liệu, cần tháo 1: hỏi chọn.
  expect(s.prompt).toMatchObject({ kind: 'cost', player: 0, options: [m1, m2], min: 1, max: 1 });
  s = pick(s, m2);
  expect(lastEvents).toContainEqual(expect.objectContaining({ type: 'detached', card: m2, host: d }));
  expect(s.cards[d].overlay).toEqual([m1]);
  expect(s.cards[m2].zone).toBe('gy');
  s = pick(s, o1);
  s = passAll(s);
  expect(s.cards[o1].zone).toBe('gy');

  // Còn đúng 1 nguyên liệu: không hỏi, tháo luôn.
  s = act(s, 0, { type: 'activate', uid: d, effectIndex: 1 });
  expect(lastEvents).toContainEqual(expect.objectContaining({ type: 'detached', card: m1, host: d }));
  expect(s.prompt).toMatchObject({ kind: 'target' });
  s = passAll(pick(s, o2));
  expect(s.cards[d].overlay).toEqual([]);
  expect(canActivate(s, 0, d, 1)).toBe(false);
  expect(legalActions(s, 0)).not.toContainEqual({ type: 'activate', uid: d, effectIndex: 1 });
});

test('hoi-ae-cot-cheo tháo 1 → tạo 2 token', () => {
  let s = scenario({ db, p0: { mmz: [{ id: 'hoi-ae-cot-cheo', overlay: ['quai-l3'] }] } });
  const h = uid(s, 0, 'mmz', 0);
  s = passAll(act(s, 0, { type: 'activate', uid: h, effectIndex: 0 }));
  expect(s.cards[h].overlay).toEqual([]);
  expect(Object.values(s.cards).filter(c => c.token && c.zone === 'mmz')).toHaveLength(2);
});

test('bd-e5 xyzAlt chồng lên Xyz Bóng Đá có 1 nguyên liệu → 2 nguyên liệu, đúng ô cũ', () => {
  let s = scenario({ db, p0: { mmz: [null, null, { id: 'bd-xyz', overlay: ['vo-tri'] }], extra: ['bd-e5'] } });
  const old = uid(s, 0, 'mmz', 2);
  const [inner] = s.cards[old].overlay;
  const [e5] = byId(s, 'bd-e5');
  expect(xyzOptions(s, 0)).toEqual([{ monster: e5, method: 'xyzAlt', materialSets: [[old]] }]);
  expect(legalActions(s, 0)).toContainEqual({ type: 'extraSummon', uid: e5, method: 'xyzAlt' });
  s = xyz(s, e5, [old], 0, 'xyzAlt');
  expect(s.players[0].mmz[2]).toBe(e5);
  expect(s.cards[e5]).toMatchObject({ zone: 'mmz', properlySummoned: true });
  expect(s.cards[e5].overlay).toEqual([old, inner]);
  expect(s.cards[old].zone).toBe('overlay');
  expect(lastEvents.map(e => e.type)).toContain('xyzSummoned');
});

test('xyzAlt không được chồng lên Xyz đứng ở MMZ bị khong-ai-hoi khoá; ô không khoá thì vẫn được', () => {
  const s = scenario({ db, turnPlayer: 1, p0: { emz: [{ id: 'khong-ai-hoi' }] },
    p1: { mmz: [null, null, { id: 'bd-xyz', overlay: ['vo-tri'] }, { id: 'bd-xyz', overlay: ['vo-tri'] }], extra: ['bd-e5'] } });
  const [e5] = byId(s, 'bd-e5');
  expect(xyzOptions(s, 1)).toEqual([{ monster: e5, method: 'xyzAlt', materialSets: [[uid(s, 1, 'mmz', 3)]] }]);
});

test('bị y-kien-hay vô hiệu → quái Xyz vào mộ, nguyên liệu vào mộ', () => {
  let s = scenario({ db, p0: { mmz: [{ id: 'vo-tri' }, { id: 'vo-tri' }], extra: ['tong-tai'] },
    p1: { stz: [{ id: 'y-kien-hay', set: true, setTurn: 0 }] } });
  const mats = [uid(s, 0, 'mmz', 0), uid(s, 0, 'mmz', 1)];
  const [tt] = byId(s, 'tong-tai');
  s = xyz(s, tt, mats, 0);
  expect(s.prompt).toMatchObject({ kind: 'priority', player: 1 });
  expect(s.pendingSummon?.uid).toBe(tt);
  s = act(s, 1, { type: 'activate', uid: uid(s, 1, 'stz', 0), effectIndex: 0 });
  s = passAll(s);
  expect(s.cards[tt].zone).toBe('gy');
  expect(s.cards[tt].properlySummoned).toBe(false);
  expect(mats.map(u => s.cards[u].zone)).toEqual(['gy', 'gy']);
  expect(all.some(e => e.type === 'xyzSummoned')).toBe(false);
  expect(s.pendingSummon).toBeNull();
});

test('(fuzz seed 10) token đổi thế không ném lỗi: log lấy tên từ tokenDef', () => {
  let s = scenario({ db, turn: 3, p0: {} });
  const tok = putToken(s, 0, 0);
  s = act(s, 0, { type: 'changePosition', uid: tok });
  expect(s.cards[tok].position).toBe('def');
  expect(s.log.at(-1)).toContain('Thằng bạn');
});
