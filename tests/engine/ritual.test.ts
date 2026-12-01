import type { CardDef } from '../../src/cards/schema';
import { canActivate } from '../../src/engine/activate';
import { applyAction, IllegalActionError } from '../../src/engine/apply';
import { defOf } from '../../src/engine/effects/filter';
import { legalActions } from '../../src/engine/legal';
import { ritualOptions } from '../../src/engine/ritual';
import type { Action, GameEvent, GameState, PlayerId } from '../../src/engine/types';
import { CARDS } from '../fixtures/cards';
import { newCard } from '../../src/engine/setup';
import { scenario, uid } from '../helpers/scenario';

let lastEvents: GameEvent[] = [];
const act = (s: GameState, p: PlayerId, a: Action) => { const r = applyAction(s, p, a); lastEvents = r.events; return r.state; };
const pick = (s: GameState, ...choice: number[]) => act(s, s.prompt!.player, { type: 'respond', promptId: s.prompt!.id, choice });
const spec = { filter: { tag: 'toang' }, levelMode: 'atLeast' as const, banishFromGy: true };

// Lá chỉ dùng trong file này.
const EXTRA: CardDef[] = [
  { id: 'thu-hai', name: 'Thứ hai', kind: 'monster', monsterType: 'normal', level: 4, atk: 1500, def: 1500, tags: ['toang'], effects: [] },
  { id: 'test-ritual-field', name: 'Nghi lễ trên sân', kind: 'spell', subtype: 'ritual', tags: [],
    effects: [{ type: 'activate', actions: [{ type: 'ritualSummon', ritual: { levelMode: 'atLeast', tributeZones: ['mmz'] } }] }] },
  { id: 'test-ritual-8', name: 'Ritual 8 sao', kind: 'monster', monsterType: 'ritual', level: 8, atk: 2800, def: 2600, tags: ['toang'],
    ritualSpell: 'test-ritual-field', effects: [] },
  { id: 'test-bounce-opp', name: 'Về nhà đi', kind: 'spell', subtype: 'quickplay', tags: [],
    effects: [{ type: 'activate', target: { select: 'chosen', count: 1, filter: { side: 'opponent', zone: 'mmz', kind: 'monster' } },
      actions: [{ type: 'bounce', to: 'hand', target: { select: 'chosen' } }] }] },
];
const DB = [...CARDS, ...EXTRA,
  { id: 'test-ritual-he', name: 'Nghi lễ tay/EMZ', kind: 'spell', subtype: 'ritual', tags: [],
    effects: [{ type: 'activate', actions: [{ type: 'ritualSummon', ritual: { levelMode: 'atLeast', tributeZones: ['hand', 'emz'] } }] }] },
  { id: 'test-ritual-4', name: 'Ritual 4 sao', kind: 'monster', monsterType: 'ritual', level: 4, atk: 1800, def: 1000, tags: [],
    ritualSpell: 'test-ritual-he', effects: [] },
] as CardDef[];

/** Kích hoạt lá Nghi lễ của P0, P1 bỏ qua, chain resolve tới prompt đầu tiên. */
function activateRitual(s: GameState, card: number): GameState {
  s = act(s, 0, { type: 'activate', uid: card, effectIndex: 0 });
  expect(s.prompt).toMatchObject({ kind: 'priority', player: 1 });
  return act(s, 1, { type: 'pass' });
}

test('cot-song + vo-tri, thu-hai trên sân → Nghi lễ: cả hai vào mộ (material), cot-song lên MMZ, properlySummoned, ritualSummoned', () => {
  let s = scenario({ db: DB, p0: { hand: ['cot-song', 'le-cung-deadline'], mmz: [{ id: 'vo-tri' }, { id: 'thu-hai' }] } });
  const [cot, spell] = s.players[0].hand;
  const [vo, thu] = [uid(s, 0, 'mmz', 0), uid(s, 0, 'mmz', 1)];
  s = activateRitual(s, spell);
  expect(s.prompt).toMatchObject({ kind: 'ritualMonster', player: 0, options: [cot] });
  s = pick(s, cot);
  expect(s.prompt).toMatchObject({ kind: 'materials', options: [vo, thu] });
  s = pick(s, thu, vo);
  expect(s.players[0].gy).toEqual(expect.arrayContaining([vo, thu]));
  expect(lastEvents.filter(e => e.type === 'sentToGrave' && e.card !== spell).map(e => e.reason)).toEqual(['material', 'material']);
  // Ritual chỉ vào MMZ: 5 MMZ trống (2 vật tế vừa rời), không có EMZ
  expect(s.prompt).toMatchObject({ kind: 'zone', options: [0, 1, 2, 3, 4] });
  s = pick(s, 2);
  expect(s.players[0].mmz[2]).toBe(cot);
  expect(s.cards[cot]).toMatchObject({ zone: 'mmz', faceUp: true, position: 'atk', properlySummoned: true, summonedTurn: 1 });
  expect(lastEvents.map(e => e.type)).toEqual(expect.arrayContaining(['summoned', 'specialSummoned', 'ritualSummoned']));
  expect(s.players[0].gy).toContain(spell);
  expect([s.chain, s.resolving]).toEqual([[], undefined]);
});

