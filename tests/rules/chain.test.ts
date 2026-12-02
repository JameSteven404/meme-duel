// AUDIT §5 Chain, §6 loại hiệu ứng, §7 Phép/Bẫy.
import { canActivate } from '../../src/engine/activate';
import { moveCard } from '../../src/engine/zones';
import { IllegalActionError } from '../../src/engine/apply';
import { CARD_DB } from '../../src/game/decks';
import { scenario, uid } from '../helpers/scenario';
import { act, activate, DB, lp, next, pass, passAll, pick } from './_util';

const main = (spec: Parameters<typeof scenario>[0]) => scenario({ db: DB, turn: 3, phase: 'main1', ...spec });

// [PR] Spell Speed: Tốc độ 1 không bao giờ chain được; Tốc độ 2 chain lên 1/2; chỉ Tốc độ 3 chain lên 3.
test('§5.1 Phép thường (Tốc độ 1) không phản hồi được chain', () => {
  let s = main({ p0: { hand: ['khau-nghiep', 'khau-nghiep'] } });
  s = activate(s, 0, uid(s, 0, 'hand', 0));
  s = pass(s, 1);
  // Chỉ khi P0 có thứ gì Tốc độ ≥ 2 thì mới được hỏi; Phép thường thì không.
  expect(s.chain.length === 0 || !canActivate(s, 0, uid(s, 0, 'hand', 0), 0)).toBe(true);
});

test('§5.2 Tốc độ 2 không chain lên Bẫy Phản (Tốc độ 3)', () => {
  const s = main({ p1: { stz: [{ id: 'dinh-noc', set: true, setTurn: 1 }], mmz: [{ id: 'vo-tri' }] } });
  s.chain.push({ uid: uid(s, 1, 'mmz'), effectIndex: 0, controller: 0, speed: 3, targets: [], targetSeqs: [], negated: false });
  s.priority = 1;
  expect(canActivate(s, 1, uid(s, 1, 'stz'), 0)).toBe(false);
});

// [MD] sau khi một người kích hoạt, đối thủ được hỏi phản hồi trước; hai lần pass liên tiếp thì chain resolve.
test('§5.3 kích hoạt xong đối thủ được ưu tiên trước; chain resolve ngược (link cuối trước)', () => {
  let s = main({ p0: { hand: ['dinh-noc'], mmz: [{ id: 'vo-tri' }] }, p1: { stz: [{ id: 'r-destroy-trap', set: true, setTurn: 1 }] } });
  const m = uid(s, 0, 'mmz');
  s = activate(s, 0, uid(s, 0, 'hand'));
  s = pick(s, 0, m);
  expect(s.prompt).toMatchObject({ kind: 'priority', player: 1 });
  s = activate(s, 1, uid(s, 1, 'stz'));
  s = pick(s, 1, m);
  s = passAll(s);
  // Link 2 (phá) resolve trước → link 1 (đinh nóc) mất mục tiêu, không làm gì, vẫn vào mộ.
  expect([s.cards[m].zone, s.chain.length, s.players[0].gy.length]).toEqual(['gy', 0, 2]);
});

// [PR] Cost trả lúc kích hoạt, dù sau đó kích hoạt bị vô hiệu.
test('§5.4 cost trả khi kích hoạt; bị vô hiệu vẫn mất cost', () => {
  let s = main({ p0: { hand: ['test-cost-spell'] }, p1: { stz: [{ id: 'ai-hoi-trap', set: true, setTurn: 1 }] } });
  s = activate(s, 0, uid(s, 0, 'hand'));
  expect(s.players[0].lp).toBe(6500);
  s = activate(s, 1, uid(s, 1, 'stz'));
  s = passAll(s);
  expect(lp(s)).toEqual([6500, 8000]);
});

// [YP] Missing the timing – trigger tuỳ chọn "khi … (When)" lỡ thời điểm nếu sự kiện không phải việc cuối cùng; "nếu … (If)" thì không.
test.each([['r-opt-when', false], ['r-opt-if', true]] as const)('§5.5 %s bị gửi xuống mộ giữa hiệu ứng (rồi bốc) → kích hoạt: %s', (id, fires) => {
  let s = main({ p0: { hand: ['r-send-draw'], mmz: [{ id }], deck: ['vo-tri'] } });
  s = activate(s, 0, uid(s, 0, 'hand'));
  s = pick(s, 0, uid(s, 0, 'mmz'));
  s = passAll(s);
  const asked = s.prompt?.kind === 'optionalTrigger';
  expect(asked).toBe(fires);
});

