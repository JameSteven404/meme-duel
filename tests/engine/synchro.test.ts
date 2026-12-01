import type { CardDef } from '../../src/cards/schema';
import { applyAction, IllegalActionError } from '../../src/engine/apply';
import { candidates } from '../../src/engine/effects/filter';
import { legalActions } from '../../src/engine/legal';
import { newCard } from '../../src/engine/setup';
import { synchroOptions } from '../../src/engine/synchro';
import type { Action, GameEvent, GameState, PlayerId } from '../../src/engine/types';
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
/** Bỏ qua mọi priority cho tới khi trạng thái mở hoặc có prompt khác. */
const passAll = (s: GameState) => { while (s.prompt?.kind === 'priority') s = act(s, s.prompt.player, { type: 'pass' }); return s; };
const byId = (s: GameState, id: string) => Object.values(s.cards).filter(c => c.defId === id).map(c => c.uid);

// Lá chỉ dùng trong file này.
const EXTRA: CardDef[] = [
  { id: 'quai-l1', name: 'Quái 1 sao', kind: 'monster', monsterType: 'normal', level: 1, atk: 100, def: 100, tags: [], effects: [] },
  { id: 'mat-trigger', name: 'Nguyên liệu có trigger', kind: 'monster', monsterType: 'effect', level: 4, atk: 1000, def: 1000, tags: [],
    effects: [{ type: 'trigger', timing: 'when', when: { event: 'usedAsMaterial', card: 'self' },
      actions: [{ type: 'draw', amount: 1, side: 'self' }] }] },
  { id: 'mat-opt', name: 'Nguyên liệu có trigger tuỳ chọn', kind: 'monster', monsterType: 'effect', level: 3, atk: 1000, def: 1000, tags: [],
    effects: [{ type: 'trigger', timing: 'when', optional: true, when: { event: 'usedAsMaterial', card: 'self' },
      actions: [{ type: 'draw', amount: 1, side: 'self' }] }] },
  // Như on-ma nhưng không đòi tag ở quái không phải Tuner.
  { id: 'on-ma-any', name: 'Ổn mà (bất kỳ)', kind: 'monster', monsterType: 'synchro', level: 4, atk: 1800, def: 1500, tags: [],
    synchroMaterials: { nonTunerMax: 1 }, effects: [] },
  // Synchro có trigger "when" tuỳ chọn khi bị phá (lỡ thời điểm nếu việc phá không phải bước cuối).
  { id: 'on-ma-destroyed', name: 'Ổn mà (bị phá)', kind: 'monster', monsterType: 'synchro', level: 2, atk: 1800, def: 1500, tags: [],
    synchroMaterials: { nonTunerMax: 1 },
    effects: [{ type: 'trigger', timing: 'when', optional: true, when: { event: 'destroyed', card: 'self' },
      actions: [{ type: 'draw', amount: 1, side: 'self' }] }] },
];
const db = [...CARDS, ...EXTRA];

function putToken(s: GameState, p: PlayerId, i: number): number {
  const u = newCard(s, 'token', p, 'mmz', true);
  Object.assign(s.cards[u], { token: true,
    tokenDef: { id: 'token', name: 'Thằng bạn', kind: 'monster', monsterType: 'normal', level: 3, atk: 0, def: 0, tags: [], effects: [] } });
  s.players[p].mmz[i] = u;
  return u;
}

beforeEach(() => { all = []; lastEvents = []; });

