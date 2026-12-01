import type { CardDef } from '../../src/cards/schema';
import { currentAtk, currentDef, hasStatic, isUnaffected } from '../../src/engine/continuous';
import { runAction, seqsOf, type EffectCtx } from '../../src/engine/effects/actions';
import { candidates } from '../../src/engine/effects/filter';
import { moveCard } from '../../src/engine/zones';
import { CARDS } from '../fixtures/cards';
import { scenario, uid } from '../helpers/scenario';

const ctx = (s: { cards: Record<number, { moveSeq: number }> }, source: number, controller: 0 | 1, ...targets: number[]): EffectCtx =>
  ({ source, controller, targets, targetSeqs: targets.map(u => s.cards[u]?.moveSeq ?? -1) });

test('thi + mat-cuoi ngửa trên sân → 3000 ATK; mat-cuoi rời sân → 1000', () => {
  const s = scenario({ p0: { mmz: [{ id: 'thi' }, { id: 'mat-cuoi' }] } });
  const thi = uid(s, 0, 'mmz', 0);
  expect(currentAtk(s, thi)).toBe(3000);
  expect(currentDef(s, thi)).toBe(2000);
  moveCard(s, uid(s, 0, 'mmz', 1), 'gy');
  expect(currentAtk(s, thi)).toBe(1000);
});

test('mat-cuoi úp không kích hoạt combo của thi', () => {
  const s = scenario({ p0: { mmz: [{ id: 'thi' }, { id: 'mat-cuoi', faceDown: true }] } });
  expect(currentAtk(s, uid(s, 0, 'mmz', 0))).toBe(1000);
});

test('group-anti-fan → quái Cà Khịa +200 (cả hai bên), quái khác không đổi', () => {
  const s = scenario({ p0: { field: 'group-anti-fan', mmz: [{ id: 'oi-doi-oi' }, { id: 'vo-tri' }] }, p1: { mmz: [{ id: 'bao-thu' }] } });
  expect(currentAtk(s, uid(s, 0, 'mmz', 0))).toBe(1400);
  expect(currentAtk(s, uid(s, 0, 'mmz', 1))).toBe(1900);
  expect(currentAtk(s, uid(s, 1, 'mmz', 0))).toBe(700);
  s.cards[uid(s, 0, 'field')].faceUp = false; // Phép Sân úp thì chưa có hiệu lực
  expect(currentAtk(s, uid(s, 0, 'mmz', 0))).toBe(1200);
});

test('thứ tự: gốc → set → add → continuous → kẹp ở 0', () => {
  const s = scenario({ p0: { field: 'group-anti-fan', mmz: [{ id: 'oi-doi-oi' }] } });
  const u = uid(s, 0, 'mmz', 0);
  s.cards[u].mods.push({ stat: 'atk', value: -500, mode: 'add', untilTurn: null, source: 0 },
    { stat: 'atk', value: 100, mode: 'set', untilTurn: null, source: 0 });
  expect(currentAtk(s, u)).toBe(0); // set 100, -500 = -400, +200 = -200 → 0
  s.cards[u].mods = [{ stat: 'atk', value: 1000, mode: 'add', untilTurn: s.turn - 1, source: 0 }]; // hết hạn
  expect(currentAtk(s, u)).toBe(1400);
});

test('negateEffect lên thi → mất phần +2000', () => {
  const s = scenario({ p0: { mmz: [{ id: 'thi' }, { id: 'mat-cuoi' }] } });
  const thi = uid(s, 0, 'mmz', 0);
  runAction(s, ctx(s, 999, 1, thi), { type: 'negateEffect', duration: 'turn', target: { select: 'chosen' } });
  expect(currentAtk(s, thi)).toBe(1000);
  expect(hasStatic(s, thi, 'taunt')).toBe(false);
});

test('khum-quan-tam không nằm trong candidates của đối thủ, vẫn chọn được bởi chủ', () => {
  const s = scenario({ p0: { mmz: [{ id: 'khum-quan-tam' }, { id: 'vo-tri' }] } });
  const k = uid(s, 0, 'mmz', 0);
  expect(hasStatic(s, k, 'cannotBeTargetedByOpponent')).toBe(true);
  expect(candidates(s, 1, { side: 'opponent', zone: 'mmz' })).toEqual([uid(s, 0, 'mmz', 1)]);
  expect(candidates(s, 0, { side: 'self', zone: 'mmz' })).toContain(k);
});

const IMMUNE: CardDef = { id: 'mien-bay', name: 'Miễn bẫy', kind: 'monster', monsterType: 'effect', level: 4, atk: 1500, def: 1000,
  tags: [], effects: [{ type: 'continuous', static: ['unaffectedByTraps'] }] };
const AURA: CardDef = { id: 'hao-quang', name: 'Hào quang', kind: 'spell', subtype: 'continuous', tags: [],
  effects: [{ type: 'activate' }, { type: 'continuous', static: ['unaffectedByTraps'],
    target: { select: 'all', filter: { side: 'self', zone: 'mmz', kind: 'monster' } } }] };