// [PR] SEGOC: bắt buộc của người có lượt → bắt buộc của đối thủ → tuỳ chọn người có lượt → tuỳ chọn đối thủ.
test('§5.6 SEGOC: trigger bắt buộc hai bên cùng lúc → link 1 của người có lượt', () => {
  let s = scenario({ db: DB, turn: 3, phase: 'battle', p0: { mmz: [{ id: 'bao-thu' }] }, p1: { mmz: [{ id: 'bao-thu' }] } });
  s.battleStep = 'start';
  s = act(s, 0, { type: 'attack', attacker: uid(s, 0, 'mmz'), target: uid(s, 1, 'mmz') });
  expect(s.chain.map(l => l.controller)).toEqual([0, 1]);
});

// [PR]: mục tiêu đã rời sân (hoặc không còn hợp lệ) lúc resolve thì hiệu ứng không áp lên nó.
test('§5.7 mục tiêu biến mất trước khi resolve → hiệu ứng không áp dụng', () => {
  let s = main({ p0: { mmz: [{ id: 'vo-tri' }], hand: ['dinh-noc'] }, p1: { hand: [], stz: [{ id: 'r-destroy-trap', set: true, setTurn: 1 }] } });
  const m = uid(s, 0, 'mmz');
  s = activate(s, 0, uid(s, 0, 'hand'));
  s = pick(s, 0, m);
  s = activate(s, 1, uid(s, 1, 'stz'));
  s = pick(s, 1, m);
  s = passAll(s);
  expect(s.cards[m].mods).toEqual([]);
});

// [PR] Trap: phải úp trước, không kích hoạt trong lượt úp; lượt sau dùng được kể cả lượt đối thủ. Không kích hoạt từ tay.
test('§7.1 Bẫy: không từ tay; úp lượt này chưa dùng; lượt sau (của đối thủ) dùng được', () => {
  const s = main({ p0: { hand: ['r-destroy-trap'], stz: [{ id: 'r-destroy-trap', set: true, setTurn: 3 }], mmz: [{ id: 'vo-tri' }] } });
  expect(canActivate(s, 0, uid(s, 0, 'hand'), 0)).toBe(false);
  expect(canActivate(s, 0, uid(s, 0, 'stz'), 0)).toBe(false);
  const t = scenario({ db: DB, turn: 4, turnPlayer: 1, phase: 'main1', p0: { stz: [{ id: 'r-destroy-trap', set: true, setTurn: 3 }] }, p1: { mmz: [{ id: 'vo-tri' }] } });
  t.priority = 0;
  expect(canActivate(t, 0, uid(t, 0, 'stz'), 0)).toBe(true);
});

// [PR] Quick-Play: từ tay chỉ trong lượt mình; úp thì không dùng trong lượt úp.
test('§7.2 Phép Nhanh: từ tay chỉ lượt mình; úp lượt này chưa dùng được', () => {
  const s = main({ p0: { mmz: [{ id: 'vo-tri' }], stz: [{ id: 'dinh-noc', set: true, setTurn: 3 }] }, p1: { hand: ['dinh-noc'] } });
  expect(canActivate(s, 0, uid(s, 0, 'stz'), 0)).toBe(false);
  s.priority = 1;
  expect(canActivate(s, 1, uid(s, 1, 'hand'), 0)).toBe(false);
});

// [PR]: Phép thường úp có thể kích hoạt ngay trong lượt úp (Tốc độ 1, Main Phase, trạng thái mở).
test('§7.3 Phép thường úp kích hoạt được ngay lượt úp', () => {
  let s = main({ p0: { hand: ['khau-nghiep'] } });
  const u = uid(s, 0, 'hand');
  s = act(s, 0, { type: 'setSpellTrap', uid: u });
  expect([s.cards[u].zone, s.cards[u].faceUp]).toEqual(['stz', false]);
  expect(canActivate(s, 0, u, 0)).toBe(true);
});

// [PR] Field Spell: mỗi bên 1 Phép Môi Trường; kích hoạt lá mới thì lá cũ vào mộ.
test('§7.4 Phép Môi Trường mới thay lá cũ (lá cũ vào mộ)', () => {
  let s = main({ p0: { field: 'group-anti-fan', hand: ['group-anti-fan'] } });
  const old = uid(s, 0, 'field');
  s = activate(s, 0, uid(s, 0, 'hand'));
  s = passAll(s);
  expect([s.cards[old].zone, s.players[0].field !== null]).toEqual(['gy', true]);
});

