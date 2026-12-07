import type { CardDef } from '../../src/cards/schema';
import { canActivate } from '../../src/engine/activate';
import { applyAction, IllegalActionError } from '../../src/engine/apply';
import type { Action, GameState, PlayerId } from '../../src/engine/types';
import { CARDS } from '../fixtures/cards';
import { scenario, uid } from '../helpers/scenario';

const act = (s: GameState, p: PlayerId, a: Action) => applyAction(s, p, a).state;
const attack = (s: GameState, attacker: number, target: number | null) => act(s, s.turnPlayer, { type: 'attack', attacker, target });
const pick = (s: GameState, p: PlayerId, ...choice: number[]) => act(s, p, { type: 'respond', promptId: s.prompt!.id, choice });
const activate = (s: GameState, p: PlayerId, u: number) => act(s, p, { type: 'activate', uid: u, effectIndex: 0 });
const lp = (s: GameState) => [s.players[0].lp, s.players[1].lp];

// Lá chỉ dùng trong file này: thử các static về chiến đấu.
const mon = (id: string, atk: number, def: number, st: CardDef['effects'][number]['static']): CardDef => ({
  id, name: id, kind: 'monster', monsterType: 'effect', level: 4, atk, def, tags: [], effects: [{ type: 'continuous', static: st }],
});
const EXTRA: CardDef[] = [
  mon('test-tuong', 1000, 1000, ['cannotBeDestroyedByBattleOncePerTurn']),
  mon('test-bat-tu', 1000, 1000, ['cannotBeDestroyedByBattle']),
  mon('test-xuyen', 2000, 0, ['piercing']),
  mon('test-khien', 0, 1000, ['noBattleDamageInDef']),
  { id: 'test-chan-don', name: 'Chặn đòn', kind: 'trap', subtype: 'counter', tags: [],
    effects: [{ type: 'activate', speed: 3, actions: [{ type: 'negateAttack' }] }] },
];

/** Lượt 3 của P0, đang ở Battle Phase (step start). */
const bs = (spec: Parameters<typeof scenario>[0]) => {
  const s = scenario({ turn: 3, phase: 'battle', ...spec });
  s.battleStep = 'start';
  return s;
};

test('vo-tri 1900 đánh hoi-gi-noi-nay 1900 thế công → cả hai bị phá, LP không đổi', () => {
  const s0 = bs({ p0: { mmz: [{ id: 'vo-tri' }] }, p1: { mmz: [{ id: 'hoi-gi-noi-nay' }] } });
  const [a, t] = [uid(s0, 0, 'mmz'), uid(s0, 1, 'mmz')];
  const { state: s, events } = applyAction(s0, 0, { type: 'attack', attacker: a, target: t });
  expect([s.cards[a].zone, s.cards[t].zone]).toEqual(['gy', 'gy']);
  expect(lp(s)).toEqual([8000, 8000]);
  expect(events.filter(e => e.type === 'destroyedByBattle').map(e => e.card)).toEqual([t, a]);
  expect(events.slice(0, 2).map(e => e.type)).toEqual(['attackDeclared', 'attackTargeted']);
  expect([s.attack, s.battleStep, s.damageStep]).toEqual([null, 'battle', null]);
});

test('1900 đánh quái thủ 1200 DEF → quái thủ bị phá, không sát thương', () => {
  let s = bs({ p0: { mmz: [{ id: 'vo-tri' }] }, p1: { mmz: [{ id: 'hoi-gi-noi-nay', pos: 'def' }] } });
  const t = uid(s, 1, 'mmz');
  s = attack(s, uid(s, 0, 'mmz'), t);
  expect(s.cards[t].zone).toBe('gy');
  expect(lp(s)).toEqual([8000, 8000]);
});

test('dinh-noc lên quái Cà Khịa → xuyên thủ bằng phần chênh lệch; lên quái khác thì không', () => {
  const mk = (id: string) => scenario({ turn: 3, p0: { mmz: [{ id }], hand: ['dinh-noc'] }, p1: { mmz: [{ id: 'hoi-gi-noi-nay', pos: 'def' }] } });
  const run = (s: GameState) => {
    const a = uid(s, 0, 'mmz');
    s = activate(s, 0, uid(s, 0, 'hand'));
    s = pick(s, 0, a);
    s = act(s, 1, { type: 'pass' });
    s = act(s, 0, { type: 'nextPhase' });
    expect(s.phase).toBe('battle');
    return attack(s, a, uid(s, 1, 'mmz'));
  };
  expect(lp(run(mk('oi-doi-oi')))).toEqual([8000, 7000]); // 2200 - 1200
  expect(lp(run(mk('vo-tri')))).toEqual([8000, 8000]);
});

