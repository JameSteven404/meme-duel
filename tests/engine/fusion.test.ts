import type { CardDef } from '../../src/cards/schema';
import { canActivate } from '../../src/engine/activate';
import { applyAction } from '../../src/engine/apply';
import { attackTargets } from '../../src/engine/battle';
import { fusionOptions } from '../../src/engine/fusion';
import { legalActions } from '../../src/engine/legal';
import { newCard } from '../../src/engine/setup';
import type { Action, GameEvent, GameState, PlayerId } from '../../src/engine/types';
import { CARDS } from '../fixtures/cards';
import { scenario, uid } from '../helpers/scenario';

let lastEvents: GameEvent[] = [];
const act = (s: GameState, p: PlayerId, a: Action) => { const r = applyAction(s, p, a); lastEvents = r.events; return r.state; };
const pick = (s: GameState, ...choice: number[]) => act(s, s.prompt!.player, { type: 'respond', promptId: s.prompt!.id, choice });
const byId = (s: GameState, id: string) => Object.values(s.cards).filter(c => c.defId === id).map(c => c.uid);
const spec = { filter: { tag: 'ca-khia' } };

// Lá chỉ dùng trong file này.
const EXTRA: CardDef[] = [
  { id: 'test-fusion-field', name: 'Dung hợp trên sân', kind: 'spell', subtype: 'normal', tags: [],
    effects: [{ type: 'activate', actions: [{ type: 'fusionSummon', fusion: { filter: { tag: 'ca-khia' }, materialZones: ['mmz'] } }] }] },
  { id: 'test-bounce-opp', name: 'Về nhà đi', kind: 'spell', subtype: 'quickplay', tags: [],
    effects: [{ type: 'activate', target: { select: 'chosen', count: 1, filter: { side: 'opponent', zone: 'mmz', kind: 'monster' } },
      actions: [{ type: 'bounce', to: 'hand', target: { select: 'chosen' } }] }] },
  { id: 'test-send-own', name: 'Tự xử', kind: 'spell', subtype: 'quickplay', tags: [],
    effects: [{ type: 'activate', target: { select: 'chosen', count: 1, filter: { side: 'self', zone: 'mmz', kind: 'monster' } },
      actions: [{ type: 'sendToGrave', target: { select: 'chosen' } }] }] },
  { id: 'test-when-gy', name: 'Vào mộ thì nói', kind: 'monster', monsterType: 'effect', level: 3, atk: 1000, def: 1000, tags: ['ca-khia'],
    effects: [{ type: 'trigger', timing: 'when', optional: true, when: { event: 'sentToGrave', card: 'self' },
      actions: [{ type: 'damage', amount: 100, side: 'opponent' }] }] },
];

/** Kích hoạt lá Dung hợp của P0, P1 bỏ qua, chain resolve tới prompt đầu tiên. */
function activateFusion(s: GameState, card: number): GameState {
  s = act(s, 0, { type: 'activate', uid: card, effectIndex: 0 });
  expect(s.prompt).toMatchObject({ kind: 'priority', player: 1 });
  return act(s, 1, { type: 'pass' });
}

/** Đặt quái vào EMZ i cho người chơi p. */
function putEmz(s: GameState, p: PlayerId, id: string, i: 0 | 1): number {
  const u = newCard(s, id, p, 'emz', true);
  s.emz[i] = u;
  return u;
}

test('thi + oi-doi-oi trên tay → Dung hợp thi-max: nguyên liệu vào mộ, properlySummoned, fusionSummoned, đối thủ −600', () => {
  let s = scenario({ p0: { hand: ['thi', 'oi-doi-oi', 'ca-khia-fusion'], extra: ['thi-max', 'thi-mat-cuoi'] } });
  const [thi, oi, spell] = s.players[0].hand;
  const [max] = byId(s, 'thi-max');
  s = activateFusion(s, spell);
  expect(s.prompt).toMatchObject({ kind: 'fusionMonster', player: 0, options: [max] });
  expect(legalActions(s, 0)).toEqual([{ type: 'respond', promptId: s.prompt!.id, choice: [max] }]);
  s = pick(s, max);
  expect(s.prompt).toMatchObject({ kind: 'materials', options: [thi, oi], min: 2, max: 2 });
  s = pick(s, oi, thi);
  expect(s.players[0].gy).toEqual(expect.arrayContaining([thi, oi]));
  expect(lastEvents.filter(e => e.type === 'sentToGrave' && e.card !== spell).map(e => e.reason)).toEqual(['material', 'material']);
  // 5 MMZ + 2 EMZ trống → hỏi ô
  expect(s.prompt).toMatchObject({ kind: 'zone', options: [0, 1, 2, 3, 4, 5, 6] });
  s = pick(s, 6); // EMZ phải
  expect(s.emz[1]).toBe(max);
  expect(s.cards[max]).toMatchObject({ zone: 'emz', faceUp: true, position: 'atk', properlySummoned: true, summonedTurn: 1, controller: 0 });
  expect(lastEvents.map(e => e.type)).toEqual(expect.arrayContaining(['summoned', 'specialSummoned', 'fusionSummoned']));
  expect(s.players[1].lp).toBe(7400);
  expect(s.players[0].gy).toContain(spell);
  expect([s.chain, s.resolving]).toEqual([[], undefined]);
});

