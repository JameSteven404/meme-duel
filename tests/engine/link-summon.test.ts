import { applyAction } from '../../src/engine/apply';
import { candidates } from '../../src/engine/effects/filter';
import { legalActions } from '../../src/engine/legal';
import { linkOptions } from '../../src/engine/linkSummon';
import { newCard } from '../../src/engine/setup';
import type { Action, GameEvent, GameState, PlayerId } from '../../src/engine/types';
import { scenario, uid } from '../helpers/scenario';

let all: GameEvent[] = [];
let lastEvents: GameEvent[] = [];
const act = (s: GameState, p: PlayerId, a: Action) => {
  const r = applyAction(s, p, a);
  lastEvents = r.events;
  all.push(...r.events);
  return r.state;
};
const pick = (s: GameState, ...choice: number[]) => act(s, s.prompt!.player, { type: 'respond', promptId: s.prompt!.id, choice });
const passAll = (s: GameState) => { while (s.prompt?.kind === 'priority') s = act(s, s.prompt.player, { type: 'pass' }); return s; };
const byId = (s: GameState, id: string) => Object.values(s.cards).filter(c => c.defId === id).map(c => c.uid);
const sorted = (a: number[]) => [...a].sort((x, y) => x - y);
const setsFor = (s: GameState, monster: number) => (linkOptions(s, 0).find(o => o.monster === monster)?.materialSets ?? []).map(sorted);

function putToken(s: GameState, p: PlayerId, i: number): number {
  const u = newCard(s, 'token', p, 'mmz', true);
  Object.assign(s.cards[u], { token: true,
    tokenDef: { id: 'token', name: 'Thằng bạn', kind: 'monster', monsterType: 'normal', level: 3, atk: 0, def: 0, tags: [], effects: [] } });
  s.players[p].mmz[i] = u;
  return u;
}

beforeEach(() => { all = []; lastEvents = []; });

test('2 vo-tri → rep-tin-nhan lên EMZ: linkSummoned, properlySummoned, không bốc; ai-hoi-q + vo-tri thì bốc 1', () => {
  let s = scenario({ p0: { mmz: [{ id: 'vo-tri' }, { id: 'vo-tri' }], extra: ['rep-tin-nhan'], deck: ['vo-tri'] } });
  const [a, b] = [uid(s, 0, 'mmz', 0), uid(s, 0, 'mmz', 1)];
  const [rep] = byId(s, 'rep-tin-nhan');
  expect(linkOptions(s, 0)).toEqual([{ monster: rep, materialSets: [[a, b]] }]);
  expect(legalActions(s, 0)).toContainEqual({ type: 'extraSummon', uid: rep, method: 'link' });

  s = act(s, 0, { type: 'extraSummon', uid: rep, method: 'link' });
  expect(s.prompt).toMatchObject({ kind: 'materials', player: 0, min: 2, max: 2 });
  s = pick(s, a, b);
  // Không quái Link nào trỏ vào MMZ: chỉ EMZ.
  expect(s.prompt).toMatchObject({ kind: 'zone', options: [5, 6] });
  s = passAll(pick(s, 5));
  expect(s.emz[0]).toBe(rep);
  expect(s.cards[rep]).toMatchObject({ faceUp: true, position: 'atk', properlySummoned: true, summonedTurn: 1 });
  expect(s.cards[rep].summonMaterials).toEqual([a, b]);
  expect(s.players[0].specialSummonsThisTurn).toBe(1);
  expect(all.map(e => e.type)).toEqual(expect.arrayContaining(['summoned', 'specialSummoned', 'linkSummoned']));
  expect(all.filter(e => e.type === 'sentToGrave').map(e => e.reason)).toEqual(['material', 'material']);
  expect(all.filter(e => e.type === 'usedAsMaterial').map(e => [e.card, e.materialFor, e.host])).toEqual([[a, 'link', rep], [b, 'link', rep]]);
  expect(s.players[0].hand).toHaveLength(0);

  s = scenario({ p0: { mmz: [{ id: 'ai-hoi-q' }, { id: 'vo-tri' }], extra: ['rep-tin-nhan'], deck: ['vo-tri'] } });
  const [rep2] = byId(s, 'rep-tin-nhan');
  s = act(s, 0, { type: 'extraSummon', uid: rep2, method: 'link' });
  s = pick(s, ...s.prompt!.options);
  s = passAll(pick(s, 5));
  expect(s.players[0].hand).toHaveLength(1);
});

