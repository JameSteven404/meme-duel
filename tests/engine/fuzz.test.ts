import { createGame, applyAction, legalActions, nextRandom, shuffle, isExtraDeckMonster, fusionOptions, ritualOptions, freeSummonZones,
  synchroOptions, xyzOptions, attach, detach, levelOf, PENDULUM_BASE, effectAt, liveEffectIndices, scaleOf, pendulumRange, pendulumCandidates,
  linkOptions, pointedCells, linkedMmz, extraZones, isLinked, coLinked, lockedMmz, pendulumSummonsAllowed } from '../../src/engine/index';
import type { Action, DeckList, GameEvent, GameState, PlayerId } from '../../src/engine/index';
import { CARDS } from '../fixtures/cards';

const db = Object.fromEntries(CARDS.map(c => [c.id, c]));
/** Lá Dung hợp/Nghi lễ, Tuner và quái cùng sao luôn được nhét vào Main để fuzz chắc chắn chạm tới tính năng mới. */
const FORCED = ['ca-khia-fusion', 'ca-khia-fusion', 'le-cung-deadline', 'le-cung-deadline', 'cot-song', 'hoi-sinh-sau-deadline', 'thi', 'thi',
  'toang-roi', 'toang-roi', 'chan-zn', 'chan-zn', 'thu-hai', 'thu-hai', 'thu-hai', 'oi-doi-oi', 'oi-doi-oi', 'oi-doi-oi',
  // Pendulum Scale 2 và 7: gọi được sao 3-6 (hai lá này sao 4 và 6).
  'quay-xe', 'quay-xe', 'quay-xe', 'toi-cong-chuyen', 'toi-cong-chuyen', 'toi-cong-chuyen'];
/** Synchro/Xyz/Link luôn có trong Extra Deck. */
const FORCED_EXTRA = ['toang-toan-tap', 'dong-nhu-kien', 'hoi-ae-cot-cheo', 'tong-tai', 'link-top', 'rep-tin-nhan', 'ban-be-xa-giao'];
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
  for (const c of Object.values(s.cards)) {
    const d = db[c.defId];
    if (!d) continue; // token
    if (d.monsterType === 'link' && (c.zone === 'mmz' || c.zone === 'emz') && (!c.faceUp || c.position !== 'atk'))
      return `quái Link ${c.defId} (${c.uid}) ở thế thủ hoặc úp`;
    // Lá Main Deck chỉ vào Extra Deck khi là Pendulum ngửa.
    if (c.zone === 'extra' && !isExtraDeckMonster(d) && !(d.pendulum && c.faceUp)) return `lá ${c.defId} (${c.uid}) úp trong Extra Deck`;
  }
  return null;
}

type Stats = { fusion: number; ritual: number; synchro: number; xyz: number; link: number; pendulum: number };

/** Bất biến theo event của một action: quái Link vừa gọi nằm ở ô được trỏ tới / EMZ; Pendulum bị phá không nằm úp trong Extra Deck; số lần Triệu hồi Pendulum. */
function checkEvents(before: GameState, s: GameState, p: PlayerId, a: Action, events: GameEvent[], perTurn: Map<string, number>, stats: Stats): string | null {
  let pend = false;
  // Đếm theo action của người gọi: event pendulumSummoned có thể nổ trong nước pass của đối thủ, và lần gọi bị vô hiệu không có event nào.
  if (a.type === 'pendulumSummon') {
    const k = `${before.turn}:${p}`;
    const n = (perTurn.get(k) ?? 0) + 1;
    perTurn.set(k, n);
    if (n > pendulumSummonsAllowed(before, p)) return `Triệu hồi Pendulum lần ${n} trong lượt ${before.turn}`;
  }
  for (const e of events) {
    if (e.type === 'fusionSummoned') stats.fusion++;
    if (e.type === 'ritualSummoned') stats.ritual++;
    if (e.type === 'synchroSummoned') stats.synchro++;
    if (e.type === 'xyzSummoned') stats.xyz++;
    if (e.type === 'pendulumSummoned') pend = true;
    const c = e.card === undefined ? undefined : s.cards[e.card];
    if (!c) continue;
    if (e.type === 'linkSummoned') {
      stats.link++;
      const i = s.players[c.controller].mmz.indexOf(c.uid);
      if (c.zone === 'mmz' && !linkedMmz(s, c.controller).includes(i)) return `quái Link ${c.defId} gọi vào MMZ ${i} không được trỏ tới`;
    }
    if (e.type === 'destroyed' && db[c.defId]?.pendulum && c.zone === 'extra' && !c.faceUp) return `Pendulum ${c.defId} bị phá mà nằm úp trong Extra Deck`;
  }
  if (pend) stats.pendulum++;
  return null;
}

