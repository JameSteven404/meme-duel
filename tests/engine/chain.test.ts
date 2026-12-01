import type { CardDef } from '../../src/cards/schema';
import { canActivate } from '../../src/engine/activate';
import { applyAction, IllegalActionError } from '../../src/engine/apply';
import type { Action, GameState, PlayerId } from '../../src/engine/types';
import { CARDS } from '../fixtures/cards';
import { scenario, uid } from '../helpers/scenario';

const act = (s: GameState, p: PlayerId, a: Action) => applyAction(s, p, a).state;
const activate = (s: GameState, p: PlayerId, u: number) => act(s, p, { type: 'activate', uid: u, effectIndex: 0 });
const pick = (s: GameState, p: PlayerId, ...choice: number[]) => act(s, p, { type: 'respond', promptId: s.prompt!.id, choice });

// Lá chỉ dùng trong file này: dựng chain mà mục tiêu bị trả về tay rồi được triệu hồi lại.
const opMonster = { side: 'opponent', zone: 'mmz', kind: 'monster' } as const;
const EXTRA: CardDef[] = [
  { id: 'test-summon-hand', name: 'Gọi hết lên', kind: 'spell', subtype: 'quickplay', tags: [],
    effects: [{ type: 'activate', actions: [{ type: 'specialSummon', target: { select: 'all', filter: { side: 'self', zone: 'hand', kind: 'monster' } } }] }] },
  { id: 'test-bounce-opp', name: 'Về nhà đi', kind: 'spell', subtype: 'quickplay', tags: [],
    effects: [{ type: 'activate', target: { select: 'chosen', count: 1, filter: opMonster },
      actions: [{ type: 'bounce', to: 'hand', target: { select: 'chosen' } }] }] },
  { id: 'test-destroy-quick', name: 'Phá nhanh', kind: 'spell', subtype: 'quickplay', tags: [],
    effects: [{ type: 'activate', target: { select: 'chosen', count: 1, filter: opMonster },
      actions: [{ type: 'destroy', target: { select: 'chosen' } }] }] },
];

test('khau-nghiep → prompt priority cho P1 → P1 pass → LP P1 7200, lá vào mộ', () => {
  let s = scenario({ p0: { hand: ['khau-nghiep'] } });
  const k = uid(s, 0, 'hand');
  s = activate(s, 0, k);
  expect(s.prompt).toMatchObject({ kind: 'priority', player: 1 });
  expect(s.cards[k].zone).toBe('stz');
  expect(s.players[0].activationsThisTurn).toBe(1);
  s = act(s, 1, { type: 'pass' });
  expect(s.players[1].lp).toBe(7200);
  expect(s.players[0].gy).toContain(k);
  expect([s.chain, s.prompt, s.priority]).toEqual([[], null, null]);
});

test('kích hoạt phát event activated + activateSpell', () => {
  const s = scenario({ p0: { hand: ['khau-nghiep'] } });
  const k = uid(s, 0, 'hand');
  const ev = applyAction(s, 0, { type: 'activate', uid: k, effectIndex: 0 }).events;
  expect(ev.filter(e => e.card === k && e.type.startsWith('activate')).map(e => e.type)).toEqual(['activated', 'activateSpell']);
});

test('P1 phản hồi khau-nghiep bằng ai-hoi-trap → bị vô hiệu, không sát thương, cả hai vào mộ', () => {
  let s = scenario({ turn: 3, p0: { hand: ['khau-nghiep'] }, p1: { stz: [{ id: 'ai-hoi-trap', set: true, setTurn: 2 }] } });
  const [k, t] = [uid(s, 0, 'hand'), uid(s, 1, 'stz')];
  s = activate(s, 0, k);
  s = activate(s, 1, t);
  expect(s.chain.map(l => l.speed)).toEqual([1, 3]);
  expect(s.prompt).toMatchObject({ kind: 'priority', player: 0 });
  s = act(s, 0, { type: 'pass' });
  expect([s.players[0].lp, s.players[1].lp]).toEqual([8000, 8000]);
  expect(s.players[0].gy).toContain(k);
  expect(s.players[1].gy).toContain(t);
});

