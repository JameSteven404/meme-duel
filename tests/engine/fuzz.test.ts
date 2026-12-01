import { createGame, EXTRA_TYPES } from '../../src/engine/setup';
import { applyAction } from '../../src/engine/apply';
import { legalActions } from '../../src/engine/legal';
import { nextRandom, shuffle } from '../../src/engine/rng';
import type { DeckList, GameState } from '../../src/engine/types';
import { CARDS } from '../fixtures/cards';

const db = Object.fromEntries(CARDS.map(c => [c.id, c]));
const pool = CARDS.filter(c => !c.limit && !EXTRA_TYPES.includes(c.monsterType ?? '')).flatMap(c => [c.id, c.id, c.id]);
/** Bộ 40 lá ngẫu nhiên (tối đa 3 bản mỗi lá) từ bộ lá test. */
function deck(rng: number): [DeckList, number] {
  const [ids, r] = shuffle(pool, rng);
  return [{ main: ids.slice(0, 40), extra: [] }, r];
}

const LP_UP = /hồi \d+ LP|đổi LP/;

/** Chơi một ván bằng nước đi ngẫu nhiên; ném lỗi kèm seed khi vi phạm bất biến. */
function play(seed: number, maxMoves = 3000): GameState {
  let rng = seed * 7919 + 17; // RNG riêng của người chơi ngẫu nhiên
  let d0: DeckList, d1: DeckList;
  [d0, rng] = deck(rng);
  [d1, rng] = deck(rng);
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
      s = applyAction(s, p, a).state;
    } catch (e) {
      throw new Error(`seed ${seed} nước ${i}: ${JSON.stringify(a)} ném ${(e as Error).message}`);
    }
    if (s.players[0].lp + s.players[1].lp > lpBefore && !s.log.slice(logBefore).some(l => LP_UP.test(l)))
      throw new Error(`seed ${seed} nước ${i}: tổng LP tăng không qua heal/swapLP`);
  }
  if (s.winner === null) expect(legalActions(s, 0).length + legalActions(s, 1).length).toBeGreaterThan(0);
  return s;
}

test('fuzz: 300 ván nước đi ngẫu nhiên giữ được bất biến', () => {
  let won = 0;
  for (let seed = 1; seed <= 300; seed++) if (play(seed).winner !== null) won++;
  expect(won).toBeGreaterThan(0);
}, 600_000);
