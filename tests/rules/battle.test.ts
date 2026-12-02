// AUDIT §4 Battle Phase và Damage Step.
import { canActivate } from '../../src/engine/activate';
import { IllegalActionError } from '../../src/engine/apply';
import { REPLAY_CANCEL, REPLAY_DIRECT } from '../../src/engine/battle';
import { legalActions } from '../../src/engine/legal';
import type { GameState } from '../../src/engine/types';
import { scenario, uid } from '../helpers/scenario';
import { act, activate, DB, lp, pass, passAll, pick } from './_util';

const bp = (spec: Parameters<typeof scenario>[0]) => {
  const s = scenario({ db: DB, turn: 3, phase: 'battle', ...spec });
  s.battleStep = 'start';
  return s;
};
const attack = (s: GameState, attacker: number, target: number | null) => act(s, 0, { type: 'attack', attacker, target });

// [PR] Damage Step: chỉ ATK > DEF mới phá quái thủ; không sát thương trừ khi có xuyên thủ; ATK < DEF người tấn công chịu chênh lệch.
test('§4.1 công đánh thủ: thấp hơn DEF → người tấn công chịu chênh lệch, không ai bị phá', () => {
  let s = bp({ p0: { mmz: [{ id: 'hoi-gi-noi-nay' }] }, p1: { mmz: [{ id: 'thi', pos: 'def' }] } });
  const [a, t] = [uid(s, 0, 'mmz'), uid(s, 1, 'mmz')];
  s = attack(s, a, t);
  expect([s.cards[a].zone, s.cards[t].zone, ...lp(s)]).toEqual(['mmz', 'mmz', 7900, 8000]);
});

// [PR]: hai quái công 0 ATK đánh nhau không bị phá.
test('§4.2 0 ATK đấu 0 ATK: không bị phá, không sát thương', () => {
  let s = bp({ p0: { mmz: [{ id: 'r-zero' }] }, p1: { mmz: [{ id: 'r-zero' }] } });
  s = attack(s, uid(s, 0, 'mmz'), uid(s, 1, 'mmz'));
  expect([s.players[0].mmz[0] !== null, s.players[1].mmz[0] !== null, ...lp(s)]).toEqual([true, true, 8000, 8000]);
});

// [PR] Direct attack: chỉ khi đối thủ không có quái (kể cả quái úp).
test('§4.3 đối thủ chỉ có quái úp vẫn không tấn công trực tiếp được', () => {
  const s = bp({ p0: { mmz: [{ id: 'vo-tri' }] }, p1: { mmz: [{ id: 'thi', faceDown: true }] } });
  expect(() => attack(s, uid(s, 0, 'mmz'), null)).toThrow(IllegalActionError);
});

// [PR]: chỉ quái thế công ngửa mới tấn công; mỗi quái 1 lần/lượt.
test('§4.4 quái thế thủ không tấn công; quái đã tấn công không tấn công lần 2', () => {
  let s = bp({ p0: { mmz: [{ id: 'vo-tri' }, { id: 'thi', pos: 'def' }] } });
  const [a, d] = [uid(s, 0, 'mmz', 0), uid(s, 0, 'mmz', 1)];
  expect(() => attack(s, d, null)).toThrow(IllegalActionError);
  s = attack(s, a, null);
  expect(() => attack(s, a, null)).toThrow(IllegalActionError);
});

// [PR] "If a face-down Defense Position monster is attacked, it is flipped face-up … Flip effects activate after damage calculation".
test('§4.5 tấn công quái úp: lật ngửa, tính theo DEF, hiệu ứng Lật kích hoạt sau tính sát thương', () => {
  let s = bp({ p0: { mmz: [{ id: 'hoi-gi-noi-nay' }] }, p1: { mmz: [{ id: 'test-flip', faceDown: true }, { id: 'vo-tri' }] } });
  const [a, t] = [uid(s, 0, 'mmz'), uid(s, 1, 'mmz', 0)];
  s = attack(s, a, t);
  expect([s.damageStep, s.cards[t].zone]).toEqual(['afterCalc', 'mmz']);
  expect(s.chain.map(l => l.uid)).toEqual([t]); // hiệu ứng Lật lên chain dù quái đã bị phá
});