test('Gà thay cho Thì? (nguyên liệu id); Gà không thay nguyên liệu dạng filter, nên Gà + Gà không hợp lệ', () => {
  const s = scenario({ p0: { hand: ['ga', 'oi-doi-oi'], extra: ['thi-max'] } });
  const [ga, oi] = s.players[0].hand;
  expect(fusionOptions(s, 0, spec)).toEqual([{ monster: byId(s, 'thi-max')[0], materialSets: [[ga, oi]] }]);
  const s2 = scenario({ p0: { hand: ['ga', 'ga'], extra: ['thi-max'] } });
  expect(fusionOptions(s2, 0, spec)).toEqual([]);
});

test('respond materials với tổ hợp không hợp lệ thì bị từ chối', () => {
  let s = scenario({ p0: { hand: ['thi', 'oi-doi-oi', 'vo-tri', 'ca-khia-fusion'], extra: ['thi-max'] } });
  const [thi, oi, vo] = s.players[0].hand;
  s = activateFusion(s, s.players[0].hand[3]);
  s = pick(s, byId(s, 'thi-max')[0]);
  expect(s.prompt).toMatchObject({ kind: 'materials', options: [thi, oi] });
  expect(() => pick(s, thi, vo)).toThrow();
});

test('MMZ đầy, cả 2 EMZ có quái: nguyên liệu trên sân rời đi làm trống ô, nên vẫn Dung hợp được', () => {
  let s = scenario({ p0: { hand: ['ca-khia-fusion'], extra: ['thi-max'],
    mmz: [{ id: 'thi' }, { id: 'oi-doi-oi' }, { id: 'vo-tri' }, { id: 'vo-tri' }, { id: 'vo-tri' }] } });
  putEmz(s, 1, 'vo-tri', 0);
  putEmz(s, 0, 'vo-tri', 1);
  const [thi, oi] = [uid(s, 0, 'mmz', 0), uid(s, 0, 'mmz', 1)];
  expect(canActivate(s, 0, s.players[0].hand[0], 0)).toBe(true);
  s = activateFusion(s, s.players[0].hand[0]);
  s = pick(s, byId(s, 'thi-max')[0]);
  s = pick(s, thi, oi);
  expect(s.prompt).toMatchObject({ kind: 'zone', options: [0, 1] });
  s = pick(s, 1);
  expect(s.players[0].mmz[1]).toBe(byId(s, 'thi-max')[0]);
});

test('(RF5) MMZ đầy, không nguyên liệu nào trên sân, cả 2 EMZ có quái → không kích hoạt được Dung hợp', () => {
  const s = scenario({ p0: { hand: ['thi', 'oi-doi-oi', 'ca-khia-fusion'], extra: ['thi-max'],
    mmz: [{ id: 'vo-tri' }, { id: 'vo-tri' }, { id: 'vo-tri' }, { id: 'vo-tri' }, { id: 'vo-tri' }] } });
  putEmz(s, 1, 'vo-tri', 0);
  putEmz(s, 0, 'vo-tri', 1);
  const spell = s.players[0].hand[2];
  expect(fusionOptions(s, 0, spec)).toEqual([]);
  expect(canActivate(s, 0, spell, 0)).toBe(false);
  expect(legalActions(s, 0)).not.toContainEqual({ type: 'activate', uid: spell, effectIndex: 0 });
});

test('(RF1) P1 trả nguyên liệu trên sân về tay trong chain → không còn tổ hợp, không triệu hồi, phép vào mộ, không crash', () => {
  let s = scenario({ db: [...CARDS, ...EXTRA], turn: 3, p0: { hand: ['test-fusion-field'], extra: ['thi-max'],
    mmz: [{ id: 'thi' }, { id: 'oi-doi-oi' }] }, p1: { stz: [{ id: 'test-bounce-opp', set: true, setTurn: 2 }] } });
  const spell = s.players[0].hand[0];
  const thi = uid(s, 0, 'mmz', 0);
  s = act(s, 0, { type: 'activate', uid: spell, effectIndex: 0 });
  s = act(s, 1, { type: 'activate', uid: uid(s, 1, 'stz'), effectIndex: 0 });
  s = pick(s, thi);
  expect(s.prompt).toMatchObject({ kind: 'priority', player: 0 });
  s = act(s, 0, { type: 'pass' });
  expect(s.cards[thi].zone).toBe('hand');
  expect(s.cards[byId(s, 'thi-max')[0]].zone).toBe('extra');
  expect(s.players[0].gy).toContain(spell);
  expect(s.log.some(l => l.includes('Không còn nguyên liệu'))).toBe(true);
  expect([s.chain, s.resolving, s.prompt?.kind ?? null]).toEqual([[], undefined, null]);
});