test('quái Link làm nguyên liệu tính 1 hoặc bằng Link Rating của nó', () => {
  let s = scenario({ p0: { mmz: [{ id: 'vo-tri' }], emz: [{ id: 'seen-9-gio' }], extra: ['rep-tin-nhan'] } });
  const [rep] = byId(s, 'rep-tin-nhan');
  expect(setsFor(s, rep)).toEqual([sorted([uid(s, 0, 'mmz', 0), uid(s, 0, 'emz', 0)])]);

  // Link-2 tính 2 + 1 quái hiệu ứng = 3 cho khong-ai-hoi (min 2, quái hiệu ứng); vo-tri là quái thường nên không dùng được.
  s = scenario({ p0: { mmz: [{ id: 'ai-hoi-q' }, { id: 'vo-tri' }], emz: [{ id: 'rep-tin-nhan' }], extra: ['khong-ai-hoi'] } });
  const [kah] = byId(s, 'khong-ai-hoi');
  expect(setsFor(s, kah)).toEqual([sorted([uid(s, 0, 'mmz', 0), uid(s, 0, 'emz', 0)])]);
});

test('hoi-dong cần ít nhất 1 quái Link Ai Hỏi: 4 quái thường không được, seen-9-gio + 3 quái thì được', () => {
  let s = scenario({ p0: { mmz: [{ id: 'vo-tri' }, { id: 'vo-tri' }, { id: 'hoi-gi-noi-nay' }, { id: 'hoi-gi-noi-nay' }], extra: ['hoi-dong'] } });
  const [hd] = byId(s, 'hoi-dong');
  expect(setsFor(s, hd)).toEqual([]);

  s = scenario({ p0: { mmz: [{ id: 'vo-tri' }, { id: 'vo-tri' }, { id: 'hoi-gi-noi-nay' }], emz: [{ id: 'seen-9-gio' }], extra: ['hoi-dong'] } });
  const [hd2] = byId(s, 'hoi-dong');
  expect(setsFor(s, hd2)).toEqual([sorted([uid(s, 0, 'mmz', 0), uid(s, 0, 'mmz', 1), uid(s, 0, 'mmz', 2), uid(s, 0, 'emz', 0)])]);
});

test('token làm nguyên liệu được; distinctTags; quái úp không làm nguyên liệu', () => {
  let s = scenario({ p0: { mmz: [{ id: 'vo-tri' }], extra: ['rep-tin-nhan'] } });
  const tok = putToken(s, 0, 1);
  const [rep] = byId(s, 'rep-tin-nhan');
  expect(setsFor(s, rep)).toEqual([sorted([uid(s, 0, 'mmz', 0), tok])]);
  s = act(s, 0, { type: 'extraSummon', uid: rep, method: 'link' });
  s = pick(s, ...s.prompt!.options);
  s = passAll(pick(s, 5));
  expect(s.emz[0]).toBe(rep);
  expect(s.cards[tok]).toBeUndefined();

  s = scenario({ p0: { mmz: [{ id: 'vo-tri' }, { id: 'vo-tri' }], extra: ['ban-be-xa-giao'] } });
  expect(linkOptions(s, 0)).toEqual([]);
  s = scenario({ p0: { mmz: [{ id: 'vo-tri' }, { id: 'hoi-gi-noi-nay' }], extra: ['ban-be-xa-giao'] } });
  expect(linkOptions(s, 0)).toHaveLength(1);

  s = scenario({ p0: { mmz: [{ id: 'vo-tri', faceDown: true }, { id: 'vo-tri' }], extra: ['rep-tin-nhan'] } });
  expect(linkOptions(s, 0)).toEqual([]);
});

test('(RF2) nguyên liệu rời sân trước khi tính ô: dùng chính quái Link giữ EMZ thì EMZ trống lại', () => {
  let s = scenario({ p0: { mmz: [{ id: 'vo-tri' }, { id: 'vo-tri' }, { id: 'vo-tri' }, null, { id: 'vo-tri' }],
    emz: [null, { id: 'rep-tin-nhan' }], extra: ['rep-tin-nhan'] } });
  const [m0, m1] = [uid(s, 0, 'mmz', 0), uid(s, 0, 'mmz', 1)];
  const old = uid(s, 0, 'emz', 1);
  const fresh = s.players[0].extra[0];
  const sets = setsFor(s, fresh);
  // rep-tin-nhan ở EMZ 1 trỏ MMZ 2 và 4 (đều có lá): giữ nó lại và dùng MMZ 0 + 1 thì không còn ô nào.
  expect(sets).not.toContainEqual(sorted([m0, m1]));
  expect(sets).toContainEqual(sorted([m0, old]));

  s = act(s, 0, { type: 'extraSummon', uid: fresh, method: 'link' });
  s = pick(s, m0, old);
  expect(s.prompt).toMatchObject({ kind: 'zone', options: [5, 6] });
  s = passAll(pick(s, 6));
  expect(s.emz[1]).toBe(fresh);
  expect(s.cards[old].zone).toBe('gy');
});

