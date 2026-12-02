// AUDIT §2 Triệu hồi, §3 Đổi thế.
import { IllegalActionError } from '../../src/engine/apply';
import { legalActions } from '../../src/engine/legal';
import { scenario, uid } from '../helpers/scenario';
import { act, DB, next } from './_util';

const main = (spec: Parameters<typeof scenario>[0]) => scenario({ db: DB, turn: 3, phase: 'main1', ...spec });

// [PR] "You can Normal Summon or Set only once per turn"; Set quái dùng chung lượt đó.
test('§2.1 Triệu hồi thường / Úp quái: tổng cộng 1 lần mỗi lượt', () => {
  let s = main({ p0: { hand: ['vo-tri', 'hoi-gi-noi-nay'] } });
  s = act(s, 0, { type: 'set', uid: uid(s, 0, 'hand', 0), tributes: [] });
  expect(() => act(s, 0, { type: 'normalSummon', uid: uid(s, 0, 'hand', 0), tributes: [] })).toThrow(IllegalActionError);
});

// [PR] Tribute Summon: sao 5–6 tế 1, sao ≥ 7 tế 2; Tribute Summon cũng là Normal Summon.
test('§2.2 sao 5 cần đúng 1 vật tế, sao 7 cần đúng 2', () => {
  const s = main({ p0: { hand: ['r-l5', 'r-l7'], mmz: [{ id: 'vo-tri' }, { id: 'thi' }] } });
  const [l5, l7, a, b] = [uid(s, 0, 'hand', 0), uid(s, 0, 'hand', 1), uid(s, 0, 'mmz', 0), uid(s, 0, 'mmz', 1)];
  expect(() => act(s, 0, { type: 'normalSummon', uid: l5, tributes: [] })).toThrow(IllegalActionError);
  expect(() => act(s, 0, { type: 'normalSummon', uid: l7, tributes: [a] })).toThrow(IllegalActionError);
  const t = act(s, 0, { type: 'normalSummon', uid: l7, tributes: [a, b] });
  expect([t.cards[l7].zone, t.cards[a].zone, t.cards[b].zone]).toEqual(['mmz', 'gy', 'gy']);
});

// [PR] Set: úp mặt xuống ở thế thủ.
test('§2.3 Úp quái: mặt úp, thế thủ', () => {
  const s0 = main({ p0: { hand: ['vo-tri'] } });
  const u = uid(s0, 0, 'hand');
  const s = act(s0, 0, { type: 'set', uid: u, tributes: [] });
  expect([s.cards[u].faceUp, s.cards[u].position]).toEqual([false, 'def']);
});

// [PR] Flip Summon: "You cannot Flip Summon a monster the turn it was Set".
test('§2.4 không Triệu hồi lật được quái úp trong lượt này; lượt sau thì được và ra thế công', () => {
  let s = main({ p0: { hand: ['vo-tri'] } });
  const u = uid(s, 0, 'hand');
  s = act(s, 0, { type: 'set', uid: u, tributes: [] });
  expect(legalActions(s, 0).some(a => a.type === 'flipSummon')).toBe(false);
  s.turn = 5; // lượt sau của P0
  s = act(s, 0, { type: 'flipSummon', uid: u });
  expect([s.cards[u].faceUp, s.cards[u].position]).toEqual([true, 'atk']);
});

// [PR] Change Battle Position: 1 lần/lượt, không đổi lượt quái được triệu hồi/úp, không đổi sau khi quái đã tấn công;
// quái vừa Triệu hồi lật không đổi thế được nữa trong lượt đó.
test('§3.1 đổi thế: không ở lượt triệu hồi; lượt sau 1 lần; Triệu hồi lật xong không đổi thêm', () => {
  let s = main({ p0: { mmz: [{ id: 'vo-tri', summonedTurn: 3 }, { id: 'thi', faceDown: true }] } });
  const [a, b] = [uid(s, 0, 'mmz', 0), uid(s, 0, 'mmz', 1)];
  s.cards[b].setTurn = 1;
  expect(() => act(s, 0, { type: 'changePosition', uid: a })).toThrow(IllegalActionError);
  s.turn = 5;
  s = act(s, 0, { type: 'changePosition', uid: a });
  expect(() => act(s, 0, { type: 'changePosition', uid: a })).toThrow(IllegalActionError);
  s = act(s, 0, { type: 'flipSummon', uid: b });
  expect(() => act(s, 0, { type: 'changePosition', uid: b })).toThrow(IllegalActionError);
});

// [PR]: quái úp chỉ đổi sang ngửa bằng Triệu hồi lật, không dùng "đổi thế" để lật.
test('§3.2 quái úp không có action đổi thế (chỉ Triệu hồi lật)', () => {
  const s = main({ p0: { mmz: [{ id: 'vo-tri', faceDown: true }] } });
  s.cards[uid(s, 0, 'mmz')].setTurn = 1;
  expect(legalActions(s, 0).filter(a => 'uid' in a && a.uid === uid(s, 0, 'mmz')).map(a => a.type)).toEqual(['flipSummon']);
});

// [PR]: "A monster that has attacked cannot change its battle position that turn".
test('§3.3 quái đã tấn công không đổi thế được ở Main Phase 2', () => {
  let s = scenario({ db: DB, turn: 3, phase: 'battle', p0: { mmz: [{ id: 'vo-tri' }] } });
  s.battleStep = 'start';
  const a = uid(s, 0, 'mmz');
  s = act(s, 0, { type: 'attack', attacker: a, target: null });
  s = next(s);
  expect(s.battleStep).toBe('end');
  s = next(s);
  expect(s.phase).toBe('main2');
  expect(() => act(s, 0, { type: 'changePosition', uid: a })).toThrow(IllegalActionError);
});

// [YP] Summoning sickness – Yu-Gi-Oh! không có: quái vừa Triệu hồi (kể cả Đặc biệt) tấn công được ngay lượt đó.
test('§2.5 quái vừa được Triệu hồi tấn công được ngay trong lượt', () => {
  let s = main({ p0: { hand: ['vo-tri'] } });
  const u = uid(s, 0, 'hand');
  s = act(s, 0, { type: 'normalSummon', uid: u, tributes: [] });
  s = next(s);
  expect(legalActions(s, 0)).toContainEqual({ type: 'attack', attacker: u, target: null });
});

// [PR]: quái Ritual / Extra Deck không Triệu hồi thường được.
test('§2.6 quái Ritual trên tay không Triệu hồi thường / úp được', () => {
  const s = main({ p0: { hand: ['cot-song'], mmz: [{ id: 'vo-tri' }, { id: 'thi' }] } });
  expect(legalActions(s, 0).some(a => (a.type === 'normalSummon' || a.type === 'set') && a.uid === uid(s, 0, 'hand'))).toBe(false);
});

// [PR] Tribute: được tế quái úp và quái ở Extra Monster Zone.
test('§2.7 tế được quái úp', () => {
  const s0 = main({ p0: { hand: ['r-l5'], mmz: [{ id: 'vo-tri', faceDown: true }] } });
  const s = act(s0, 0, { type: 'normalSummon', uid: uid(s0, 0, 'hand'), tributes: [uid(s0, 0, 'mmz')] });
  expect(s.cards[uid(s0, 0, 'hand')].zone).toBe('mmz');
});