/** Chơi một ván bằng nước đi ngẫu nhiên; ném lỗi kèm seed khi vi phạm bất biến. */
function play(seed: number, stats: Stats, maxMoves = 3000): GameState {
  let rng = seed * 7919 + 17; // RNG riêng của người chơi ngẫu nhiên
  let d0: DeckList, d1: DeckList;
  [d0, rng] = fuzzDeck(rng);
  [d1, rng] = fuzzDeck(rng);
  let s = createGame({ decks: [d0, d1], seed, db });
  const perTurn = new Map<string, number>();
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
    const before = s;
    let events: GameEvent[];
    try {
      ({ state: s, events } = applyAction(s, p, a));
    } catch (e) {
      throw new Error(`seed ${seed} nước ${i}: ${JSON.stringify(a)} ném ${(e as Error).message}`);
    }
    const badEv = checkEvents(before, s, p, a, events, perTurn, stats);
    if (badEv) throw new Error(`seed ${seed} nước ${i}: ${badEv}`);
    if (s.players[0].lp + s.players[1].lp > lpBefore && !s.log.slice(logBefore).some(l => LP_UP.test(l)))
      throw new Error(`seed ${seed} nước ${i}: tổng LP tăng không qua heal/swapLP`);
    const bad = checkExtra(s);
    if (bad) throw new Error(`seed ${seed} nước ${i}: ${bad}`);
  }
  if (s.winner === null) expect(legalActions(s, 0).length + legalActions(s, 1).length).toBeGreaterThan(0);
  return s;
}

test('fuzz: 300 ván nước đi ngẫu nhiên (có Extra Deck, Pendulum, Link) giữ được bất biến', () => {
  const stats: Stats = { fusion: 0, ritual: 0, synchro: 0, xyz: 0, link: 0, pendulum: 0 };
  let won = 0;
  for (let seed = 1; seed <= 300; seed++) if (play(seed, stats).winner !== null) won++;
  expect(won).toBeGreaterThan(0);
  expect(stats.fusion).toBeGreaterThanOrEqual(1);
  expect(stats.ritual).toBeGreaterThanOrEqual(1);
  expect(stats.synchro).toBeGreaterThanOrEqual(1);
  expect(stats.xyz).toBeGreaterThanOrEqual(1);
  expect(stats.link).toBeGreaterThanOrEqual(1);
  expect(stats.pendulum).toBeGreaterThanOrEqual(1);
}, 600_000);

test('fuzz checkEvents đếm mỗi action pendulumSummon, kể cả khi không có event', () => {
  const s = createGame({ decks: [fuzzDeck(1)[0], fuzzDeck(2)[0]], seed: 1, db });
  const stats: Stats = { fusion: 0, ritual: 0, synchro: 0, xyz: 0, link: 0, pendulum: 0 };
  const perTurn = new Map<string, number>();
  const a: Action = { type: 'pendulumSummon' };
  expect(checkEvents(s, s, 0, a, [], perTurn, stats)).toBeNull();
  expect(checkEvents(s, s, 1, a, [], perTurn, stats)).toBeNull(); // lượt riêng của người 2
  expect(checkEvents(s, s, 0, a, [], perTurn, stats)).toMatch(/lần 2/);
});

test('index.ts export API Dung hợp / Nghi lễ / Synchro / Xyz', () => {
  for (const f of [fusionOptions, ritualOptions, freeSummonZones, isExtraDeckMonster, synchroOptions, xyzOptions, attach, detach, levelOf]) expect(typeof f).toBe('function');
});

test('index.ts export API Pendulum / Link', () => {
  expect(PENDULUM_BASE).toBe(100);
  for (const f of [effectAt, liveEffectIndices, scaleOf, pendulumRange, pendulumCandidates, pendulumSummonsAllowed, linkOptions, pointedCells, linkedMmz,
    extraZones, isLinked, coLinked, lockedMmz]) expect(typeof f).toBe('function');
});