test('ai-hoi-trap úp trong chính lượt này thì không kích hoạt được', () => {
  let s = scenario({ turn: 3, p0: { hand: ['khau-nghiep'] }, p1: { stz: [{ id: 'ai-hoi-trap', set: true, setTurn: 3 }] } });
  const t = uid(s, 1, 'stz');
  s = activate(s, 0, uid(s, 0, 'hand'));
  expect(() => activate(s, 1, t)).toThrow(IllegalActionError);
});

test('phản hồi bẫy Phản bằng Phép Nhanh (Speed 2) → IllegalActionError', () => {
  let s = scenario({ turn: 3, p0: { hand: ['khau-nghiep', 'block'] },
    p1: { mmz: [{ id: 'vo-tri' }], stz: [{ id: 'ai-hoi-trap', set: true, setTurn: 2 }] } });
  const [k, b] = [uid(s, 0, 'hand', 0), uid(s, 0, 'hand', 1)];
  expect(canActivate(s, 0, b, 0)).toBe(true);
  s = activate(s, 0, k);
  s = activate(s, 1, uid(s, 1, 'stz'));
  expect(() => activate(s, 0, b)).toThrow(IllegalActionError);
});

test('(RF1) block chọn A, P1 trả A về tay → block không làm gì, không crash', () => {
  let s = scenario({ turn: 3, p0: { hand: ['block'] },
    p1: { mmz: [{ id: 'vo-tri' }], stz: [{ id: 'ight-imma-head-out', set: true, setTurn: 2 }] } });
  const [b, a, h] = [uid(s, 0, 'hand'), uid(s, 1, 'mmz'), uid(s, 1, 'stz')];
  s = activate(s, 0, b);
  expect(s.prompt).toMatchObject({ kind: 'target', player: 0, options: [a] });
  s = pick(s, 0, a);
  expect(s.chain[0]).toMatchObject({ targets: [a], targetSeqs: [s.cards[a].moveSeq] });
  s = activate(s, 1, h);
  s = pick(s, 1, a);
  s = act(s, 0, { type: 'pass' });
  expect(s.cards[a].zone).toBe('hand');
  expect(s.cards[a].negatedUntilTurn).toBeNull();
  expect(s.players[0].gy).toContain(b);
  expect(s.players[1].gy).toContain(h);
  expect(s.chain).toEqual([]);
});

test.each(['block', 'test-destroy-quick'])('%s chọn A, A về tay rồi được triệu hồi lại trong cùng chain → A mới không bị tác động', id => {
  let s = scenario({ db: [...CARDS, ...EXTRA], turn: 3, p0: { hand: [id, 'test-bounce-opp'] },
    p1: { mmz: [{ id: 'vo-tri' }], stz: [{ id: 'test-summon-hand', set: true, setTurn: 2 }] } });
  const [x, bo, a] = [uid(s, 0, 'hand', 0), uid(s, 0, 'hand', 1), uid(s, 1, 'mmz')];
  s = activate(s, 0, x);
  s = pick(s, 0, a);
  s = activate(s, 1, uid(s, 1, 'stz'));
  s = activate(s, 0, bo);
  s = pick(s, 0, a);
  s = act(s, 1, { type: 'pass' });
  expect(s.cards[a].zone).toBe('mmz');
  expect(s.cards[a].negatedUntilTurn).toBeNull();
  expect(s.chain).toEqual([]);
});

test('(RF4) lá có cost payLP 1500 bị vô hiệu → LP vẫn bị trừ 1500', () => {
  let s = scenario({ turn: 3, p0: { hand: ['test-cost-spell'] }, p1: { stz: [{ id: 'ai-hoi-trap', set: true, setTurn: 2 }] } });
  s = activate(s, 0, uid(s, 0, 'hand'));
  expect(s.players[0].lp).toBe(6500);
  s = activate(s, 1, uid(s, 1, 'stz'));
  s = act(s, 0, { type: 'pass' });
  expect([s.players[0].lp, s.players[1].lp]).toEqual([6500, 8000]);
});

