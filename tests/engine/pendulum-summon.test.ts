import type { CardDef } from '../../src/cards/schema';
import { applyAction, IllegalActionError } from '../../src/engine/apply';
import { hasStatic } from '../../src/engine/continuous';
import { legalActions } from '../../src/engine/legal';
import { pendulumCandidates, pendulumSummonsAllowed } from '../../src/engine/pendulum';
import type { Action, GameEvent, GameState, PlayerId } from '../../src/engine/types';
import { CARDS } from '../fixtures/cards';
import { scenario, uid } from '../helpers/scenario';

let all: GameEvent[] = [];
const act = (s: GameState, p: PlayerId, a: Action) => {
  const r = applyAction(s, p, a);
  all.push(...r.events);
  return r.state;
};
const pick = (s: GameState, ...choice: number[]) => act(s, s.prompt!.player, { type: 'respond', promptId: s.prompt!.id, choice });
const passAll = (s: GameState) => { while (s.prompt?.kind === 'priority') s = act(s, s.prompt.player, { type: 'pass' }); return s; };
const byId = (s: GameState, id: string) => Object.values(s.cards).filter(c => c.defId === id).map(c => c.uid);
const canPS = (s: GameState) => legalActions(s, 0).some(a => a.type === 'pendulumSummon');
const summon: Action = { type: 'pendulumSummon' };

// Scale 0 chỉ có trong file này: để gọi được quái sao 1 (chon-sai-nen-van-minh).
const DB: CardDef[] = [...CARDS, { id: 'scale-0', name: 'Thang 0', kind: 'monster', monsterType: 'normal', pendulum: true, pendulumScale: 0,
  level: 4, atk: 0, def: 0, tags: [], effects: [] }];

beforeEach(() => { all = []; });

test('Scale 2–7: chỉ vo-tri ở tay là ứng viên; gọi vo-tri + mission-failed (Extra Deck ngửa → EMZ) một lần, lần hai không có action', () => {
  let s = scenario({ p0: { stz: [{ id: 'quay-xe' }, null, null, null, { id: 'toi-cong-chuyen' }],
    hand: ['vo-tri', 'chon-sai-nen-van-minh', '6-7'], extraFaceUp: ['mission-failed'], deck: ['vo-tri'] } });
  const [vt, mf] = [uid(s, 0, 'hand', 0), byId(s, 'mission-failed')[0]];
  expect(pendulumSummonsAllowed(s, 0)).toBe(1);
  expect(pendulumCandidates(s, 0, [])).toEqual([vt, mf]);
  expect(canPS(s)).toBe(true);

  s = act(s, 0, summon);
  expect(s.prompt).toMatchObject({ kind: 'pendulumMonster', player: 0, options: [vt, mf], min: 1, max: 1 });
  s = pick(s, vt);
  expect(s.prompt).toMatchObject({ kind: 'zone', options: [0, 1, 2, 3, 4] });
  s = pick(s, 2);
  expect(s.prompt).toMatchObject({ kind: 'pendulumMonster', options: [mf], min: 0, max: 1 });
  s = pick(s, mf);
  expect(s.prompt).toMatchObject({ kind: 'zone', options: [5, 6] });
  s = passAll(pick(s, 5)); // hết ứng viên: tự kết thúc
  expect(s.players[0].mmz[2]).toBe(vt);
  expect(s.emz[0]).toBe(mf);
  for (const u of [vt, mf]) expect(s.cards[u]).toMatchObject({ faceUp: true, position: 'atk', pendulumSummonedTurn: 1, summonedTurn: 1 });
  expect(all.filter(e => e.type === 'pendulumSummoned').map(e => e.card)).toEqual([vt, mf]);
  expect(all.filter(e => e.type === 'specialSummoned').map(e => e.card)).toEqual([vt, mf]);
  expect(s.players[0]).toMatchObject({ pendulumSummonsThisTurn: 1, specialSummonsThisTurn: 1 });
  expect(canPS(s)).toBe(false);
});

test('Scale 1 khoảng cách (2 và 3) → không có pendulumSummon', () => {
  const s = scenario({ p0: { stz: [{ id: 'quay-xe' }, null, null, null, { id: 'mission-failed' }], hand: ['vo-tri'] } });
  expect(pendulumCandidates(s, 0, [])).toEqual([]);
  expect(canPS(s)).toBe(false);
});