test('đánh trực tiếp 1900 → LP đối thủ 6100', () => {
  const s0 = bs({ p0: { mmz: [{ id: 'vo-tri' }] } });
  const { state: s, events } = applyAction(s0, 0, { type: 'attack', attacker: uid(s0, 0, 'mmz'), target: null });
  expect(lp(s)).toEqual([8000, 6100]);
  expect(events).toContainEqual(expect.objectContaining({ type: 'battleDamage', player: 1, amount: 1900 }));
});

test('ATK < DEF → người tấn công chịu phần chênh lệch, không ai bị phá', () => {
  let s = bs({ p0: { mmz: [{ id: 'mat-cuoi' }] }, p1: { mmz: [{ id: 'hoi-gi-noi-nay', pos: 'def' }] } });
  const [a, t] = [uid(s, 0, 'mmz'), uid(s, 1, 'mmz')];
  s = attack(s, a, t);
  expect(lp(s)).toEqual([7100, 8000]);
  expect([s.cards[a].zone, s.cards[t].zone]).toEqual(['mmz', 'mmz']);
});

test('mỗi quái chỉ tấn công 1 lần; quái thế thủ không tấn công; không đánh trực tiếp khi đối thủ có quái', () => {
  let s = bs({ p0: { mmz: [{ id: 'vo-tri' }, { id: 'vo-tri', pos: 'def' }] }, p1: { mmz: [{ id: 'mat-cuoi', pos: 'def' }] } });
  const [a, d] = [uid(s, 0, 'mmz', 0), uid(s, 0, 'mmz', 1)];
  expect(() => attack(s, a, null)).toThrow(IllegalActionError);
  expect(() => attack(s, d, uid(s, 1, 'mmz'))).toThrow(IllegalActionError);
  s = attack(s, a, uid(s, 1, 'mmz'));
  expect(() => attack(s, a, null)).toThrow(IllegalActionError);
  const main = scenario({ turn: 3, p0: { mmz: [{ id: 'vo-tri' }] } });
  expect(() => attack(main, uid(main, 0, 'mmz'), null)).toThrow(IllegalActionError);
});

test('đối thủ có thi (taunt) ngửa → chọn mục tiêu khác ném lỗi; đánh thi thì được', () => {
  let s = bs({ p0: { mmz: [{ id: 'vo-tri' }] }, p1: { mmz: [{ id: 'thi' }, { id: 'hoi-gi-noi-nay' }] } });
  const [a, thi, other] = [uid(s, 0, 'mmz'), uid(s, 1, 'mmz', 0), uid(s, 1, 'mmz', 1)];
  expect(() => attack(s, a, other)).toThrow(IllegalActionError);
  s = attack(s, a, thi);
  expect(s.cards[thi].zone).toBe('gy');
  expect(lp(s)).toEqual([8000, 7100]);
});

test('et-o-et → đòn tấn công bị huỷ, người tấn công nhận ATK/2', () => {
  let s = bs({ p0: { mmz: [{ id: 'vo-tri' }] }, p1: { stz: [{ id: 'et-o-et', set: true, setTurn: 2 }] } });
  const a = uid(s, 0, 'mmz');
  s = attack(s, a, null);
  expect(s.prompt).toMatchObject({ kind: 'priority', player: 1 });
  s = activate(s, 1, uid(s, 1, 'stz'));
  s = act(s, 0, { type: 'pass' });
  expect(lp(s)).toEqual([7050, 8000]);
  expect([s.attack, s.prompt]).toEqual([null, null]);
  expect(() => attack(s, a, null)).toThrow(IllegalActionError); // đã tuyên bố tấn công rồi
});