test('chan-zn (Tuner L3) + thu-hai (L4) + quai-l1 → toang-toan-tap: synchroSummoned, properlySummoned, trigger hồi sinh 1 quái Toang', () => {
  let s = scenario({ db, p0: { mmz: [{ id: 'chan-zn' }, { id: 'thu-hai' }, { id: 'quai-l1' }], extra: ['toang-toan-tap'], deck: ['vo-tri'] } });
  const [chan, thu, l1] = [uid(s, 0, 'mmz', 0), uid(s, 0, 'mmz', 1), uid(s, 0, 'mmz', 2)];
  const [ttt] = byId(s, 'toang-toan-tap');
  expect(synchroOptions(s, 0)).toEqual([{ monster: ttt, materialSets: [[chan, thu, l1]] }]);
  expect(legalActions(s, 0)).toContainEqual({ type: 'extraSummon', uid: ttt, method: 'synchro' });

  s = act(s, 0, { type: 'extraSummon', uid: ttt, method: 'synchro' });
  expect(s.prompt).toMatchObject({ kind: 'materials', player: 0, options: [chan, thu, l1].sort((a, b) => a - b), min: 3, max: 3 });
  s = pick(s, thu, l1, chan);
  expect(s.players[0].gy).toEqual(expect.arrayContaining([chan, thu, l1]));
  // Nguyên liệu rời sân: 5 MMZ + 2 EMZ trống.
  expect(s.prompt).toMatchObject({ kind: 'zone', options: [0, 1, 2, 3, 4, 5, 6] });
  s = pick(s, 5);
  expect(s.emz[0]).toBe(ttt);
  expect(s.cards[ttt]).toMatchObject({ zone: 'emz', faceUp: true, position: 'atk', properlySummoned: true, summonedTurn: 1 });
  expect(s.players[0].specialSummonsThisTurn).toBe(1);
  expect(lastEvents.filter(e => e.type === 'sentToGrave').map(e => e.reason)).toEqual(['material', 'material', 'material']);
  expect(lastEvents.filter(e => e.type === 'usedAsMaterial').map(e => [e.card, e.materialFor, e.host]))
    .toEqual([thu, l1, chan].map(u => [u, 'synchro', ttt]));
  expect(lastEvents.map(e => e.type)).toEqual(expect.arrayContaining(['summoned', 'specialSummoned', 'synchroSummoned']));

  // Trigger hồi sinh: chọn 1 quái Toang trong mộ (chan-zn hoặc thu-hai).
  expect(s.prompt).toMatchObject({ kind: 'target', player: 0, options: expect.arrayContaining([chan, thu]) });
  s = passAll(pick(s, chan));
  expect(s.cards[chan].zone).toBe('mmz');
  expect(s.chain).toEqual([]);
});

test('tổng sao 7 hoặc 9 → không có trong synchroOptions', () => {
  const s7 = scenario({ db, p0: { mmz: [{ id: 'chan-zn' }, { id: 'thu-hai' }], extra: ['toang-toan-tap'] } });
  expect(synchroOptions(s7, 0)).toEqual([]);
  // 3 + 4 + 2 = 9, không tập con nào bằng 8.
  const s9 = scenario({ db, p0: { mmz: [{ id: 'chan-zn' }, { id: 'thu-hai' }, { id: 'ck10' }], extra: ['toang-toan-tap'] } });
  expect(synchroOptions(s9, 0)).toEqual([]);
  expect(legalActions(s9, 0).some(a => a.type === 'extraSummon')).toBe(false);
});

test('2 Tuner, không có quái không phải Tuner → không hợp lệ', () => {
  const s = scenario({ db, p0: { mmz: [{ id: 'chan-zn' }, { id: 'mat-cuoi' }], extra: ['on-ma-any'] } });
  expect(synchroOptions(s, 0)).toEqual([]);
});

test('(RF5) quái úp mặt hoặc quái Xyz (không có sao) không làm được nguyên liệu Synchro', () => {
  const down = scenario({ db, p0: { mmz: [{ id: 'chan-zn' }, { id: 'thu-hai' }, { id: 'quai-l1', faceDown: true }], extra: ['toang-toan-tap'] } });
  expect(synchroOptions(down, 0)).toEqual([]);
  // Hạng 4 không phải sao 4: chan-zn 3 + dong-nhu-kien "4" + quai-l1 1 không thành 8.
  const xyz = scenario({ db, p0: { mmz: [{ id: 'chan-zn' }, { id: 'dong-nhu-kien' }, { id: 'quai-l1' }], extra: ['toang-toan-tap'] } });
  expect(synchroOptions(xyz, 0)).toEqual([]);
});

