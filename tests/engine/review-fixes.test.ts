import type { CardDef } from '../../src/cards/schema';
import { canActivate } from '../../src/engine/activate';
import { applyAction } from '../../src/engine/apply';
import { legalActions } from '../../src/engine/legal';
import type { Action, GameState, PlayerId } from '../../src/engine/types';
import { CARDS } from '../fixtures/cards';
import { scenario, uid } from '../helpers/scenario';

// Hồi quy cho các lỗi review toàn nhánh: kẹt prompt, cửa sổ triệu hồi, cửa sổ phản hồi, thua giữa chain, replay, cost chọn lá.
const run = (s: GameState, p: PlayerId, a: Action) => applyAction(s, p, a);
const act = (s: GameState, p: PlayerId, a: Action) => run(s, p, a).state;
const activate = (s: GameState, p: PlayerId, u: number) => act(s, p, { type: 'activate', uid: u, effectIndex: 0 });
const pick = (s: GameState, p: PlayerId, ...choice: number[]) => act(s, p, { type: 'respond', promptId: s.prompt!.id, choice });
const pass = (s: GameState, p: PlayerId) => act(s, p, { type: 'pass' });

const myHand = { side: 'self', zone: 'hand' } as const;
const EXTRA: CardDef[] = [
  { id: 'test-hand-target', name: 'Bỏ một lá', kind: 'spell', subtype: 'normal', tags: [],
    effects: [{ type: 'activate', target: { select: 'chosen', count: 1, filter: myHand },
      actions: [{ type: 'discard', side: 'self', target: { select: 'chosen' } }] }] },
  { id: 'test-cost-eats-target', name: 'Cost ăn mục tiêu', kind: 'spell', subtype: 'normal', tags: [],
    effects: [{ type: 'activate', cost: [{ type: 'discard', amount: 1, side: 'self' }],
      target: { select: 'chosen', count: 1, filter: myHand }, actions: [{ type: 'discard', side: 'self', target: { select: 'chosen' } }] }] },
  { id: 'test-cost-choose', name: 'Bỏ bài để bắn', kind: 'spell', subtype: 'normal', tags: [],
    effects: [{ type: 'activate', cost: [{ type: 'discard', side: 'self', target: { select: 'chosen', count: 1, filter: myHand } }],
      actions: [{ type: 'damage', amount: 500, side: 'opponent' }] }] },
  { id: 'test-trap-hole', name: 'Hố bẫy thử', kind: 'trap', subtype: 'normal', tags: [],
    effects: [{ type: 'activate', when: { event: 'summoned', by: 'opponent' }, actions: [{ type: 'destroy', target: { select: 'eventCard' } }] }] },
  { id: 'test-heal-trap', name: 'Hồi máu thử', kind: 'trap', subtype: 'normal', tags: [],
    effects: [{ type: 'activate', actions: [{ type: 'heal', amount: 2000, side: 'self' }] }] },
  { id: 'test-burn-quick', name: 'Đốt nhanh', kind: 'spell', subtype: 'quickplay', tags: [],
    effects: [{ type: 'activate', actions: [{ type: 'damage', amount: 1500, side: 'opponent' }] }] },
];
const db = [...CARDS, ...EXTRA];

test('Phép chọn lá trên tay mà chính nó là lá duy nhất: không kích hoạt được', () => {
  const s = scenario({ db, p0: { hand: ['test-hand-target'] } });
  expect(canActivate(s, 0, uid(s, 0, 'hand'), 0)).toBe(false);
});

test('cost lấy mất mục tiêu cuối cùng: link bị huỷ, lá vào mộ, game không kẹt', () => {
  let s = scenario({ db, p0: { hand: ['test-cost-eats-target', 'vo-tri'] } });
  const sp = uid(s, 0, 'hand');
  expect(canActivate(s, 0, sp, 0)).toBe(true);
  s = activate(s, 0, sp);
  expect(s.prompt?.kind).toBe('cost');
  s = pick(s, 0, uid(s, 0, 'hand'));
  expect([s.chain, s.prompt]).toEqual([[], null]);
  expect(s.cards[sp].zone).toBe('gy');
  expect(legalActions(s, 0).length).toBeGreaterThan(0);
});