// [PR] Continuous Spell ở lại sân; Normal Spell vào mộ sau khi resolve.
test('§7.5 Phép Duy trì ở lại sân, Phép thường vào mộ', () => {
  let s = main({ p0: { hand: ['cuoi-trong-dau-kho', 'khau-nghiep'] } });
  const [c, n] = [uid(s, 0, 'hand', 0), uid(s, 0, 'hand', 1)];
  s = passAll(activate(s, 0, c));
  s = passAll(activate(s, 0, n));
  expect([s.cards[c].zone, s.cards[n].zone]).toEqual(['stz', 'gy']);
});

// [PR] Equip Spell: chọn 1 quái ngửa lúc kích hoạt, ở lại sân gắn với quái đó; quái rời sân (hoặc úp) thì Phép Trang bị bị phá.
test('§7.6 Phép Trang bị: quái được trang bị rời sân → Phép Trang bị bị phá', () => {
  let s = main({ p0: { hand: ['r-equip', 'r-destroy-quick'], mmz: [{ id: 'vo-tri' }] }, p1: { mmz: [{ id: 'thi' }], stz: [{ id: 'r-destroy-trap', set: true, setTurn: 1 }] } });
  const [e, m] = [uid(s, 0, 'hand', 0), uid(s, 0, 'mmz')];
  s = activate(s, 0, e);
  s = pick(s, 0, m);
  s = passAll(s);
  expect([s.cards[e].zone, s.cards[e].equippedTo]).toEqual(['stz', m]);
  const faceDown = structuredClone(s);
  const lost = moveCard(faceDown, m, 'mmz', { faceUp: false, index: 1 });
  expect(lost).toContainEqual(expect.objectContaining({ type: 'destroyed', card: e }));
  expect(faceDown.cards[m].mods).toHaveLength(0);
  s = next(s); // xin đổi pha: P1 có quyền dùng bẫy
  s = activate(s, 1, uid(s, 1, 'stz'));
  s = pick(s, 1, m);
  s = passAll(s);
  expect(s.cards[e].zone).toBe('gy');
});

// [PR] Ignition: chỉ ở Main Phase, khi chain trống, của người có lượt.
test('§6.1 Ignition chỉ dùng ở Main Phase', () => {
  const s = scenario({ db: DB, turn: 3, phase: 'battle', p0: { mmz: [{ id: 'r-ignition' }], deck: ['vo-tri'] } });
  s.battleStep = 'start';
  expect(canActivate(s, 0, uid(s, 0, 'mmz'), 0)).toBe(false);
  s.phase = 'main1'; s.battleStep = null;
  expect(canActivate(s, 0, uid(s, 0, 'mmz'), 0)).toBe(true);
});

// [PR] Quick Effect: Tốc độ 2, dùng được lượt đối thủ; quái úp không dùng hiệu ứng.
test('§6.2 Quick Effect dùng được ở lượt đối thủ; quái úp thì không', () => {
  const s = scenario({ db: DB, turn: 4, turnPlayer: 1, phase: 'main1', p0: { mmz: [{ id: 'r-quick-atk' }, { id: 'r-quick-atk', faceDown: true }] } });
  s.priority = 0;
  expect(canActivate(s, 0, uid(s, 0, 'mmz', 0), 0)).toBe(true);
  expect(canActivate(s, 0, uid(s, 0, 'mmz', 1), 0)).toBe(false);
});

// [PR] Discard: "bỏ 1 lá" (không ghi ngẫu nhiên) thì người bỏ tự chọn lá.
test('§6.3 hiệu ứng "bỏ 1 lá" cho người chơi chọn lá nào', () => {
  let s = main({ p0: { hand: ['r-discard', 'vo-tri', 'thi'] } });
  s = activate(s, 0, uid(s, 0, 'hand', 0));
  s = passAll(s);
  expect(s.prompt).toMatchObject({ player: 0, min: 1, max: 1 });
  const chosen = s.players[0].hand[0];
  s = pick(s, 0, chosen);
  expect([s.cards[chosen].zone, s.chain.length, s.phase]).toEqual(['gy', 0, 'main1']);
});