test('Phép thường không dùng được trong lượt của đối thủ', () => {
  let s = scenario({ turnPlayer: 1, p0: { hand: ['khau-nghiep'] }, p1: { hand: ['khau-nghiep'] } });
  const mine = uid(s, 0, 'hand');
  expect(() => activate(s, 0, mine)).toThrow(IllegalActionError);
  s = activate(s, 1, uid(s, 1, 'hand'));
  expect(s.prompt).toMatchObject({ kind: 'priority', player: 0 });
  expect(() => activate(s, 0, mine)).toThrow(IllegalActionError);
});

test('oncePerTurn ghi defId:effectIndex vào usedOnce', () => {
  const db: CardDef[] = [...CARDS, { id: 'test-ignite', name: 'Bấm nút', kind: 'monster', monsterType: 'effect', level: 4, atk: 1000, def: 1000,
    tags: [], effects: [{ type: 'ignition', oncePerTurn: true, actions: [{ type: 'damage', amount: 100, side: 'opponent' }] }] }];
  let s = scenario({ db, p0: { mmz: [{ id: 'test-ignite' }] } });
  const m = uid(s, 0, 'mmz');
  s = activate(s, 0, m);
  expect(s.players[0].usedOnce).toEqual(['test-ignite:0']);
  s = act(s, 1, { type: 'pass' });
  expect(s.players[1].lp).toBe(7900);
  expect(canActivate(s, 0, m, 0)).toBe(false);
});

test('nextPhase: đối thủ có Phép Nhanh úp dùng được → prompt priority trước khi đổi pha; pass thì đổi pha', () => {
  let s = scenario({ turn: 3, p0: { mmz: [{ id: 'vo-tri' }] }, p1: { stz: [{ id: 'block', set: true, setTurn: 2 }] } });
  s = act(s, 0, { type: 'nextPhase' });
  expect(s.phase).toBe('main1');
  expect(s.prompt).toMatchObject({ kind: 'priority', player: 1 });
  s = act(s, 1, { type: 'pass' });
  expect(s.phase).toBe('battle');
  expect(s.prompt).toBeNull();
});

test('nextPhase: đối thủ không có gì dùng được → đổi pha ngay', () => {
  let s = scenario({ turn: 3, p1: { stz: [{ id: 'ai-hoi-trap', set: true, setTurn: 2 }] } });
  s = act(s, 0, { type: 'nextPhase' });
  expect(s.phase).toBe('battle');
  expect(s.prompt).toBeNull();
});

test('hai lần pass liên tiếp mới resolve: P1 pass thì P0 còn được chain block làm link 2', () => {
  let s = scenario({ turn: 3, p0: { hand: ['khau-nghiep', 'block'] }, p1: { mmz: [{ id: 'vo-tri' }] } });
  const [k, b, v] = [uid(s, 0, 'hand', 0), uid(s, 0, 'hand', 1), uid(s, 1, 'mmz')];
  s = activate(s, 0, k);
  s = act(s, 1, { type: 'pass' });
  expect(s.chain).toHaveLength(1);
  expect(s.prompt).toMatchObject({ kind: 'priority', player: 0 });
  s = activate(s, 0, b);
  s = pick(s, 0, v);
  expect(s.prompt).toMatchObject({ kind: 'priority', player: 1 });
  s = act(s, 1, { type: 'pass' }); // P0 hết lá dùng được → tự pass, chain resolve
  expect(s.chain).toEqual([]);
  expect(s.players[1].lp).toBe(7200);
  expect(s.players[0].gy).toEqual(expect.arrayContaining([k, b]));
});

