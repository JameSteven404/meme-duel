import type { CardDef } from '../../src/cards/schema';
import { applyAction } from '../../src/engine/apply';
import { buildTriggerChain, collectTriggers } from '../../src/engine/triggers';
import type { Action, GameEvent, GameState, PlayerId } from '../../src/engine/types';
import { CARDS } from '../fixtures/cards';
import { scenario, uid } from '../helpers/scenario';

const act = (s: GameState, p: PlayerId, a: Action) => applyAction(s, p, a).state;
const pick = (s: GameState, p: PlayerId, ...choice: number[]) => act(s, p, { type: 'respond', promptId: s.prompt!.id, choice });
const destroyedEvents = (s: GameState, u: number): GameEvent[] =>
  [{ type: 'destroyed', player: s.cards[u].controller, card: u, from: 'mmz' }, { type: 'destroyedByBattle', player: s.cards[u].controller, card: u, from: 'mmz' }];

// Lá chỉ dùng trong file này: trigger tuỳ chọn "khi"/"nếu" và một phép phá rồi gây sát thương (event phá không phải event cuối).
const optTrigger = (id: string, timing: 'when' | 'if'): CardDef => ({
  id, name: id, kind: 'monster', monsterType: 'effect', level: 3, atk: 1000, def: 1000, tags: [],
  effects: [{ type: 'trigger', timing, optional: true, when: { event: 'destroyed', card: 'self' }, actions: [{ type: 'heal', amount: 300, side: 'self' }] }],
});
const EXTRA: CardDef[] = [
  optTrigger('test-opt-when', 'when'), optTrigger('test-opt-if', 'if'),
  { id: 'test-destroy-then-burn', name: 'Phá rồi đốt', kind: 'spell', subtype: 'normal', tags: [],
    effects: [{ type: 'activate', target: { select: 'chosen', count: 1, filter: { side: 'any', zone: 'mmz', kind: 'monster' } },
      actions: [{ type: 'destroy', target: { select: 'chosen' } }, { type: 'damage', amount: 100, side: 'opponent' }] }] },
  { id: 'test-destroy-all', name: 'Phá hết', kind: 'spell', subtype: 'normal', tags: [],
    effects: [{ type: 'activate', actions: [{ type: 'destroy', target: { select: 'all', filter: { side: 'opponent', zone: 'mmz', kind: 'monster' } } }] }] },
];

test('oi-doi-oi được Normal Summon → trigger bắt buộc → LP đối thủ 7500', () => {
  let s = scenario({ p0: { hand: ['oi-doi-oi'] } });
  const u = uid(s, 0, 'hand');
  s = act(s, 0, { type: 'normalSummon', uid: u, tributes: [] });
  expect(s.chain).toMatchObject([{ uid: u, controller: 0 }]);
  expect(s.prompt).toMatchObject({ kind: 'priority', player: 1 });
  s = act(s, 1, { type: 'pass' });
  expect(s.players[1].lp).toBe(7500);
  expect(s.chain).toEqual([]);
});

test('bao-thu bị phá trong chiến đấu → đối thủ mất 800', () => {
  let s = scenario({ turn: 3, p0: { mmz: [{ id: 'bao-thu' }] } });
  const b = uid(s, 0, 'mmz');
  // Chưa có Battle (Task 10): mô phỏng bao-thu đã vào mộ rồi đưa event phá trong chiến đấu cho collectTriggers.
  const ev = destroyedEvents(s, b);
  s.players[0].mmz[0] = null; s.players[0].gy.push(b); s.cards[b].zone = 'gy';
  collectTriggers(s, ev, ev.length - 1);
  buildTriggerChain(s);
  expect(s.chain).toMatchObject([{ uid: b, controller: 0 }]);
  s = act(s, 1, { type: 'pass' });
  expect(s.players[1].lp).toBe(7200);
});

test('toang-roi bị tế làm nguyên liệu → bốc 1 lá', () => {
  let s = scenario({ p0: { hand: ['chan-luon'], deck: ['vo-tri'], mmz: [{ id: 'toang-roi' }] } });
  const [c, t] = [uid(s, 0, 'hand'), uid(s, 0, 'mmz')];
  s = act(s, 0, { type: 'normalSummon', uid: c, tributes: [t] });
  expect(s.chain).toMatchObject([{ uid: t }]);
  s = act(s, 1, { type: 'pass' });
  expect(s.players[0].hand).toHaveLength(1);
  expect(s.players[0].deck).toHaveLength(0);
});

test('trigger bắt buộc của P0 và P1 cùng lúc → link 1 của P0, link 2 của P1, link P1 resolve trước', () => {
  let s = scenario({ turn: 3, p0: { mmz: [{ id: 'bao-thu' }] }, p1: { mmz: [{ id: 'bao-thu' }] } });
  const [a, b] = [uid(s, 0, 'mmz'), uid(s, 1, 'mmz')];
  const ev = [...destroyedEvents(s, b), ...destroyedEvents(s, a)];
  collectTriggers(s, ev, ev.length - 1);
  buildTriggerChain(s);
  expect(s.chain.map(l => l.controller)).toEqual([0, 1]);
  expect(s.prompt).toMatchObject({ kind: 'priority', player: 0 });
  const r = applyAction(s, 0, { type: 'pass' });
  expect(r.events.filter(e => e.type === 'effectDamage').map(e => e.player)).toEqual([0, 1]);
  expect([r.state.players[0].lp, r.state.players[1].lp]).toEqual([7200, 7200]);
});