// [PR] Targeting / [YP] Target: chỉ hiệu ứng ghi "chọn mục tiêu" mới chọn lúc kích hoạt. "Bốc 2 lá, rồi bỏ 1 lá" chọn lá bỏ lúc resolve,
// sau khi bốc, và được bỏ chính lá vừa bốc. Engine coi mọi `select: 'chosen'` kèm filter trong actions là mục tiêu chọn lúc kích hoạt
// (activate.ts targetSpec), nên lá thật "Tuyệt đối điện ảnh" bắt chọn lá bỏ trước khi bốc.
test('§6.5 "Tuyệt đối điện ảnh" (dữ liệu thật): chọn lá bỏ sau khi bốc, được bỏ lá vừa bốc', () => {
  let s = scenario({ db: Object.values(CARD_DB), turn: 3, phase: 'main1', p0: { hand: ['tuyet-doi-dien-anh', 'vo-tri'], deck: ['bao-thu', 'vo-tri'] } });
  s = activate(s, 0, uid(s, 0, 'hand', 0));
  expect(s.prompt?.kind).not.toBe('target'); // không hỏi lá bỏ lúc kích hoạt
  s = passAll(s);
  const drawn = s.players[0].hand.filter(u => s.cards[u].defId === 'bao-thu');
  expect(drawn).toHaveLength(1);
  expect(s.prompt?.options).toEqual(expect.arrayContaining(drawn));
  s = pick(s, 0, drawn[0]);
  expect([s.cards[drawn[0]].zone, s.chain.length]).toEqual(['gy', 0]);
});

// [PR]: hiệu ứng 1 lần/lượt.
test('§6.4 hiệu ứng 1 lần/lượt không dùng lần 2', () => {
  let s = main({ p0: { mmz: [{ id: 'cot-song' }], gy: ['thu-hai'] } });
  const c = uid(s, 0, 'mmz');
  s = passAll(activate(s, 0, c));
  if (s.prompt?.kind === 'target') s = passAll(pick(s, 0, s.prompt.options[0]));
  expect(canActivate(s, 0, c, 0)).toBe(false);
});

// [PR] cửa sổ triệu hồi: trong lúc đang Triệu hồi thường chỉ hiệu ứng vô hiệu việc triệu hồi (Bẫy Phản) dùng được.
test('§5.8 đang Triệu hồi thường: Bẫy Phản dùng được, bẫy thường thì phải đợi triệu hồi xong', () => {
  let s = main({ p0: { hand: ['vo-tri'] }, p1: { stz: [{ id: 'y-kien-hay', set: true, setTurn: 1 }, { id: 'r-destroy-trap', set: true, setTurn: 1 }] } });
  s = act(s, 0, { type: 'normalSummon', uid: uid(s, 0, 'hand'), tributes: [] });
  expect(s.prompt).toMatchObject({ kind: 'priority', player: 1 });
  expect(canActivate(s, 1, uid(s, 1, 'stz', 1), 0)).toBe(false);
  expect(canActivate(s, 1, uid(s, 1, 'stz', 0), 0)).toBe(true);
});

test('§5.9 hai bên cùng pass liên tiếp mới resolve; trả lời rồi pass lại thì đếm lại', () => {
  let s = main({ p0: { hand: ['khau-nghiep'] }, p1: { stz: [{ id: 'dinh-noc', set: true, setTurn: 1 }], mmz: [{ id: 'vo-tri' }] } });
  s = activate(s, 0, uid(s, 0, 'hand'));
  s = activate(s, 1, uid(s, 1, 'stz'));
  s = pick(s, 1, uid(s, 1, 'mmz'));
  expect(s.chain.length).toBe(2);
  s = passAll(s);
  expect([s.chain.length, s.players[1].lp]).toEqual([0, 7200]);
});

test('§7.7 kích hoạt Phép từ tay khi đã đầy 5 ô Phép/Bẫy thì không được (trừ Phép Môi Trường)', () => {
  const full = Array(5).fill({ id: 'r-destroy-trap', set: true, setTurn: 1 });
  const s = main({ p0: { hand: ['khau-nghiep', 'group-anti-fan'], stz: full } });
  expect(canActivate(s, 0, uid(s, 0, 'hand', 0), 0)).toBe(false);
  expect(canActivate(s, 0, uid(s, 0, 'hand', 1), 0)).toBe(true);
  expect(() => act(s, 0, { type: 'setSpellTrap', uid: uid(s, 0, 'hand', 0) })).toThrow(IllegalActionError);
});
