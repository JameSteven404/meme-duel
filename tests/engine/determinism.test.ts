import * as engine from '../../src/engine/index';
import { createGame, applyAction, legalActions, viewFor, currentAtk, currentDef, nextRandom, shuffle, isExtraDeckMonster } from '../../src/engine/index';
import type { DeckList, GameState, PlayerId } from '../../src/engine/index';
import { CARDS } from '../fixtures/cards';

const db = Object.fromEntries(CARDS.map(c => [c.id, c]));
const pool = CARDS.filter(c => !c.limit && !isExtraDeckMonster(c)).flatMap(c => [c.id, c.id, c.id]);
const extraPool = CARDS.filter(isExtraDeckMonster).flatMap(c => [c.id, c.id, c.id]);

/** Một ván nước đi ngẫu nhiên, chỉ dùng API công khai của engine. */
function play(seed: number, maxMoves = 3000): GameState {
  let rng = seed * 7919 + 17;
  let ids: string[];
  let ex: string[];
  [ids, rng] = shuffle(pool, rng);
  [ex, rng] = shuffle(extraPool, rng);
  const d0: DeckList = { main: ids.slice(0, 40), extra: ex.slice(0, 6) };
  [ids, rng] = shuffle(pool, rng);
  [ex, rng] = shuffle(extraPool, rng);
  const d1: DeckList = { main: ids.slice(0, 40), extra: ex.slice(0, 6) };
  let s = createGame({ decks: [d0, d1], seed, db });
  for (let i = 0; i < maxMoves && s.winner === null; i++) {
    const p: PlayerId = legalActions(s, 0).length ? 0 : 1;
    const acts = legalActions(s, p);
    let r: number;
    [r, rng] = nextRandom(rng);
    s = applyAction(s, p, acts[Math.floor(r * acts.length)]).state;
  }
  return s;
}

test('cùng seed 77 → state cuối giống hệt', () => {
  const a = play(77), b = play(77);
  expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  expect(a.log.length).toBeGreaterThan(0);
});

test('index.ts export đủ API công khai', () => {
  for (const k of ['createGame', 'applyAction', 'legalActions', 'viewFor', 'currentAtk', 'currentDef', 'synchroOptions', 'xyzOptions', 'attach', 'detach', 'levelOf',
    'effectAt', 'liveEffectIndices', 'scaleOf', 'pendulumRange', 'pendulumCandidates', 'linkOptions', 'pointedCells', 'linkedMmz', 'extraZones',
    'isLinked', 'coLinked', 'lockedMmz'] as const)
    expect(typeof engine[k]).toBe('function');
  expect(engine.PENDULUM_BASE).toBe(100);
  const s = createGame({ decks: [{ main: pool.slice(0, 40), extra: [] }, { main: pool.slice(0, 40), extra: [] }], seed: 1, db });
  const v = viewFor(s, 0);
  expect(v.players[0].lp).toBe(8000);
  const uid = s.players[0].hand.find(u => db[s.cards[u].defId].kind === 'monster');
  if (uid !== undefined) expect(currentAtk(s, uid)).toBeGreaterThanOrEqual(0), expect(currentDef(s, uid)).toBeGreaterThanOrEqual(0);
});