test('token "Thằng bạn" L3 + Tuner L1: hợp lệ cho Synchro L4 không đòi tag; không hợp lệ cho on-ma (đòi tag mat-cuoi)', () => {
  const s = scenario({ db, p0: { mmz: [{ id: 'mat-cuoi' }], extra: ['on-ma', 'on-ma-any'] } });
  const tok = putToken(s, 0, 1);
  const mat = uid(s, 0, 'mmz', 0);
  const [anyMon] = byId(s, 'on-ma-any');
  expect(synchroOptions(s, 0)).toEqual([{ monster: anyMon, materialSets: [[mat, tok]] }]);
});

test('(RF3) y-kien-hay vô hiệu triệu hồi Synchro: quái vào mộ, properlySummoned false, nguyên liệu ở mộ, trigger nguyên liệu vẫn chạy', () => {
  let s = scenario({ db,
    p0: { mmz: [{ id: 'chan-zn' }, { id: 'mat-trigger' }, { id: 'quai-l1' }], extra: ['toang-toan-tap'], deck: ['vo-tri'] },
    p1: { stz: [{ id: 'y-kien-hay', set: true, setTurn: 0 }] } });
  const mats = [uid(s, 0, 'mmz', 0), uid(s, 0, 'mmz', 1), uid(s, 0, 'mmz', 2)];
  const [ttt] = byId(s, 'toang-toan-tap');
  const trap = uid(s, 1, 'stz', 0);
  s = act(s, 0, { type: 'extraSummon', uid: ttt, method: 'synchro' });
  s = pick(s, ...mats);
  s = pick(s, 0);
  // Cửa sổ summoning: P1 có Tốc độ 3.
  expect(s.prompt).toMatchObject({ kind: 'priority', player: 1 });
  expect(s.pendingSummon?.uid).toBe(ttt);
  s = act(s, 1, { type: 'activate', uid: trap, effectIndex: 0 });
  s = passAll(s);
  expect(s.cards[ttt].zone).toBe('gy');
  expect(s.cards[ttt].properlySummoned).toBe(false);
  expect(s.players[0].gy).toEqual(expect.arrayContaining(mats));
  expect(all.some(e => e.type === 'synchroSummoned')).toBe(false);
  expect(s.players[0].specialSummonsThisTurn).toBe(0);
  // mat-trigger bốc 1 lá dù việc triệu hồi bị vô hiệu.
  expect(s.players[0].hand).toHaveLength(1);
  expect(s.pendingSummon).toBeNull();
  // Luật Nomi: Synchro bị vô hiệu không được hiệu ứng khác hồi sinh; Synchro đã triệu hồi đúng cách thì được.
  const gyMonsters = { side: 'self', zone: 'gy', kind: 'monster' } as const;
  expect(candidates(s, 0, gyMonsters, undefined, true)).not.toContain(ttt);
  s.cards[ttt].properlySummoned = true;
  expect(candidates(s, 0, gyMonsters, undefined, true)).toContain(ttt);
});

test.each([false, true])('trigger "when" tuỳ chọn của nguyên liệu không lỡ thời điểm (cửa sổ summoning: %s)', withTrap => {
  let s = scenario({ db, p0: { mmz: [{ id: 'mat-cuoi' }, { id: 'mat-opt' }], extra: ['on-ma-any'], deck: ['vo-tri'] },
    p1: withTrap ? { stz: [{ id: 'y-kien-hay', set: true, setTurn: 0 }] } : {} });
  const [m] = byId(s, 'on-ma-any');
  s = act(s, 0, { type: 'extraSummon', uid: m, method: 'synchro' });
  if (s.prompt?.kind === 'materials') s = pick(s, ...s.prompt.options);
  if (s.prompt?.kind === 'zone') s = pick(s, 0);
  if (withTrap) { expect(s.prompt).toMatchObject({ kind: 'priority', player: 1 }); s = act(s, 1, { type: 'pass' }); }
  expect(s.cards[m].zone).toBe('mmz');
  expect(s.log.some(l => l.includes('lỡ thời điểm'))).toBe(false);
  expect(s.prompt).toMatchObject({ kind: 'optionalTrigger', player: 0 });
  s = passAll(pick(s, 0));
  expect(s.players[0].hand).toHaveLength(1);
});