test('Phép đã resolve chỉ vào mộ sau khi cả chain resolve xong', () => {
  let s = scenario({ turn: 3, p0: { hand: ['khau-nghiep'], mmz: [{ id: 'vo-tri' }] },
    p1: { stz: [{ id: 'block', set: true, setTurn: 2 }] } });
  const [k, v, b] = [uid(s, 0, 'hand'), uid(s, 0, 'mmz'), uid(s, 1, 'stz')];
  s = activate(s, 0, k);
  s = activate(s, 1, b);
  s = pick(s, 1, v);
  const r = applyAction(s, 0, { type: 'pass' });
  const ev = r.events.map(e => e.type);
  expect(ev.indexOf('effectDamage')).toBeLessThan(ev.indexOf('sentToGrave'));
  expect(r.state.players[1].gy).toContain(b);
  expect(r.state.players[0].gy).toContain(k);
});

// Phản hồi kiểu "khi kích hoạt" chỉ nối được vào link ngay dưới, không với tới link cũ hơn trong chain.
const LINKS: CardDef[] = [...CARDS,
  { id: 'test-plain-trap', name: 'Bẫy thường thử', kind: 'trap', subtype: 'normal', tags: [],
    effects: [{ type: 'activate', actions: [{ type: 'damage', amount: 100, side: 'opponent' }] }] },
  { id: 'test-quick-dmg', name: 'Phép nhanh thử', kind: 'spell', subtype: 'quickplay', tags: [],
    effects: [{ type: 'activate', actions: [{ type: 'damage', amount: 100, side: 'opponent' }] }] }];

test('ai-hoi-trap không chain được vào Phép ở CL1 khi link ngay dưới là Bẫy', () => {
  let s = scenario({ db: LINKS, turn: 3, p0: { hand: ['test-cost-spell'], stz: [{ id: 'test-plain-trap', set: true, setTurn: 2 }] },
    p1: { stz: [{ id: 'test-plain-trap', set: true, setTurn: 2 }, { id: 'ai-hoi-trap', set: true, setTurn: 2 }] } });
  const [ownTrap, oppTrap, aiHoi] = [uid(s, 0, 'stz'), uid(s, 1, 'stz', 0), uid(s, 1, 'stz', 1)];
  s = activate(s, 0, uid(s, 0, 'hand')); // CL1: Phép của P0
  s = activate(s, 1, oppTrap); // CL2: Bẫy của chính P1
  expect(s.prompt).toMatchObject({ kind: 'priority', player: 0 });
  expect(canActivate({ ...s, priority: 1 }, 1, aiHoi, 0)).toBe(false); // không đè lên Bẫy của mình để với tới Phép
  const afterPass = act(s, 0, { type: 'pass' }); // P1 không còn gì dùng được → chain resolve
  expect(afterPass.chain).toEqual([]);
  expect(afterPass.cards[aiHoi]).toMatchObject({ zone: 'stz', faceUp: false });
  s = activate(s, 0, ownTrap); // CL3: Bẫy của P0
  expect(canActivate(s, 1, aiHoi, 0)).toBe(false);
});

test('ai-hoi-trap ở CL3 phá Phép ở CL2 (link ngay dưới), không phá Phép ở CL1', () => {
  let s = scenario({ db: LINKS, turn: 3, p0: { hand: ['test-cost-spell', 'test-quick-dmg'] },
    p1: { stz: [{ id: 'ai-hoi-trap', set: true, setTurn: 2 }] } });
  const [a, b, aiHoi] = [uid(s, 0, 'hand', 0), uid(s, 0, 'hand', 1), uid(s, 1, 'stz')];
  s = activate(s, 0, a);
  s = act(s, 1, { type: 'pass' });
  s = activate(s, 0, b);
  s = activate(s, 1, aiHoi);
  expect(s.chain[2].eventCard).toBe(b); // "destroy eventCard" nhắm Phép vừa kích hoạt
  while (s.chain.length) s = act(s, s.prompt!.player, { type: 'pass' });
  expect(s.players[0].gy).toEqual(expect.arrayContaining([a, b]));
  expect(s.players[1].lp).toBe(7500); // A resolve (500), B bị vô hiệu
});