test('banishFromGy: 1 quái 4 sao trên sân + 1 quái Toang 4 sao trong mộ → hợp lệ, quái trong mộ bị loại bỏ (banished, material)', () => {
  let s = scenario({ db: DB, p0: { hand: ['cot-song', 'le-cung-deadline'], mmz: [{ id: 'vo-tri' }], gy: ['thu-hai'] } });
  const [cot, spell] = s.players[0].hand;
  const vo = uid(s, 0, 'mmz', 0);
  const thu = s.players[0].gy[0];
  expect(ritualOptions(s, 0, spec, 'le-cung-deadline')).toEqual([{ monster: cot, tributeSets: [[thu, vo]] }]); // thứ tự theo uid
  s = activateRitual(s, spell);
  s = pick(s, cot);
  s = pick(s, vo, thu);
  expect(s.cards[thu].zone).toBe('banished');
  expect(s.cards[vo].zone).toBe('gy');
  expect(lastEvents).toContainEqual(expect.objectContaining({ type: 'banished', card: thu, reason: 'material' }));
  expect(lastEvents).toContainEqual(expect.objectContaining({ type: 'sentToGrave', card: vo, reason: 'material' }));
  s = pick(s, 0);
  expect(s.cards[cot].zone).toBe('mmz');
});

test('banishFromGy chỉ nhận quái khớp filter: quái 4 sao không Toang trong mộ không làm vật tế được', () => {
  const s = scenario({ db: DB, p0: { hand: ['cot-song', 'le-cung-deadline'], mmz: [{ id: 'thu-hai' }], gy: ['hoi-gi-noi-nay'] } });
  expect(defOf(s, s.players[0].gy[0]).tags).not.toContain('toang');
  expect(ritualOptions(s, 0, spec, 'le-cung-deadline')).toEqual([]);
  expect(canActivate(s, 0, s.players[0].hand[1], 0)).toBe(false);
});

test('không tế thừa: 4 + 4 + 2 cho quái 8 sao không hợp lệ; 4 + 4 hợp lệ', () => {
  const s = scenario({ db: DB, p0: { hand: ['cot-song', 'le-cung-deadline'], mmz: [{ id: 'vo-tri' }, { id: 'thu-hai' }, { id: 'toang-roi' }] } });
  const [vo, thu, tr] = [0, 1, 2].map(i => uid(s, 0, 'mmz', i));
  const sets = ritualOptions(s, 0, spec, 'le-cung-deadline')[0].tributeSets;
  expect(sets).toContainEqual([vo, thu]);
  expect(sets.some(x => x.length === 3 && [vo, thu, tr].every(u => x.includes(u)))).toBe(false);
  expect(ritualOptions(s, 0, { ...spec, levelMode: 'exact' }, 'le-cung-deadline')[0].tributeSets).toEqual([[vo, thu]]);
  // tổ hợp 3 lá bị từ chối ở prompt materials
  let s2 = activateRitual(s, s.players[0].hand[1]);
  s2 = pick(s2, s2.prompt!.options[0]);
  expect(() => pick(s2, vo, thu, tr)).toThrow(IllegalActionError);
});

test('Normal Summon hoặc Set cot-song ném lỗi; legalActions không có', () => {
  const s = scenario({ db: DB, p0: { hand: ['cot-song'], mmz: [{ id: 'vo-tri' }, { id: 'thu-hai' }] } });
  const cot = s.players[0].hand[0];
  const tributes = [uid(s, 0, 'mmz', 0), uid(s, 0, 'mmz', 1)];
  expect(() => act(s, 0, { type: 'normalSummon', uid: cot, tributes })).toThrow(IllegalActionError);
  expect(() => act(s, 0, { type: 'set', uid: cot, tributes })).toThrow(IllegalActionError);
  expect(legalActions(s, 0).some(a => 'uid' in a && a.uid === cot)).toBe(false);
});

test('không có quái Ritual khớp hoặc thiếu sao → không kích hoạt được phép Nghi lễ', () => {
  const s = scenario({ db: DB, p0: { hand: ['cot-song', 'le-cung-deadline'], mmz: [{ id: 'vo-tri' }] } });
  expect(canActivate(s, 0, s.players[0].hand[1], 0)).toBe(false);
});