test('P0 dùng priority sau khi tuyên bố tấn công (dinh-noc) → P1 vẫn chain được et-o-et', () => {
  let s = bs({ p0: { mmz: [{ id: 'vo-tri' }], hand: ['dinh-noc'] }, p1: { stz: [{ id: 'et-o-et', set: true, setTurn: 2 }] } });
  const a = uid(s, 0, 'mmz');
  s = attack(s, a, null);
  expect(s.prompt).toMatchObject({ kind: 'priority', player: 0 });
  s = activate(s, 0, uid(s, 0, 'hand'));
  s = pick(s, 0, a);
  expect(s.prompt).toMatchObject({ kind: 'priority', player: 1 });
  expect(canActivate(s, 1, uid(s, 1, 'stz'), 0)).toBe(true);
  s = activate(s, 1, uid(s, 1, 'stz'));
  s = act(s, 0, { type: 'pass' });
  expect(s.attack).toBe(null);
  expect(s.players[0].lp).toBeLessThan(8000); // et-o-et resolve: người tấn công nhận ATK/2
});

test('(RF5) P1 bounce mục tiêu khi bị tuyên bố tấn công → prompt replay; chọn đánh trực tiếp → LP P1 giảm', () => {
  const mk = () => bs({ p0: { mmz: [{ id: 'vo-tri' }] },
    p1: { mmz: [{ id: 'hoi-gi-noi-nay' }], stz: [{ id: 'ight-imma-head-out', set: true, setTurn: 2 }] } });
  let s = mk();
  const t = uid(s, 1, 'mmz');
  s = attack(s, uid(s, 0, 'mmz'), t);
  expect(s.prompt).toMatchObject({ kind: 'priority', player: 1 });
  s = activate(s, 1, uid(s, 1, 'stz'));
  s = pick(s, 1, t);
  s = act(s, 0, { type: 'pass' });
  expect(s.cards[t].zone).toBe('hand');
  expect(s.prompt).toMatchObject({ kind: 'replay', player: 0, options: [0, -1] }); // 0 = trực tiếp, -1 = huỷ
  const direct = pick(s, 0, 0);
  expect(lp(direct)).toEqual([8000, 6100]);
  expect(direct.attack).toBeNull();
  const cancel = pick(s, 0, -1);
  expect(lp(cancel)).toEqual([8000, 8000]);
  expect(cancel.attack).toBeNull();
});

test('B-18 · quái úp bị đánh có hiệu ứng Lật sau tính sát thương, chỉ chọn được quái còn sống', () => {
  let s = bs({ p0: { mmz: [{ id: 'vo-tri' }], hand: ['dinh-noc'] }, p1: { mmz: [{ id: 'test-flip', faceDown: true }] } });
  const [a, f] = [uid(s, 0, 'mmz'), uid(s, 1, 'mmz')];
  s = attack(s, a, f);
  s = act(s, 0, { type: 'pass' });
  expect([s.damageStep, s.cards[f].faceUp]).toEqual(['start', false]);
  s = act(s, 0, { type: 'pass' });
  expect([s.battleStep, s.damageStep]).toEqual(['damage', 'beforeCalc']);
  expect(s.prompt).toMatchObject({ kind: 'priority', player: 0 });
  expect(s.cards[f].faceUp).toBe(true);
  expect(s.cards[f].position).toBe('def');
  const r = applyAction(s, 0, { type: 'pass' });
  s = r.state;
  const types = r.events.map(e => e.type);
  expect(types).toContain('flipped');
  expect(types).not.toContain('destroyedByBattle');
  expect(s.cards[f].zone).toBe('mmz');
  expect(s.attack?.destroyed).toEqual([{ uid: f, seq: s.cards[f].moveSeq }]);
  expect(s.prompt).toMatchObject({ kind: 'target', player: 1, options: [a] });
  expect(() => pick(s, 1, f)).toThrow(IllegalActionError);
  s = pick(s, 1, a);
  s = act(s, 0, { type: 'pass' });
  expect([s.cards[a].zone, s.cards[f].zone]).toEqual(['gy', 'gy']);
  expect([s.attack, s.battleStep, s.damageStep, s.prompt]).toEqual([null, 'battle', null, null]);
});

test('trong Damage Step chỉ kích hoạt được bẫy Phản và hiệu ứng đổi chỉ số/vô hiệu', () => {
  const s = bs({ p0: { hand: ['block'] }, p1: { mmz: [{ id: 'vo-tri' }], stz: [{ id: 'ight-imma-head-out', set: true, setTurn: 2 }] } });
  const h = uid(s, 1, 'stz');
  s.priority = 1;
  expect(canActivate(s, 1, h, 0)).toBe(true);
  s.battleStep = 'damage';
  s.damageStep = 'beforeCalc';
  expect(canActivate(s, 1, h, 0)).toBe(false);
  s.priority = 0;
  expect(canActivate(s, 0, uid(s, 0, 'hand'), 0)).toBe(false); // Block chỉ vô hiệu hiệu ứng, không vô hiệu kích hoạt
});