test('2 trigger bắt buộc cùng người cùng nhóm → prompt triggerOrder, xếp theo thứ tự chọn', () => {
  let s = scenario({ turn: 3, p0: { mmz: [{ id: 'bao-thu' }, { id: 'bao-thu' }] } });
  const [a, b] = [uid(s, 0, 'mmz', 0), uid(s, 0, 'mmz', 1)];
  const ev = [...destroyedEvents(s, a), ...destroyedEvents(s, b)];
  collectTriggers(s, ev, ev.length - 1);
  buildTriggerChain(s);
  expect(s.prompt).toMatchObject({ kind: 'triggerOrder', player: 0, min: 2, max: 2 });
  s = pick(s, 0, ...[...s.prompt!.options].reverse());
  expect(s.chain.map(l => l.uid)).toEqual([b, a]);
});

test.each([['test-opt-when', false], ['test-opt-if', true]] as const)(
  '%s bị phá bởi event không phải event cuối của chain resolve → được hỏi: %s', (id, asked) => {
    let s = scenario({ db: [...CARDS, ...EXTRA], p0: { hand: ['test-destroy-then-burn'] }, p1: { mmz: [{ id }] } });
    const m = uid(s, 1, 'mmz');
    s = act(s, 0, { type: 'activate', uid: uid(s, 0, 'hand'), effectIndex: 0 });
    s = pick(s, 0, m);
    s = act(s, 1, { type: 'pass' });
    expect(s.cards[m].zone).toBe('gy');
    expect(s.prompt?.kind === 'optionalTrigger').toBe(asked);
    if (!asked) return;
    expect(s.prompt).toMatchObject({ player: 1 });
    s = pick(s, 1, ...s.prompt!.options);
    s = act(s, 0, { type: 'pass' });
    expect(s.players[1].lp).toBe(8000 - 100 + 300);
  });

test('trigger tuỳ chọn trả lời "không" thì bị bỏ', () => {
  let s = scenario({ db: [...CARDS, ...EXTRA], p0: { hand: ['test-destroy-then-burn'] }, p1: { mmz: [{ id: 'test-opt-if' }] } });
  s = act(s, 0, { type: 'activate', uid: uid(s, 0, 'hand'), effectIndex: 0 });
  s = pick(s, 0, uid(s, 1, 'mmz'));
  s = act(s, 1, { type: 'pass' });
  s = pick(s, 1);
  expect([s.chain, s.pendingTriggers, s.prompt]).toEqual([[], [], null]);
});

test('lật test-flip → hiệu ứng phá quái được kích hoạt', () => {
  let s = scenario({ turn: 3, p0: { mmz: [{ id: 'test-flip', faceDown: true }] }, p1: { mmz: [{ id: 'vo-tri' }] } });
  const [f, v] = [uid(s, 0, 'mmz'), uid(s, 1, 'mmz')];
  s.cards[f].setTurn = 1;
  s = act(s, 0, { type: 'flipSummon', uid: f });
  expect(s.chain).toMatchObject([{ uid: f, controller: 0 }]);
  expect(s.prompt).toMatchObject({ kind: 'target', player: 0 });
  s = pick(s, 0, v);
  s = act(s, 1, { type: 'pass' });
  expect(s.cards[v].zone).toBe('gy');
});

test('P0 bốc lá thứ 5 của bộ phong ấn → winner 0 ngay sau action', () => {
  let s = scenario({ turn: 2, turnPlayer: 1, phase: 'end',
    p0: { hand: ['phong-an-dau', 'phong-an-tay-phai', 'phong-an-tay-trai', 'phong-an-chan-phai'], deck: ['phong-an-chan-trai', 'vo-tri'] } });
  s = act(s, 1, { type: 'nextPhase' });
  expect(s.turn).toBe(3);
  expect(s.winner).toBe(0);
});

test('một phép phá 2 quái cùng lúc → cả 2 test-opt-when đều được hỏi (cùng là bước cuối)', () => {
  let s = scenario({ db: [...CARDS, ...EXTRA], p0: { hand: ['test-destroy-all'] }, p1: { mmz: [{ id: 'test-opt-when' }, { id: 'test-opt-when' }] } });
  const [a, b] = [uid(s, 1, 'mmz', 0), uid(s, 1, 'mmz', 1)];
  s = act(s, 0, { type: 'activate', uid: uid(s, 0, 'hand'), effectIndex: 0 });
  s = act(s, 1, { type: 'pass' });
  expect([s.cards[a].zone, s.cards[b].zone]).toEqual(['gy', 'gy']);
  expect(s.log.some(l => l.includes('lỡ thời điểm'))).toBe(false);
  expect(s.pendingTriggers.map(t => t.uid).sort()).toEqual([a, b].sort());
  expect(s.prompt).toMatchObject({ kind: 'optionalTrigger', player: 1 });
  s = pick(s, 1, ...s.prompt!.options);
  expect(s.prompt).toMatchObject({ kind: 'optionalTrigger', player: 1 });
});

test('quái trên sân bị vô hiệu hiệu ứng → trigger "khi được triệu hồi" của chính nó không kích hoạt', () => {
  const s = scenario({ p0: { mmz: [{ id: 'oi-doi-oi' }] } });
  const u = uid(s, 0, 'mmz');
  s.cards[u].negatedUntilTurn = Number.MAX_SAFE_INTEGER;
  const ev: GameEvent[] = [{ type: 'summoned', player: 0, card: u }, { type: 'specialSummoned', player: 0, card: u }];
  collectTriggers(s, ev, 0);
  expect(s.pendingTriggers).toEqual([]);
});