test('cost "bỏ 1 lá bạn chọn": hỏi prompt cost, trả đúng lá đã chọn; tay trống thì không kích hoạt được', () => {
  expect(canActivate(scenario({ db, p0: { hand: ['test-cost-choose'] } }), 0, 1, 0)).toBe(false);
  let s = scenario({ db, p0: { hand: ['test-cost-choose', 'vo-tri', 'hoi-gi-noi-nay'] } });
  const [sp, a, b] = s.players[0].hand;
  s = activate(s, 0, sp);
  expect(s.prompt).toMatchObject({ kind: 'cost', player: 0, options: [a, b], min: 1, max: 1 });
  s = pick(s, 0, b);
  expect(s.cards[b].zone).toBe('gy');
  expect(s.cards[a].zone).toBe('hand');
  expect(s.prompt).toMatchObject({ kind: 'priority', player: 1 });
  s = pass(s, 1);
  expect(s.players[1].lp).toBe(7500);
});

describe('y-kien-hay: cửa sổ "đang triệu hồi"', () => {
  const mk = () => scenario({ turn: 3, p0: { hand: ['oi-doi-oi'] }, p1: { stz: [{ id: 'y-kien-hay', set: true, setTurn: 2 }] } });

  test('vô hiệu Triệu hồi thường: quái vào mộ, không có event summoned, trigger khi triệu hồi không chạy', () => {
    let s = mk();
    const m = uid(s, 0, 'hand');
    const trap = uid(s, 1, 'stz');
    s = act(s, 0, { type: 'normalSummon', uid: m, tributes: [] });
    expect(s.prompt).toMatchObject({ kind: 'priority', player: 1 });
    expect(canActivate(s, 1, trap, 0)).toBe(true);
    s = activate(s, 1, trap);
    expect(s.players[1].lp).toBe(6500);
    const r = run(s, 0, { type: 'pass' });
    expect(r.state.cards[m].zone).toBe('gy');
    expect(r.events.some(e => e.type === 'summoned')).toBe(false);
    expect(r.state.players[1].lp).toBe(6500); // oi-doi-oi không gây 500
    expect([r.state.pendingSummon, r.state.chain, r.state.prompt]).toEqual([null, [], null]);
    expect(r.state.players[0].normalSummonUsed).toBe(true);
  });

  test('đối thủ pass: triệu hồi thành công, trigger khi triệu hồi chạy', () => {
    let s = mk();
    const m = uid(s, 0, 'hand');
    s = act(s, 0, { type: 'normalSummon', uid: m, tributes: [] });
    const r = run(s, 1, { type: 'pass' });
    expect(r.events.some(e => e.type === 'summoned' && e.card === m)).toBe(true);
    expect(r.state.cards[m].zone).toBe('mmz');
    s = r.state;
    while (s.prompt?.kind === 'priority') s = pass(s, s.prompt.player);
    expect(s.players[1].lp).toBe(7500);
  });

  test('chỉ Tốc độ 3 dùng được trong cửa sổ: bẫy thường không được hỏi lúc đang triệu hồi', () => {
    const s = scenario({ db, turn: 3, p0: { hand: ['vo-tri'] }, p1: { stz: [{ id: 'test-trap-hole', set: true, setTurn: 2 }] } });
    const r = run(s, 0, { type: 'normalSummon', uid: uid(s, 0, 'hand'), tributes: [] });
    expect(r.state.pendingSummon).toBeNull();
    expect(r.events.some(e => e.type === 'summoned')).toBe(true);
  });
});