test('to-be-continued: đòn trực tiếp sẽ làm LP về 0 → bẫy kích hoạt, Battle Phase kết thúc', () => {
  let s = bs({ p0: { mmz: [{ id: 'vo-tri' }, { id: 'vo-tri' }] },
    p1: { lp: 1500, stz: [{ id: 'to-be-continued', set: true, setTurn: 2 }] } });
  s = attack(s, uid(s, 0, 'mmz', 0), null);
  s = activate(s, 1, uid(s, 1, 'stz'));
  s = act(s, 0, { type: 'pass' });
  expect(lp(s)).toEqual([8000, 1500]);
  expect(s.winner).toBeNull();
  expect([s.phase, s.battleStep, s.attack]).toEqual(['battle', 'end', null]);
  expect(() => attack(s, uid(s, 0, 'mmz', 1), null)).toThrow(IllegalActionError);
  s = act(s, 0, { type: 'nextPhase' });
  expect(s.phase).toBe('main2');
});

test('cannotBeDestroyedByBattleOncePerTurn: lần đầu không bị phá (ghi battleIndestructibleUsedTurn), lần sau bị phá', () => {
  let s = bs({ db: [...CARDS, ...EXTRA], p0: { mmz: [{ id: 'vo-tri' }, { id: 'vo-tri' }] }, p1: { mmz: [{ id: 'test-tuong' }] } });
  const t = uid(s, 1, 'mmz');
  s = attack(s, uid(s, 0, 'mmz', 0), t);
  expect(s.cards[t].zone).toBe('mmz');
  expect(s.cards[t].battleIndestructibleUsedTurn).toBe(3);
  expect(lp(s)).toEqual([8000, 7100]);
  s = attack(s, uid(s, 0, 'mmz', 1), t);
  expect(s.cards[t].zone).toBe('gy');
});

test('cannotBeDestroyedByBattle: không bị phá nhưng vẫn chịu sát thương', () => {
  let s = bs({ db: [...CARDS, ...EXTRA], p0: { mmz: [{ id: 'vo-tri' }] }, p1: { mmz: [{ id: 'test-bat-tu' }] } });
  const t = uid(s, 1, 'mmz');
  s = attack(s, uid(s, 0, 'mmz'), t);
  expect(s.cards[t].zone).toBe('mmz');
  expect(lp(s)).toEqual([8000, 7100]);
});

test('piercing gây sát thương xuyên thủ, trừ khi quái thủ có noBattleDamageInDef', () => {
  const run = (def: string) => {
    const s = bs({ db: [...CARDS, ...EXTRA], p0: { mmz: [{ id: 'test-xuyen' }] }, p1: { mmz: [{ id: def, pos: 'def' }] } });
    return attack(s, uid(s, 0, 'mmz'), uid(s, 1, 'mmz'));
  };
  expect(lp(run('hoi-gi-noi-nay'))).toEqual([8000, 7200]);
  expect(lp(run('test-khien'))).toEqual([8000, 8000]);
});

test('bẫy Phản negateAttack trong Damage Step → huỷ đòn, quay về Battle Step', () => {
  let s = bs({ db: [...CARDS, ...EXTRA], p0: { mmz: [{ id: 'vo-tri' }] }, p1: { stz: [{ id: 'test-chan-don', set: true, setTurn: 2 }] } });
  s = attack(s, uid(s, 0, 'mmz'), null);
  expect(s.prompt).toMatchObject({ kind: 'priority', player: 1 });
  s = act(s, 1, { type: 'pass' }); // bỏ qua cửa sổ tuyên bố tấn công
  expect(s.damageStep).toBe('start');
  s = act(s, 1, { type: 'pass' });
  expect([s.battleStep, s.damageStep]).toEqual(['damage', 'beforeCalc']);
  s = activate(s, 1, uid(s, 1, 'stz'));
  s = act(s, 0, { type: 'pass' });
  expect(lp(s)).toEqual([8000, 8000]);
  expect([s.attack, s.battleStep, s.damageStep, s.prompt]).toEqual([null, 'battle', null, null]);
});