test('unaffectedByTraps: destroy từ bẫy không phá được, từ phép thì được', () => {
  const s = scenario({ db: [...CARDS, IMMUNE], p0: { mmz: [{ id: 'mien-bay' }] }, p1: { stz: [{ id: 'ai-hoi-trap' }, { id: 'khau-nghiep' }] } });
  const m = uid(s, 0, 'mmz', 0);
  const trap = uid(s, 1, 'stz', 0), spell = uid(s, 1, 'stz', 1);
  expect(isUnaffected(s, m, trap)).toBe(true);
  runAction(s, ctx(s, trap, 1, m), { type: 'destroy', target: { select: 'chosen' } });
  expect(s.cards[m].zone).toBe('mmz');
  expect(isUnaffected(s, m, spell)).toBe(false);
  runAction(s, ctx(s, spell, 1, m), { type: 'destroy', target: { select: 'chosen' } });
  expect(s.cards[m].zone).toBe('gy');
});

test('lá trao static cho lá khác: Phép Duy trì ngửa trao unaffectedByTraps cho quái của mình', () => {
  const s = scenario({ db: [...CARDS, AURA], p0: { mmz: [{ id: 'vo-tri' }], stz: [{ id: 'hao-quang' }] }, p1: { mmz: [{ id: 'vo-tri' }], stz: [{ id: 'ai-hoi-trap' }] } });
  const mine = uid(s, 0, 'mmz', 0), theirs = uid(s, 1, 'mmz', 0);
  expect(hasStatic(s, mine, 'unaffectedByTraps')).toBe(true);
  expect(hasStatic(s, theirs, 'unaffectedByTraps')).toBe(false);
  s.cards[uid(s, 0, 'stz', 0)].negatedUntilTurn = s.turn; // Phép bị vô hiệu thì mất hiệu lực
  expect(hasStatic(s, mine, 'unaffectedByTraps')).toBe(false);
});

test('targetAtk và atkMin dùng ATK hiện tại', () => {
  const s = scenario({ p0: { mmz: [{ id: 'thi' }, { id: 'mat-cuoi' }] } });
  const thi = uid(s, 0, 'mmz', 0);
  expect(candidates(s, 0, { zone: 'mmz', atkMin: 2500 })).toEqual([thi]);
  const ev = runAction(s, { source: 999, controller: 1, ...{ targets: [thi], targetSeqs: seqsOf(s, [thi]) } },
    { type: 'damage', side: 'opponent', amount: { per: 'targetAtk', value: 1, half: true } });
  expect(ev[0].amount).toBe(1500);
});

test('swapStats dưới group-anti-fan: +200 áp sau khi đổi, không bị nướng vào giá trị đổi', () => {
  const s = scenario({ p0: { mmz: [{ id: 'oi-doi-oi' }] }, p1: { field: 'group-anti-fan' } });
  const u = uid(s, 0, 'mmz', 0);
  expect([currentAtk(s, u), currentDef(s, u)]).toEqual([1400, 800]);
  runAction(s, ctx(s, u, 1, u), { type: 'swapStats', target: { select: 'chosen' } });
  expect([currentAtk(s, u), currentDef(s, u)]).toEqual([1000, 1200]); // 800+200 / 1200; tổng không tăng
  moveCard(s, uid(s, 1, 'field'), 'gy');
  expect([currentAtk(s, u), currentDef(s, u)]).toEqual([800, 1200]);
});

test('swapStats với add có sẵn: add ở lại stat của nó, không cộng hai lần', () => {
  const s = scenario({ p0: { mmz: [{ id: 'oi-doi-oi' }] } });
  const u = uid(s, 0, 'mmz', 0);
  s.cards[u].mods.push({ stat: 'atk', value: 500, mode: 'add', untilTurn: null, source: 0 });
  runAction(s, ctx(s, u, 0, u), { type: 'swapStats', target: { select: 'chosen' } });
  expect([currentAtk(s, u), currentDef(s, u)]).toEqual([1300, 1200]);
});

const SIGMA: CardDef = { id: 'sigma-t', name: 'Sigma', kind: 'monster', monsterType: 'effect', level: 4, atk: 1800, def: 1000,
  tags: [], effects: [{ type: 'continuous', static: ['unaffectedByOtherMonsters'] }] };
const BUFF: CardDef = { id: 'buff-t', name: 'Buff', kind: 'monster', monsterType: 'effect', level: 4, atk: 1000, def: 1000,
  tags: [], effects: [{ type: 'continuous', modifiers: [{ stat: 'atk', amount: 200, filter: { side: 'self', zone: 'mmz', kind: 'monster' } }] }] };

test('lá miễn nhiễm không nhận modifier duy trì từ nguồn nó miễn nhiễm', () => {
  const s = scenario({ db: [...CARDS, SIGMA, BUFF], p0: { mmz: [{ id: 'sigma-t' }, { id: 'buff-t' }, { id: 'vo-tri' }] } });
  expect(currentAtk(s, uid(s, 0, 'mmz', 0))).toBe(1800);
  expect(currentAtk(s, uid(s, 0, 'mmz', 1))).toBe(1200); // lá luôn chịu hiệu ứng của chính nó
  expect(currentAtk(s, uid(s, 0, 'mmz', 2))).toBe(2100); // 1900 + 200
});