test('Synchro bị y-kien-hay vô hiệu rồi phá: trigger "when" tuỳ chọn khi bị phá không lỡ thời điểm', () => {
  let s = scenario({ db, p0: { mmz: [{ id: 'mat-cuoi' }, { id: 'quai-l1' }], extra: ['on-ma-destroyed'], deck: ['vo-tri'] },
    p1: { stz: [{ id: 'y-kien-hay', set: true, setTurn: 0 }] } });
  const [m] = byId(s, 'on-ma-destroyed');
  s = act(s, 0, { type: 'extraSummon', uid: m, method: 'synchro' });
  if (s.prompt?.kind === 'materials') s = pick(s, uid(s, 0, 'mmz', 0), uid(s, 0, 'mmz', 1));
  if (s.prompt?.kind === 'zone') s = pick(s, 0);
  expect(s.prompt).toMatchObject({ kind: 'priority', player: 1 });
  s = act(s, 1, { type: 'activate', uid: uid(s, 1, 'stz', 0), effectIndex: 0 });
  s = passAll(s);
  expect(s.cards[m].zone).toBe('gy');
  expect(s.log.some(l => l.includes('lỡ thời điểm'))).toBe(false);
  expect(s.prompt).toMatchObject({ kind: 'optionalTrigger', player: 0 });
  s = passAll(pick(s, 0));
  expect(s.players[0].hand).toHaveLength(1);
});

test('extraSummon trong Battle Phase hoặc khi còn chain → IllegalActionError', () => {
  const mk = (phase: 'main1' | 'battle') =>
    scenario({ db, turn: 2, phase, p0: { mmz: [{ id: 'chan-zn' }, { id: 'thu-hai' }, { id: 'quai-l1' }], extra: ['toang-toan-tap'] } });
  const battle = mk('battle');
  const [ttt] = byId(battle, 'toang-toan-tap');
  expect(() => applyAction(battle, 0, { type: 'extraSummon', uid: ttt, method: 'synchro' })).toThrow(IllegalActionError);
  const chained = mk('main1');
  chained.chain.push({ uid: ttt, effectIndex: 0, controller: 0, speed: 1, targets: [], targetSeqs: [], negated: false });
  expect(() => applyAction(chained, 0, { type: 'extraSummon', uid: ttt, method: 'synchro' })).toThrow(IllegalActionError);
  // Đối thủ cũng không dùng được.
  expect(() => applyAction(mk('main1'), 1, { type: 'extraSummon', uid: ttt, method: 'synchro' })).toThrow(IllegalActionError);
});

test('trigger usedAsMaterial chỉ cho Xyz (thang-ban-than) không chạy khi làm nguyên liệu Synchro', () => {
  let s = scenario({ db, p0: { mmz: [{ id: 'mat-cuoi' }, { id: 'thang-ban-than' }], extra: ['on-ma-any'] } });
  const [anyMon] = byId(s, 'on-ma-any');
  s = act(s, 0, { type: 'extraSummon', uid: anyMon, method: 'synchro' });
  s = pick(s, ...s.prompt!.options);
  s = passAll(pick(s, 0));
  expect(s.cards[anyMon].zone).toBe('mmz');
  expect(lastEvents.some(e => e.type === 'usedAsMaterial')).toBe(true);
  expect(s.chain).toEqual([]);
  expect(s.players[0].mmz.filter(u => u !== null)).toEqual([anyMon]); // không có token
});
