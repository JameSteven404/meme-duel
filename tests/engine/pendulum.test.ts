import { canActivate } from '../../src/engine/activate';
import { applyAction } from '../../src/engine/apply';
import { matches } from '../../src/engine/effects/filter';
import { runAction } from '../../src/engine/effects/actions';
import { legalActions } from '../../src/engine/legal';
import { PENDULUM_BASE, pendulumRange, scaleOf } from '../../src/engine/pendulum';
import type { Action, GameEvent, GameState, PlayerId } from '../../src/engine/types';
import { viewFor } from '../../src/engine/view';
import { CARDS } from '../fixtures/cards';
import { scenario, uid } from '../helpers/scenario';

const run = (s: GameState, p: PlayerId, a: Action) => applyAction(s, p, a);
const act = (s: GameState, p: PlayerId, a: Action) => run(s, p, a).state;
const pass = (s: GameState) => act(s, s.prompt!.player, { type: 'pass' });
const pick = (s: GameState, ...choice: number[]) => act(s, s.prompt!.player, { type: 'respond', promptId: s.prompt!.id, choice });
const types = (ev: GameEvent[]) => ev.map(e => e.type);

test('đặt quay-xe vào ô 0 và toi-cong-chuyen vào ô 4: hai chain riêng, activateSpell, Scale 2–7', () => {
  let s = scenario({ p0: { hand: ['quay-xe', 'toi-cong-chuyen'] } });
  const [qx, tcc] = [uid(s, 0, 'hand', 0), uid(s, 0, 'hand', 1)];
  expect(legalActions(s, 0)).toContainEqual({ type: 'placePendulum', uid: qx, index: 0 });
  expect(legalActions(s, 0).some(a => a.type === 'setSpellTrap')).toBe(false);
  const r1 = run(s, 0, { type: 'placePendulum', uid: qx, index: 0 });
  expect(types(r1.events)).toEqual(expect.arrayContaining(['activated', 'activateSpell']));
  expect(r1.state.chain.map(l => l.effectIndex)).toEqual([-1]);
  expect(r1.state.prompt).toMatchObject({ kind: 'priority', player: 1 });
  s = pass(r1.state);
  expect(s.chain).toEqual([]);
  expect(s.players[0].stz[0]).toBe(qx);
  expect(s.cards[qx]).toMatchObject({ zone: 'stz', faceUp: true });
  expect(pendulumRange(s, 0)).toBeNull();
  expect(legalActions(s, 0)).not.toContainEqual({ type: 'placePendulum', uid: tcc, index: 0 });
  const r2 = run(s, 0, { type: 'placePendulum', uid: tcc, index: 4 });
  expect(types(r2.events)).toContain('activateSpell');
  expect(r2.state.chain).toHaveLength(1);
  s = pass(r2.state);
  expect(s.players[0].stz[4]).toBe(tcc);
  expect(pendulumRange(s, 0)).toEqual({ low: 2, high: 7 });
});

test('lá trong ô Pendulum là Phép: khớp kind spell, không khớp kind monster', () => {
  const s = scenario({ p0: { stz: [{ id: 'quay-xe' }] }, p1: { mmz: [{ id: 'quay-xe' }] } });
  const [inZone, onMmz] = [uid(s, 0, 'stz', 0), uid(s, 1, 'mmz')];
  expect(matches(s, 0, inZone, { kind: 'spell' })).toBe(true);
  expect(matches(s, 0, inZone, { kind: 'monster' })).toBe(false);
  expect(matches(s, 0, onMmz, { kind: 'monster' })).toBe(true);
  expect(matches(s, 0, inZone, { pendulum: true })).toBe(true);
  expect(matches(s, 0, onMmz, { pendulum: false })).toBe(false);
});

test('6-7 ở ô 4 có Scale 7, ở ô 0 có Scale 6', () => {
  const right = scenario({ p0: { stz: [null, null, null, null, { id: '6-7' }] } });
  expect(scaleOf(right, uid(right, 0, 'stz', 4))).toBe(7);
  const left = scenario({ p0: { stz: [{ id: '6-7' }] } });
  expect(scaleOf(left, uid(left, 0, 'stz', 0))).toBe(6);
});