test('thi-mat-cuoi được Dung hợp có taunt: đối thủ chỉ được tấn công nó', () => {
  let s = scenario({ p0: { hand: ['thi', 'mat-cuoi', 'ca-khia-fusion'], extra: ['thi-mat-cuoi'], mmz: [{ id: 'vo-tri' }] },
    p1: { mmz: [{ id: 'vo-tri' }] } });
  s = activateFusion(s, s.players[0].hand[2]);
  const tm = byId(s, 'thi-mat-cuoi')[0];
  s = pick(s, tm);
  s = pick(s, ...s.prompt!.options);
  s = pick(s, 5);
  expect(s.emz[0]).toBe(tm);
  expect(attackTargets(s, 1)).toEqual([tm]);
});

test('Chain bị dừng ở prompt Dung hợp: trigger `when` của CL2 vẫn lỡ thời điểm vì CL1 còn resolve sau đó', () => {
  let s = scenario({ db: [...CARDS, ...EXTRA], turn: 3, p0: { hand: ['thi', 'oi-doi-oi', 'ca-khia-fusion'], extra: ['thi-max'] },
    p1: { mmz: [{ id: 'test-when-gy' }], stz: [{ id: 'test-send-own', set: true, setTurn: 2 }] } });
  const victim = uid(s, 1, 'mmz');
  s = act(s, 0, { type: 'activate', uid: s.players[0].hand[2], effectIndex: 0 });
  s = act(s, 1, { type: 'activate', uid: uid(s, 1, 'stz'), effectIndex: 0 });
  s = pick(s, victim);
  s = act(s, 0, { type: 'pass' });
  expect(s.cards[victim].zone).toBe('gy');
  expect(s.prompt?.kind).toBe('fusionMonster');
  expect(s.pendingTriggers).toEqual([]);
  s = pick(s, byId(s, 'thi-max')[0]);
  s = pick(s, ...s.prompt!.options);
  s = pick(s, 0);
  expect(s.pendingTriggers).toEqual([]);
  expect(s.prompt?.kind).not.toBe('optionalTrigger');
  expect(s.log).toContain('Vào mộ thì nói lỡ thời điểm.');
});

test('Nguyên liệu có trigger `when` vào mộ: prompt zone xen giữa vẫn tính gửi nguyên liệu và triệu hồi là cùng một bước', () => {
  let s = scenario({ db: [...CARDS, ...EXTRA], p0: { hand: ['thi', 'test-when-gy', 'ca-khia-fusion'], extra: ['thi-max'] } });
  s = activateFusion(s, s.players[0].hand[2]);
  s = pick(s, byId(s, 'thi-max')[0]);
  s = pick(s, ...s.prompt!.options);
  expect(s.prompt?.kind).toBe('zone');
  s = pick(s, 5);
  expect(s.prompt?.kind).toBe('optionalTrigger');
});

test('Quái ở EMZ: đổi thế và làm vật tế được; vật tế ở EMZ không làm trống ô MMZ', () => {
  let s = scenario({ turn: 3, p0: { hand: ['chan-luon'], mmz: Array(5).fill({ id: 'vo-tri' }) } });
  const max = putEmz(s, 0, 'thi-max', 0);
  expect(legalActions(s, 0)).toContainEqual({ type: 'changePosition', uid: max });
  expect(act(s, 0, { type: 'changePosition', uid: max }).cards[max].position).toBe('def');
  const hand = s.players[0].hand[0];
  expect(legalActions(s, 0)).not.toContainEqual({ type: 'normalSummon', uid: hand, tributes: [max] });
  expect(() => act(s, 0, { type: 'normalSummon', uid: hand, tributes: [max] })).toThrow();
  s = scenario({ turn: 3, p0: { hand: ['chan-luon'], mmz: Array(4).fill({ id: 'vo-tri' }) } });
  const max2 = putEmz(s, 0, 'thi-max', 0);
  const hand2 = s.players[0].hand[0];
  expect(legalActions(s, 0)).toContainEqual({ type: 'normalSummon', uid: hand2, tributes: [max2] });
  s = act(s, 0, { type: 'normalSummon', uid: hand2, tributes: [max2] });
  expect([s.cards[max2].zone, s.emz[0], s.cards[hand2].zone]).toEqual(['gy', null, 'mmz']);
});