test('Review Focus 1: giữ EMZ bằng link-top (không trỏ MMZ mình) → Pendulum Extra Deck không là ứng viên; seen-9-gio trỏ MMZ 1 → chỉ ô đó', () => {
  const side = (link: string) => scenario({ p0: { stz: [{ id: 'quay-xe' }, null, null, null, { id: 'toi-cong-chuyen' }],
    emz: [{ id: link }], hand: ['vo-tri'], extraFaceUp: ['mission-failed'] } });
  let s = side('link-top');
  const [vt, mf] = [uid(s, 0, 'hand', 0), byId(s, 'mission-failed')[0]];
  expect(pendulumCandidates(s, 0, [])).toEqual([vt]);

  s = side('seen-9-gio');
  expect(pendulumCandidates(s, 0, [])).toEqual([vt, mf]);
  s = act(s, 0, summon);
  s = pick(s, mf); // chỉ một ô (MMZ 1): không hỏi zone
  expect(s.prompt).toMatchObject({ kind: 'pendulumMonster', options: [vt], min: 0 });
  s = pick(s, vt);
  expect(s.prompt).toMatchObject({ kind: 'zone', options: [0, 2, 3, 4] });
  s = passAll(pick(s, 0));
  expect(s.players[0].mmz[1]).toBe(mf);
  expect(s.players[0].mmz[0]).toBe(vt);
});

test('toi-cong-chuyen được triệu hồi Pendulum → quái Lật Kèo +500; chon-sai-nen-van-minh → chọn quái đối thủ đổi thế', () => {
  let s = scenario({ p0: { stz: [{ id: 'quay-xe' }, null, null, null, { id: '6-7' }], hand: ['toi-cong-chuyen'], mmz: [{ id: 'mission-failed' }] } });
  const [tcc, mf] = [uid(s, 0, 'hand', 0), uid(s, 0, 'mmz', 0)];
  s = act(s, 0, summon); // 6-7 ở ô phải: Scale 7 → sao 3–6
  s = pick(s, tcc);
  s = passAll(pick(s, 1));
  expect(s.cards[tcc].zone).toBe('mmz');
  expect(s.cards[tcc].mods.map(m => m.value)).toEqual([500]);
  expect(s.cards[mf].mods.map(m => m.value)).toEqual([500]);

  s = scenario({ db: DB, p0: { stz: [{ id: 'scale-0' }, null, null, null, { id: 'quay-xe' }], hand: ['chon-sai-nen-van-minh'] },
    p1: { mmz: [{ id: 'vo-tri' }] } });
  const cs = uid(s, 0, 'hand', 0);
  const opp = uid(s, 1, 'mmz', 0);
  s = act(s, 0, summon);
  s = pick(s, cs);
  s = pick(s, 0);
  s = passAll(s);
  expect(s.prompt).toMatchObject({ kind: 'target', player: 0, options: [opp] });
  s = passAll(pick(s, opp));
  expect(s.cards[opp].position).toBe('def');
});

test('san-khau khi LP thấp hơn: triệu hồi Pendulum 2 lần; quái Lật Kèo vừa triệu hồi Pendulum không bị phá trong chiến đấu lượt này', () => {
  let s = scenario({ turn: 3, p0: { lp: 4000, field: 'san-khau', stz: [{ id: 'quay-xe' }, null, null, null, { id: 'toi-cong-chuyen' }],
    hand: ['mission-failed', 'vo-tri'] }, p1: { mmz: [{ id: 'vo-tri' }] } });
  const [mf, vt] = [uid(s, 0, 'hand', 0), uid(s, 0, 'hand', 1)];
  expect(pendulumSummonsAllowed(s, 0)).toBe(2);
  s = act(s, 0, summon);
  s = pick(s, mf);
  s = pick(s, 0);
  s = passAll(pick(s)); // trả lời rỗng: xong
  expect(s.cards[mf].zone).toBe('mmz');
  expect(canPS(s)).toBe(true);
  s = act(s, 0, summon);
  s = pick(s, vt);
  s = passAll(pick(s, 1));
  expect(s.players[0].pendulumSummonsThisTurn).toBe(2);
  expect(canPS(s)).toBe(false);

  expect(hasStatic(s, mf, 'cannotBeDestroyedByBattle')).toBe(true);
  expect(hasStatic(s, vt, 'cannotBeDestroyedByBattle')).toBe(false); // không phải Lật Kèo
  s = act(s, 0, { type: 'nextPhase' });
  s = passAll(s);
  expect(s.phase).toBe('battle');
  const opp = uid(s, 1, 'mmz', 0);
  s = passAll(act(s, 0, { type: 'attack', attacker: mf, target: opp })); // 1300 đánh 1900
  expect(s.cards[mf].zone).toBe('mmz');

  // Lượt sau: không còn là "được triệu hồi Pendulum lượt này".
  const next = structuredClone(s);
  next.turn = 5;
  expect(hasStatic(next, mf, 'cannotBeDestroyedByBattle')).toBe(false);
});