test('hiệu ứng Pendulum của toi-biet: chỉ dùng ở ô Pendulum, 1 lần/lượt, là kích hoạt Phép', () => {
  let s = scenario({ p0: { stz: [{ id: 'toi-biet' }], deck: ['vo-tri', 'vo-tri'] } });
  const tb = uid(s, 0, 'stz', 0);
  const a: Action = { type: 'activate', uid: tb, effectIndex: PENDULUM_BASE };
  expect(legalActions(s, 0)).toContainEqual(a);
  const r = run(s, 0, a);
  expect(types(r.events)).toContain('activateSpell');
  expect(types(r.events)).not.toContain('activateMonsterEffect');
  s = pass(r.state);
  expect(s.players[0].hand).toHaveLength(1);
  expect(s.cards[tb].zone).toBe('stz'); // không bị dọn vào mộ
  expect(canActivate(s, 0, tb, PENDULUM_BASE)).toBe(false);

  const m = scenario({ p0: { mmz: [{ id: 'toi-biet' }], deck: ['vo-tri'] } });
  expect(legalActions(m, 0).some(x => x.type === 'activate' && x.effectIndex === PENDULUM_BASE)).toBe(false);
});

describe('Pendulum rời sân về Extra Deck ngửa', () => {
  test('quay-xe ngửa bị phá trong chiến đấu → Extra Deck ngửa, có destroyed, không sentToGrave; trigger đặt lại vào ô Pendulum', () => {
    const s0 = scenario({ turn: 3, phase: 'battle', p0: { mmz: [{ id: 'quay-xe' }] }, p1: { mmz: [{ id: 'vo-tri' }] } });
    s0.battleStep = 'start';
    const qx = uid(s0, 0, 'mmz');
    const r = run(s0, 0, { type: 'attack', attacker: qx, target: uid(s0, 1, 'mmz') });
    expect(types(r.events)).toContain('destroyed');
    expect(r.events.some(e => e.type === 'sentToGrave' && e.card === qx)).toBe(false);
    let s = r.state;
    expect(s.cards[qx]).toMatchObject({ zone: 'extra', faceUp: true });
    expect(s.players[0].extra).toContain(qx);
    expect(s.players[0].gy).not.toContain(qx);
    expect(s.prompt).toMatchObject({ kind: 'optionalTrigger', player: 0 });
    s = pick(s, s.prompt!.options[0]);
    while (s.prompt?.kind === 'priority') s = pass(s);
    expect(s.players[0].stz[0]).toBe(qx);
    expect(s.cards[qx]).toMatchObject({ zone: 'stz', faceUp: true });
  });

  test('mission-failed úp bị phá → vào Extra Deck ngửa', () => {
    const s = scenario({ p1: { mmz: [{ id: 'mission-failed', faceDown: true }], deck: ['vo-tri'] } });
    const mf = uid(s, 1, 'mmz');
    const ev = runAction(s, { source: mf, controller: 0, targets: [mf], targetSeqs: [s.cards[mf].moveSeq] }, { type: 'destroy' });
    expect(s.cards[mf]).toMatchObject({ zone: 'extra', faceUp: true });
    expect(s.players[1].extra).toContain(mf);
    expect(s.players[1].gy).not.toContain(mf);
    expect(types(ev)).toContain('destroyed');
    expect(types(ev)).not.toContain('sentToGrave');
  });

  test('B-14 · seed 120001: dùng Pendulum úp làm vật tế thì lá đó về Extra Deck ngửa', () => {
    const s = scenario({ p0: { hand: ['toi-cong-chuyen'], mmz: [{ id: 'mission-failed', faceDown: true }] } });
    const tribute = uid(s, 0, 'mmz');
    const r = run(s, 0, { type: 'normalSummon', uid: uid(s, 0, 'hand'), tributes: [tribute] });
    expect(r.state.cards[tribute]).toMatchObject({ zone: 'extra', faceUp: true });
    expect(r.events.some(e => e.type === 'sentToGrave' && e.card === tribute)).toBe(false);
  });

  test('lá trong ô Pendulum bị destroy → Extra Deck ngửa; banish → vùng loại bỏ', () => {
    const s = scenario({ p0: { stz: [{ id: 'toi-biet' }, null, null, null, { id: '6-7' }] } });
    const [tb, sx] = [uid(s, 0, 'stz', 0), uid(s, 0, 'stz', 4)];
    const ev = runAction(s, { source: tb, controller: 1, targets: [tb], targetSeqs: [s.cards[tb].moveSeq] }, { type: 'destroy' });
    expect(types(ev)).toContain('destroyed');
    expect(types(ev)).not.toContain('sentToGrave');
    expect(s.cards[tb]).toMatchObject({ zone: 'extra', faceUp: true });
    expect(s.players[0].stz[0]).toBeNull();
    runAction(s, { source: sx, controller: 1, targets: [sx], targetSeqs: [s.cards[sx].moveSeq] }, { type: 'banish' });
    expect(s.cards[sx].zone).toBe('banished');
  });
});