// [PR] Replay: số quái bên bị tấn công thay đổi trước Damage Step → chọn lại mục tiêu, tấn công trực tiếp nếu hết quái, hoặc thôi.
test('§4.6 replay: mục tiêu bị phá ở Battle Step → hỏi chọn lại (có trực tiếp, có huỷ)', () => {
  let s = bp({ p0: { mmz: [{ id: 'vo-tri' }] }, p1: { mmz: [{ id: 'thi' }], stz: [{ id: 'r-destroy-trap', set: true, setTurn: 1 }] } });
  const [a, t] = [uid(s, 0, 'mmz'), uid(s, 1, 'mmz')];
  s = attack(s, a, t);
  if (s.prompt?.player === 0) s = pass(s, 0);
  s = activate(s, 1, uid(s, 1, 'stz'));
  s = pick(s, 1, t);
  s = passAll(s);
  expect(s.prompt).toMatchObject({ kind: 'replay', player: 0 });
  expect(s.prompt!.options).toEqual(expect.arrayContaining([REPLAY_DIRECT, REPLAY_CANCEL]));
  s = pick(s, 0, REPLAY_DIRECT);
  s = passAll(s);
  expect(lp(s)).toEqual([8000, 6100]);
});

// [PR] / [YP] Damage Step: chỉ Bẫy Phản, hiệu ứng vô hiệu kích hoạt, và hiệu ứng đổi trực tiếp ATK/DEF mới dùng được; Phép Nhanh trả về tay thì không.
const damageStep = (sub: 'beforeCalc' | 'afterCalc', p1: Parameters<typeof scenario>[0]['p1']) => {
  const s = bp({ p0: { mmz: [{ id: 'vo-tri' }] }, p1: { mmz: [{ id: 'thi' }], ...p1 } });
  Object.assign(s, { battleStep: 'damage', damageStep: sub, attack: { attacker: uid(s, 0, 'mmz'), target: uid(s, 1, 'mmz', 0), defenders: s.players[1].mmz.filter(x => x !== null).length }, priority: 1 });
  return s;
};

test('§4.7a Damage Step (trước tính sát thương): hiệu ứng chỉ đổi ATK dùng được, Phép Nhanh trả quái về tay thì không', () => {
  const s = damageStep('beforeCalc', { mmz: [{ id: 'thi' }, { id: 'r-quick-atk' }], stz: [{ id: 'ight-imma-head-out', set: true, setTurn: 1 }] });
  expect(canActivate(s, 1, uid(s, 1, 'mmz', 1), 0)).toBe(true);
  expect(canActivate(s, 1, uid(s, 1, 'stz'), 0)).toBe(false);
});

// [YP] Damage Step: lá có hiệu ứng đổi ATK/DEF dùng được ở Damage Step dù còn làm thêm việc khác (vd. "Forbidden Lance": −800 ATK
// + miễn nhiễm Phép/Bẫy). Engine đòi MỌI action đều là đổi chỉ số/vô hiệu nên "Đỉnh nóc" (+1000 ATK + xuyên thủ) bị chặn.
test('§4.7b Damage Step: Phép Nhanh +ATK kèm trao xuyên thủ (Đỉnh nóc) dùng được', () => {
  const s = damageStep('beforeCalc', { stz: [{ id: 'dinh-noc', set: true, setTurn: 1 }] });
  expect(canActivate(s, 1, uid(s, 1, 'stz'), 0)).toBe(true);
});