test.each([false, true])('B-16 · seed 1: nhóm Pendulum bị vô hiệu → cả nhóm vào mộ (gọi Pendulum từ Extra: %s)', fromExtra => {
  let s = scenario({ turn: 3, p0: { stz: [{ id: 'quay-xe' }, null, null, null, { id: 'toi-cong-chuyen' }],
    hand: fromExtra ? ['vo-tri'] : ['vo-tri', 'mission-failed'], extraFaceUp: fromExtra ? ['mission-failed'] : [],
    deck: ['vo-tri', 'vo-tri'] },
  p1: { stz: [null, { id: 'y-kien-hay', set: true, setTurn: 2 }] } });
  const vt = uid(s, 0, 'hand');
  const mf = fromExtra ? uid(s, 0, 'extra') : uid(s, 0, 'hand', 1);
  const ykh = uid(s, 1, 'stz', 1);
  s = act(s, 0, summon);
  s = pick(s, vt);
  s = pick(s, 0);
  s = pick(s, mf);
  s = pick(s, fromExtra ? 5 : 1);
  expect(s.prompt).toMatchObject({ kind: 'priority', player: 1 });
  s = act(s, 1, { type: 'activate', uid: ykh, effectIndex: 0 });
  s = passAll(s);
  expect(s.cards[vt].zone).toBe('gy');
  expect(s.cards[mf].zone).toBe('gy');
  expect(all.some(e => e.type === 'leftField' && (e.card === mf || e.card === vt))).toBe(false);
  expect(all.filter(e => e.type === 'destroyed').map(e => e.card)).toEqual(expect.arrayContaining([vt, mf]));
  expect(all.some(e => e.type === 'pendulumSummoned')).toBe(false);
  expect(s.players[0]).toMatchObject({ pendulumSummonsThisTurn: 1, specialSummonsThisTurn: 0 }); // bị vô hiệu: lượt Pendulum đã dùng, nhưng không tính Special Summon
  expect(canPS(s)).toBe(false);
});

test('P1 có y-kien-hay nhưng bỏ qua → triệu hồi Pendulum 2 quái thành công, tính đúng một Special Summon', () => {
  let s = scenario({ turn: 3, p0: { stz: [{ id: 'quay-xe' }, null, null, null, { id: 'toi-cong-chuyen' }],
    hand: ['vo-tri', 'mission-failed'] },
  p1: { stz: [null, { id: 'y-kien-hay', set: true, setTurn: 2 }] } });
  const [vt, mf] = [uid(s, 0, 'hand', 0), uid(s, 0, 'hand', 1)];
  s = pick(pick(pick(pick(act(s, 0, summon), vt), 0), mf), 1);
  expect(s.prompt).toMatchObject({ kind: 'priority', player: 1 });
  expect(s.players[0].specialSummonsThisTurn).toBe(0); // chưa thành công thì chưa tính
  s = passAll(s);
  expect(s.cards[vt].zone).toBe('mmz');
  expect(s.players[0]).toMatchObject({ pendulumSummonsThisTurn: 1, specialSummonsThisTurn: 1 });
});

test('lựa chọn không có trong options, pendulumSummon ở Battle Phase hoặc khi chain chưa xong → IllegalActionError', () => {
  let s = scenario({ turn: 3, p0: { stz: [{ id: 'quay-xe' }, null, null, null, { id: 'toi-cong-chuyen' }],
    hand: ['vo-tri', 'chon-sai-nen-van-minh', 'mission-failed'] } });
  const cs = uid(s, 0, 'hand', 1);
  const s1 = act(s, 0, summon);
  expect(() => pick(s1, cs)).toThrow(IllegalActionError);

  const battle = structuredClone(s);
  battle.phase = 'battle';
  battle.battleStep = 'start';
  expect(() => act(battle, 0, summon)).toThrow(IllegalActionError);

  // Chain còn link chưa resolve (không có prompt nào đang chờ).
  s.chain.push({ uid: uid(s, 0, 'stz', 0), effectIndex: -1, controller: 0, speed: 1, targets: [], targetSeqs: [], negated: false });
  expect(() => act(s, 0, summon)).toThrow(IllegalActionError);
});