test('quái Link vào MMZ chỉ khi ô đó được trỏ tới: ô duy nhất thì không hỏi', () => {
  let s = scenario({ p0: { mmz: [null, null, null, { id: 'vo-tri' }], emz: [{ id: 'seen-9-gio' }], extra: ['link-top'] } });
  const vo = uid(s, 0, 'mmz', 3);
  const [top] = byId(s, 'link-top');
  s = act(s, 0, { type: 'extraSummon', uid: top, method: 'link' });
  s = passAll(pick(s, vo));
  expect(s.players[0].mmz[1]).toBe(top);
  expect(all.some(e => e.type === 'linkSummoned')).toBe(true);
});

test('y-kien-hay vô hiệu triệu hồi Link: quái Link vào mộ, properlySummoned false, nguyên liệu ở mộ, không có linkSummoned', () => {
  let s = scenario({ p0: { mmz: [{ id: 'vo-tri' }, { id: 'vo-tri' }], extra: ['rep-tin-nhan'] },
    p1: { stz: [{ id: 'y-kien-hay', set: true, setTurn: 0 }] } });
  const mats = [uid(s, 0, 'mmz', 0), uid(s, 0, 'mmz', 1)];
  const [rep] = byId(s, 'rep-tin-nhan');
  s = act(s, 0, { type: 'extraSummon', uid: rep, method: 'link' });
  s = pick(s, ...mats);
  s = pick(s, 5);
  expect(s.prompt).toMatchObject({ kind: 'priority', player: 1 });
  s = act(s, 1, { type: 'activate', uid: uid(s, 1, 'stz', 0), effectIndex: 0 });
  s = passAll(s);
  expect(s.cards[rep].zone).toBe('gy');
  expect(s.cards[rep].properlySummoned).toBe(false);
  expect(s.players[0].gy).toEqual(expect.arrayContaining(mats));
  expect(all.some(e => e.type === 'linkSummoned')).toBe(false);
  // Luật Nomi áp cho quái Link.
  const gyMonsters = { side: 'self', zone: 'gy', kind: 'monster' } as const;
  expect(candidates(s, 0, gyMonsters, undefined, true)).not.toContain(rep);
  s.cards[rep].properlySummoned = true;
  expect(candidates(s, 0, gyMonsters, undefined, true)).toContain(rep);
});

test('quái Link bị bounce thì về Extra Deck và mất properlySummoned', () => {
  let s = scenario({ p0: { emz: [{ id: 'rep-tin-nhan' }], hand: ['ight-imma-head-out'] } });
  const rep = uid(s, 0, 'emz', 0);
  s.cards[rep].properlySummoned = true;
  s = act(s, 0, { type: 'activate', uid: uid(s, 0, 'hand', 0), effectIndex: 0 });
  if (s.prompt?.kind === 'target') s = pick(s, rep);
  s = passAll(s);
  expect(s.cards[rep]).toMatchObject({ zone: 'extra', faceUp: false, properlySummoned: false });
});

test('cu-lua: quay-xe ngửa làm nguyên liệu vào Extra Deck ngửa; trigger đặt quái Pendulum Lật Kèo từ bộ vào ô Pendulum', () => {
  let s = scenario({ p0: { mmz: [{ id: 'vo-tri' }, { id: 'vo-tri' }], extra: ['cu-lua'] } });
  expect(linkOptions(s, 0)).toEqual([]); // cần ít nhất 1 Pendulum

  s = scenario({ p0: { mmz: [{ id: 'quay-xe' }, { id: 'vo-tri' }], extra: ['cu-lua'], deck: ['toi-biet'] } });
  const [qx, vo] = [uid(s, 0, 'mmz', 0), uid(s, 0, 'mmz', 1)];
  const [cl] = byId(s, 'cu-lua');
  const [tb] = byId(s, 'toi-biet');
  s = act(s, 0, { type: 'extraSummon', uid: cl, method: 'link' });
  s = pick(s, qx, vo);
  s = pick(s, 5);
  expect(s.cards[qx]).toMatchObject({ zone: 'extra', faceUp: true });
  expect(all.some(e => e.type === 'sentToGrave' && e.card === qx)).toBe(false);
  expect(all.some(e => e.type === 'usedAsMaterial' && e.card === qx && e.materialFor === 'link')).toBe(true);
  if (s.prompt?.kind === 'target') s = pick(s, tb);
  s = passAll(s);
  expect(s.players[0].stz[0]).toBe(tb);
  expect(s.cards[tb].faceUp).toBe(true);
});

test('Synchro/Xyz cũng ghi summonMaterials', () => {
  let s = scenario({ p0: { mmz: [{ id: 'vo-tri' }, { id: 'vo-tri' }], extra: ['tong-tai'] } });
  const mats = [uid(s, 0, 'mmz', 0), uid(s, 0, 'mmz', 1)];
  const [tt] = byId(s, 'tong-tai');
  s = act(s, 0, { type: 'extraSummon', uid: tt, method: 'xyz' });
  s = pick(s, ...mats);
  if (s.prompt?.kind === 'zone') s = pick(s, 0);
  expect(sorted(s.cards[tt].summonMaterials)).toEqual(sorted(mats));
});