// [YP] Damage Step – "Cards and effects that modify ATK/DEF can be activated from the start of the Damage Step until before damage calculation";
// sau khi tính sát thương chỉ còn Bẫy Phản / vô hiệu kích hoạt và hiệu ứng ghi rõ thời điểm đó.
test('§4.8 sau khi tính sát thương (After Damage Calculation) không dùng được hiệu ứng đổi ATK', () => {
  const s = damageStep('afterCalc', { mmz: [{ id: 'thi' }, { id: 'r-quick-atk' }] });
  expect(canActivate(s, 1, uid(s, 1, 'mmz', 1), 0)).toBe(false);
});

// [PR] Damage Step: quái bị phá trong chiến đấu ở lại sân tới End of Damage Step rồi mới vào mộ;
// hiệu ứng "sau khi tính sát thương" vẫn thấy nó trên sân. Engine đưa vào mộ ngay lúc tính sát thương.
test('§4.9 quái bị phá trong chiến đấu vào mộ ở cuối Damage Step, không phải ngay lúc tính sát thương', () => {
  const s = bp({ p0: { mmz: [{ id: 'vo-tri' }] }, p1: { mmz: [{ id: 'r-zero' }], stz: [{ id: 'r-after-calc', set: true, setTurn: 1 }] } });
  const [a, t] = [uid(s, 0, 'mmz'), uid(s, 1, 'mmz')];
  const t1 = attack(s, a, t);
  // P1 có bẫy úp nên có cửa sổ After Damage Calculation: quái bị phá phải còn trên sân ở cửa sổ đó.
  let x = t1;
  for (let i = 0; i < 6 && x.damageStep !== 'afterCalc' && x.prompt?.kind === 'priority'; i++) x = pass(x, x.prompt.player);
  expect(x.damageStep).toBe('afterCalc');
  expect(x.cards[t].zone).toBe('mmz');
  expect(passAll(x).cards[t].zone).toBe('gy');
});

// [PR] Piercing: chênh lệch ATK − DEF gây cho đối thủ.
test('§4.10 xuyên thủ gây phần chênh lệch ATK − DEF', () => {
  let s = bp({ p0: { mmz: [{ id: 'oi-doi-oi' }], hand: ['dinh-noc'] }, p1: { mmz: [{ id: 'hoi-gi-noi-nay', pos: 'def' }] } });
  const a = uid(s, 0, 'mmz');
  s = activate(s, 0, uid(s, 0, 'hand'));
  s = pick(s, 0, a);
  s = passAll(s);
  s = attack(s, a, uid(s, 1, 'mmz'));
  expect(lp(s)).toEqual([8000, 7000]);
});

// [PR]: không có Battle Phase ở lượt đầu tiên của ván.
test('§4.11 lượt 1 không có action tấn công', () => {
  const s = scenario({ db: DB, turn: 1, phase: 'main1', p0: { mmz: [{ id: 'vo-tri' }] } });
  s.phase = 'battle'; s.battleStep = 'start';
  expect(legalActions(s, 0).some(a => a.type === 'attack')).toBe(false);
});

// [PR] Quick-Play Spell: kích hoạt từ tay trong lượt mình ở bất kỳ pha nào (kể cả Battle Phase).
test('§4.12 Phép Nhanh từ tay dùng được ở Battle Phase của mình', () => {
  const s = bp({ p0: { mmz: [{ id: 'vo-tri' }], hand: ['dinh-noc'] } });
  expect(canActivate(s, 0, uid(s, 0, 'hand'), 0)).toBe(true);
});

// [PR]: quái tấn công bị đổi sang thế thủ / rời sân giữa chừng → đòn tấn công dừng.
test('§4.13 quái tấn công rời sân trước Damage Step → không tính sát thương', () => {
  let s = bp({ p0: { mmz: [{ id: 'vo-tri' }] }, p1: { stz: [{ id: 'r-destroy-trap', set: true, setTurn: 1 }] } });
  const a = uid(s, 0, 'mmz');
  s = attack(s, a, null);
  if (s.prompt?.player === 0) s = pass(s, 0);
  s = activate(s, 1, uid(s, 1, 'stz'));
  s = pick(s, 1, a);
  s = passAll(s);
  expect([s.attack, ...lp(s)]).toEqual([null, 8000, 8000]);
});