test('B-16 · seed 1: "Ai hỏi" vô hiệu và phá quay-xe khi đặt vào ô Pendulum → vào mộ', () => {
  let s = scenario({ turn: 3, p0: { hand: ['quay-xe'], stz: [null, null, null, null, { id: 'toi-cong-chuyen' }] },
    p1: { stz: [null, { id: 'ai-hoi-trap', set: true, setTurn: 2 }] } });
  const qx = uid(s, 0, 'hand');
  s = act(s, 0, { type: 'placePendulum', uid: qx, index: 0 });
  expect(s.prompt).toMatchObject({ kind: 'priority', player: 1 });
  s = act(s, 1, { type: 'activate', uid: uid(s, 1, 'stz', 1), effectIndex: 0 });
  const r = run(s, 0, { type: 'pass' });
  s = r.state;
  if (s.prompt?.kind === 'optionalTrigger') s = pick(s);
  expect(s.chain).toEqual([]);
  expect(s.cards[qx].zone).toBe('gy');
  expect(r.events.filter(e => e.card === qx).map(e => e.type)).toEqual(['destroyed', 'sentToGrave']);
  expect(r.events.find(e => e.type === 'destroyed' && e.card === qx)?.from).toBeUndefined();
  expect(s.players[0].stz[0]).toBeNull();
  expect(pendulumRange(s, 0)).toBeNull();
});

test('B-16 · seed 1: chỉ vô hiệu việc đặt lá Pendulum thì đưa lá vào mộ', () => {
  const chi = { id: 'test-chi-vo-hieu', name: 'Chỉ vô hiệu', kind: 'trap' as const, subtype: 'counter' as const, tags: [],
    effects: [{ type: 'activate' as const, when: { event: 'activateSpell' as const, by: 'opponent' as const },
      actions: [{ type: 'negate' as const, target: { select: 'chainLink' as const } }] }] };
  let s = scenario({ db: [...CARDS, chi], turn: 3, p0: { hand: ['toi-biet'] }, p1: { stz: [{ id: chi.id, set: true, setTurn: 2 }] } });
  const tb = uid(s, 0, 'hand');
  s = act(s, 0, { type: 'placePendulum', uid: tb, index: 4 });
  s = act(s, 1, { type: 'activate', uid: uid(s, 1, 'stz', 0), effectIndex: 0 });
  const r = run(s, 0, { type: 'pass' });
  expect(r.events.filter(e => e.card === tb).map(e => e.type)).toEqual(['sentToGrave']);
  expect(r.state.cards[tb].zone).toBe('gy');
  expect(r.state.players[0].stz[4]).toBeNull();
});

test('placeInPendulumZone: ô trống đầu tiên theo thứ tự 0 rồi 4, không phải kích hoạt; hết ô thì không làm gì', () => {
  const s = scenario({ p0: { stz: [{ id: 'toi-biet' }], deck: ['quay-xe', 'mission-failed'] } });
  const [qx, mf] = [uid(s, 0, 'deck', 0), uid(s, 0, 'deck', 1)];
  const ctx = (u: number) => ({ source: u, controller: 0 as PlayerId, targets: [u], targetSeqs: [s.cards[u].moveSeq] });
  const ev = runAction(s, ctx(qx), { type: 'placeInPendulumZone' });
  expect(types(ev)).not.toContain('activateSpell');
  expect(s.players[0].stz[4]).toBe(qx);
  expect(s.cards[qx].faceUp).toBe(true);
  runAction(s, ctx(mf), { type: 'placeInPendulumZone' });
  expect(s.cards[mf].zone).toBe('deck');
});

test('viewFor đối thủ thấy lá Pendulum ngửa trong Extra Deck, không thấy lá úp', () => {
  const s = scenario({ p0: { extra: ['synchro-l7'], extraFaceUp: ['quay-xe'] } });
  const [down, up] = s.players[0].extra;
  const v = viewFor(s, 1);
  expect(v.cards[up]).toMatchObject({ defId: 'quay-xe', faceUp: true });
  expect(v.cards[down]).toEqual({ uid: down, hidden: true });
});

test('úp Phép/Bẫy lấp ô 1, 2, 3 trước, ô Pendulum 0 và 4 sau cùng: vẫn đặt được Scale', () => {
  let s = scenario({ p0: { hand: ['ai-hoi-trap', 'block', 'khau-nghiep', 'quay-xe', 'toi-cong-chuyen'] } });
  const st = [0, 1, 2].map(i => uid(s, 0, 'hand', i));
  for (const u of st) s = act(s, 0, { type: 'setSpellTrap', uid: u });
  expect(s.players[0].stz).toEqual([null, ...st, null]);
  const [qx, tcc] = [uid(s, 0, 'hand', 0), uid(s, 0, 'hand', 1)];
  expect(legalActions(s, 0)).toContainEqual({ type: 'placePendulum', uid: qx, index: 0 });
  expect(legalActions(s, 0)).toContainEqual({ type: 'placePendulum', uid: tcc, index: 4 });
});
