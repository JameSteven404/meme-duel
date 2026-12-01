import { createGame, applyAction, legalActions, nextRandom, shuffle, isExtraDeckMonster, fusionOptions, ritualOptions, freeSummonZones,
  synchroOptions, xyzOptions, attach, detach, levelOf } from '../../src/engine/index';
import type { DeckList, GameState } from '../../src/engine/index';
import { CARDS } from '../fixtures/cards';

const db = Object.fromEntries(CARDS.map(c => [c.id, c]));
/** Lá Dung hợp/Nghi lễ, Tuner và quái cùng sao luôn được nhét vào Main để fuzz chắc chắn chạm tới tính năng mới. */
const FORCED = ['ca-khia-fusion', 'ca-khia-fusion', 'le-cung-deadline', 'le-cung-deadline', 'cot-song', 'hoi-sinh-sau-deadline', 'thi', 'thi',
  'toang-roi', 'toang-roi', 'chan-zn', 'chan-zn', 'thu-hai', 'thu-hai', 'thu-hai', 'oi-doi-oi', 'oi-doi-oi', 'oi-doi-oi'];
/** Synchro/Xyz luôn có trong Extra Deck. */
const FORCED_EXTRA = ['toang-toan-tap', 'dong-nhu-kien', 'hoi-ae-cot-cheo', 'tong-tai'];
const pool = CARDS.filter(c => !c.limit && !isExtraDeckMonster(c) && !FORCED.includes(c.id)).flatMap(c => [c.id, c.id, c.id]);
const extraPool = CARDS.filter(c => isExtraDeckMonster(c) && !FORCED_EXTRA.includes(c.id)).flatMap(c => [c.id, c.id, c.id]);

/** Main 40 lá ngẫu nhiên (có lá Dung hợp/Nghi lễ/Tuner) + Extra 4–8 lá (có Synchro/Xyz); tối đa 3 bản mỗi lá. */
function fuzzDeck(rng: number): [DeckList, number] {
  let ids: string[], extra: string[], r: number;
  [ids, rng] = shuffle(pool, rng);
  [extra, rng] = shuffle(extraPool, rng);
  [r, rng] = nextRandom(rng);
  return [{ main: [...FORCED, ...ids.slice(0, 40 - FORCED.length)], extra: [...FORCED_EXTRA, ...extra.slice(0, Math.floor(r * 5))] }, rng];
}

const LP_UP = /hồi \d+ LP|đổi LP/;

/** Bất biến Extra Deck: tối đa 1 quái mỗi người trong EMZ; quái Extra Deck không nằm trên tay / trong Main Deck. */
function checkExtra(s: GameState): string | null {
  for (const p of [0, 1] as const) {
    if (s.emz.filter(u => u !== null && s.cards[u].controller === p).length > 1) return `người ${p + 1} có 2 quái trong EMZ`;
    const bad = [...s.players[p].hand, ...s.players[p].deck].find(u => isExtraDeckMonster(db[s.cards[u].defId]));
    if (bad !== undefined) return `quái Extra Deck ${s.cards[bad].defId} nằm ở ${s.cards[bad].zone}`;
  }
  for (const c of Object.values(s.cards)) {
    if (c.zone !== 'overlay') continue;
    if (c.token) return `token ${c.uid} nằm ở overlay`;
    const host = Object.values(s.cards).find(h => h.overlay.includes(c.uid));
    if (!host || (host.zone !== 'mmz' && host.zone !== 'emz') || db[host.defId].monsterType !== 'xyz')
      return `lá ${c.defId} (${c.uid}) ở overlay mà không dưới quái Xyz trên sân`;
  }
  return null;
}

/** Chơi một ván bằng nước đi ngẫu nhiên; ném lỗi kèm seed khi vi phạm bất biến. */
function play(seed: number, stats: { fusion: number; ritual: number; synchro: number; xyz: number }, maxMoves = 3000): GameState {
  let rng = seed * 7919 + 17; // RNG riêng của người chơi ngẫu nhiên
  let d0: DeckList, d1: DeckList;
  [d0, rng] = fuzzDeck(rng);
  [d1, rng] = fuzzDeck(rng);
  let s = createGame({ decks: [d0, d1], seed, db });
  for (let i = 0; i < maxMoves && s.winner === null; i++) {
    const acts = [legalActions(s, 0), legalActions(s, 1)];
    const who = acts.filter(a => a.length).length;
    if (who !== 1) throw new Error(`seed ${seed} nước ${i}: ${who} người có action`);
    const p = acts[0].length ? 0 : 1;
    let r: number;
    [r, rng] = nextRandom(rng);
    const a = acts[p][Math.floor(r * acts[p].length)];
    const lpBefore = s.players[0].lp + s.players[1].lp;
    const logBefore = s.log.length;
    try {
      const res = applyAction(s, p, a);
      s = res.state;
      for (const e of res.events) {
        if (e.type === 'fusionSummoned') stats.fusion++;
        if (e.type === 'ritualSummoned') stats.ritual++;
        if (e.type === 'synchroSummoned') stats.synchro++;
        if (e.type === 'xyzSummoned') stats.xyz++;
      }
    } catch (e) {
      throw new Error(`seed ${seed} nước ${i}: ${JSON.stringify(a)} ném ${(e as Error).message}`);
    }
    if (s.players[0].lp + s.players[1].lp > lpBefore && !s.log.slice(logBefore).some(l => LP_UP.test(l)))
      throw new Error(`seed ${seed} nước ${i}: tổng LP tăng không qua heal/swapLP`);
    const bad = checkExtra(s);
    if (bad) throw new Error(`seed ${seed} nước ${i}: ${bad}`);
  }
  if (s.winner === null) expect(legalActions(s, 0).length + legalActions(s, 1).length).toBeGreaterThan(0);
  return s;
}

test('fuzz: 300 ván nước đi ngẫu nhiên (có Extra Deck) giữ được bất biến', () => {
  const stats = { fusion: 0, ritual: 0, synchro: 0, xyz: 0 };
  let won = 0;
  for (let seed = 1; seed <= 300; seed++) if (play(seed, stats).winner !== null) won++;
  expect(won).toBeGreaterThan(0);
  expect(stats.fusion).toBeGreaterThanOrEqual(1);
  expect(stats.ritual).toBeGreaterThanOrEqual(1);
  expect(stats.synchro).toBeGreaterThanOrEqual(1);
  expect(stats.xyz).toBeGreaterThanOrEqual(1);
}, 600_000);

test('index.ts export API Dung hợp / Nghi lễ / Synchro / Xyz', () => {
  for (const f of [fusionOptions, ritualOptions, freeSummonZones, isExtraDeckMonster, synchroOptions, xyzOptions, attach, detach, levelOf]) expect(typeof f).toBe('function');
});
