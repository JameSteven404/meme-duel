import { initialWeights, trainedWeights, type Weights } from '../../src/bot/evaluate';
import type { BotLevel } from '../../src/bot/levels';
import { botSeat, matchDatabase } from '../../src/bot/seat';
import type { DeckList, PlayerId } from '../../src/engine/types';
import { CARD_DB } from '../../src/game/decks';
import { createMatch } from '../../src/game/match';
import { coverage, decks } from './decks';

export { coverage, initialWeights, trainedWeights };

interface Job {
  seed: number;
  firstPlayer: PlayerId;
  challenger: PlayerId;
  decks: [number, number];
  levels: [BotLevel, BotLevel];
  weights?: Weights;
  timed: boolean;
}

export function simulate(job: Job) {
  const { seed, firstPlayer } = job;
  const lists = job.decks.map(index => decks[index].list) as [DeckList, DeckList];
  const match = createMatch({ decks: lists, seed, firstPlayer, db: matchDatabase(lists, CARD_DB),
    players: [{ kind: 'remote' }, { kind: 'remote' }] });
  const seats = ([0, 1] as const).map(p => botSeat(job.levels[p === job.challenger ? 0 : 1], p, CARD_DB, {
    milliseconds: job.timed ? undefined : null, weights: p === job.challenger ? job.weights : undefined, ownDeck: lists[p],
  }));
  const timing = [[0, 0, 0], [0, 0, 0]]; // số quyết định, tổng ms, tối đa ms
  try {
    for (let i = 0, p = match.actor(); i < 2500 && p !== null; i++, p = match.actor()) {
      const { milliseconds, choices } = seats[p](match);
      if (choices < 2) continue;
      const side = timing[p === job.challenger ? 0 : 1];
      side[0]++;
      side[1] += milliseconds;
      side[2] = Math.max(side[2], milliseconds);
    }
    const { winner, turn } = match.state();
    return { winner, turn, timing };
  } catch (error) {
    const { turn, phase, log } = match.state();
    return { winner: null, turn, timing, failure: { phase, message: error instanceof Error ? error.stack : String(error), log: log.slice(-5) } };
  } finally {
    match.dispose();
  }
}