test('(RF2) P1 trả một vật tế về tay trong chain → thiếu sao, không triệu hồi, vật tế còn lại ở chỗ cũ, phép vào mộ', () => {
  let s = scenario({ db: DB, turn: 3, p0: { hand: ['test-ritual-8', 'test-ritual-field'], mmz: [{ id: 'vo-tri' }, { id: 'thu-hai' }] },
    p1: { stz: [{ id: 'test-bounce-opp', set: true, setTurn: 2 }] } });
  const [r8, spell] = s.players[0].hand;
  const [vo, thu] = [uid(s, 0, 'mmz', 0), uid(s, 0, 'mmz', 1)];
  expect(canActivate(s, 0, spell, 0)).toBe(true);
  s = act(s, 0, { type: 'activate', uid: spell, effectIndex: 0 });
  s = act(s, 1, { type: 'activate', uid: uid(s, 1, 'stz'), effectIndex: 0 });
  s = pick(s, vo);
  expect(s.prompt).toMatchObject({ kind: 'priority', player: 0 });
  s = act(s, 0, { type: 'pass' });
  expect(s.cards[vo].zone).toBe('hand');
  expect(s.cards[thu].zone).toBe('mmz');
  expect(s.cards[r8].zone).toBe('hand');
  expect(s.players[0].gy).toContain(spell);
  expect(s.log.some(l => l.includes('Không đủ vật tế'))).toBe(true);
  expect([s.chain, s.resolving, s.prompt?.kind ?? null]).toEqual([[], undefined, null]);
});

test('hoi-sinh-sau-deadline được Nghi lễ triệu hồi → trigger lấy 1 quái Toang từ mộ lên tay', () => {
  let s = scenario({ db: DB, p0: { hand: ['hoi-sinh-sau-deadline', 'le-cung-deadline'], mmz: [{ id: 'vo-tri' }, { id: 'toang-roi' }] } });
  const [hs, spell] = s.players[0].hand;
  const [vo, tr] = [uid(s, 0, 'mmz', 0), uid(s, 0, 'mmz', 1)];
  s = activateRitual(s, spell);
  s = pick(s, hs);
  s = pick(s, vo, tr);
  s = pick(s, 0);
  expect(s.cards[hs].zone).toBe('mmz');
  // toang-roi vào mộ cũng trigger (bốc 1); có thể hỏi thứ tự/mục tiêu, trả lời tới khi trigger tìm bài xong
  for (let i = 0; i < 10 && s.prompt; i++) {
    const pr = s.prompt;
    if (pr.kind === 'priority') s = act(s, pr.player, { type: 'pass' });
    else if (pr.kind === 'target') s = pick(s, vo);
    else s = pick(s, ...pr.options.slice(0, pr.min || 1));
  }
  expect(s.cards[vo].zone).toBe('hand');
});

test('cot-song hồi sinh 1 quái Toang từ mộ (ignition); lần thứ 2 cùng lượt không hợp lệ', () => {
  let s = scenario({ db: DB, p0: { mmz: [{ id: 'cot-song' }], gy: ['vo-tri', 'thu-hai'] } });
  const cot = uid(s, 0, 'mmz', 0);
  s.cards[cot].properlySummoned = true;
  const [vo] = s.players[0].gy;
  expect(canActivate(s, 0, cot, 0)).toBe(true);
  s = act(s, 0, { type: 'activate', uid: cot, effectIndex: 0 });
  if (s.prompt?.kind === 'target') s = pick(s, vo);
  for (let i = 0; i < 5 && s.prompt?.kind === 'priority'; i++) s = act(s, s.prompt.player, { type: 'pass' });
  expect(s.cards[vo].zone).toBe('mmz');
  expect(canActivate(s, 0, cot, 0)).toBe(false);
  expect(legalActions(s, 0)).not.toContainEqual({ type: 'activate', uid: cot, effectIndex: 0 });
});

test('(RF5) MMZ đầy, vật tế chỉ trên tay hoặc trong EMZ → Ritual không có ô, không kích hoạt được', () => {
  const heSpec = { levelMode: 'atLeast' as const, tributeZones: ['hand', 'emz'] as ('hand' | 'emz')[] };
  const full = Array(5).fill({ id: 'vo-tri' });
  // vật tế trên tay
  const s = scenario({ db: DB, p0: { hand: ['test-ritual-4', 'test-ritual-he', 'thu-hai'], mmz: full } });
  s.emz[0] = newCard(s, 'thi-max', 0, 'emz', true);
  expect(ritualOptions(s, 0, heSpec, 'test-ritual-he')).toEqual([]);
  expect(canActivate(s, 0, s.players[0].hand[1], 0)).toBe(false);
  // vật tế duy nhất ở EMZ: tế nó không mở ô MMZ
  const s2 = scenario({ db: DB, p0: { hand: ['test-ritual-4', 'test-ritual-he'], mmz: full } });
  s2.emz[0] = newCard(s2, 'thi-max', 0, 'emz', true);
  expect(ritualOptions(s2, 0, heSpec, 'test-ritual-he')).toEqual([]);
  expect(canActivate(s2, 0, s2.players[0].hand[1], 0)).toBe(false);
  // đối chứng: còn 1 ô MMZ thì hợp lệ
  const s3 = scenario({ db: DB, p0: { hand: ['test-ritual-4', 'test-ritual-he', 'thu-hai'], mmz: full.slice(0, 4) } });
  expect(canActivate(s3, 0, s3.players[0].hand[1], 0)).toBe(true);
});