describe('cửa sổ phản hồi của đối thủ trong trạng thái mở', () => {
  const mk = () => scenario({ db, turn: 3, p0: { hand: ['vo-tri'] }, p1: { stz: [{ id: 'test-trap-hole', set: true, setTurn: 2 }] } });

  test('sau Triệu hồi thường, đối thủ được hỏi và phá được quái vừa triệu hồi', () => {
    let s = mk();
    const m = uid(s, 0, 'hand');
    s = act(s, 0, { type: 'normalSummon', uid: m, tributes: [] });
    expect(s.prompt).toMatchObject({ kind: 'priority', player: 1 });
    expect(legalActions(s, 1)).toContainEqual({ type: 'activate', uid: uid(s, 1, 'stz'), effectIndex: 0 });
    s = activate(s, 1, uid(s, 1, 'stz'));
    s = pass(s, 0);
    expect(s.cards[m].zone).toBe('gy');
  });

  test('đối thủ pass cửa sổ phản hồi: vẫn ở Main 1, người có lượt hành động tiếp', () => {
    let s = mk();
    s = act(s, 0, { type: 'normalSummon', uid: uid(s, 0, 'hand'), tributes: [] });
    s = pass(s, 1);
    expect([s.phase, s.prompt]).toEqual(['main1', null]);
    expect(legalActions(s, 0)).toContainEqual({ type: 'nextPhase' });
    s = act(s, 0, { type: 'nextPhase' });
    expect(s.phase).toBe('battle'); // event đã hết thời điểm, không hỏi lại
  });

  test('requestNextPhase hỏi đối thủ trước khi xoá event vừa xảy ra', () => {
    let s = mk();
    s = act(s, 0, { type: 'normalSummon', uid: uid(s, 0, 'hand'), tributes: [] });
    s = { ...s, prompt: null, priority: null }; // giả lập bỏ qua cửa sổ sau triệu hồi
    s = act(s, 0, { type: 'nextPhase' });
    expect(s.prompt).toMatchObject({ kind: 'priority', player: 1 });
    expect(canActivate(s, 1, uid(s, 1, 'stz'), 0)).toBe(true);
  });
});

test('LP về 0 giữa chain là thua ngay, link hồi máu bên dưới không cứu được', () => {
  let s = scenario({ db, turn: 3, p0: { stz: [{ id: 'test-burn-quick', set: true, setTurn: 2 }] },
    p1: { lp: 1000, stz: [{ id: 'test-heal-trap', set: true, setTurn: 2 }] } });
  s = act(s, 0, { type: 'nextPhase' });
  expect(s.prompt).toMatchObject({ kind: 'priority', player: 1 });
  s = activate(s, 1, uid(s, 1, 'stz')); // CL1 hồi 2000
  s = activate(s, 0, uid(s, 0, 'stz')); // CL2 1500 sát thương
  s = pass(s, 1);
  expect(s.winner).toBe(0);
  expect(s.players[1].lp).toBe(0);
});

test('B-15 · seed 120069: replay đổi mục tiêu và tiếp tục chiến đấu, không mở lại bẫy tuyên bố tấn công', () => {
  let s = scenario({ turn: 3, phase: 'battle', p0: { mmz: [{ id: 'vo-tri' }] },
    p1: { mmz: [{ id: 'oi-doi-oi' }, { id: 'bao-thu' }],
      stz: [{ id: 'ight-imma-head-out', set: true, setTurn: 2 }, { id: 'ai-muon', set: true, setTurn: 2 }] } });
  s.battleStep = 'start';
  const [o, b] = [uid(s, 1, 'mmz', 0), uid(s, 1, 'mmz', 1)];
  s = act(s, 0, { type: 'attack', attacker: uid(s, 0, 'mmz'), target: o });
  s = activate(s, 1, uid(s, 1, 'stz', 0));
  s = pick(s, 1, o);
  s = pass(s, 0);
  s = pass(s, 1); // P1 chưa dùng ai-muon ở lần tuyên bố đầu
  expect(s.prompt).toMatchObject({ kind: 'replay', player: 0 });
  const trap = uid(s, 1, 'stz', 1);
  const r = run(s, 0, { type: 'respond', promptId: s.prompt!.id, choice: [b] });
  expect(r.events.map(e => e.type)).not.toContain('attackDeclared');
  expect(r.events).toContainEqual(expect.objectContaining({ type: 'attackTargeted', player: 1, card: b }));
  expect(r.state.attack).toMatchObject({ target: b, destroyed: [{ uid: b, seq: s.cards[b].moveSeq }] });
  expect(canActivate(r.state, 1, trap, 0)).toBe(false);
});
