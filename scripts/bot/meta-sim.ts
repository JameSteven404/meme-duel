import { botSeat, matchDatabase } from '../../src/bot/seat';
import { CARD_DB, DECKS } from '../../src/game/decks';
import { createMatch } from '../../src/game/match';
import type { GameState, PlayerId } from '../../src/engine/types';

export { CARD_DB, DECKS };
export { fixtureAt, summarizeMeta } from './meta-stats';

const seats = [0, 1] as const;
export type MetaLevel = 3 | 5;

export interface MetaFixture {
  seed: number;
  firstPlayer: PlayerId;
  /** Thứ tự ghế khác với thứ tự cặp khi đổi ghế. */
  swapped: boolean;
}

function observations() {
  return { drawn: new Set<string>(), seen: new Set<string>(), played: new Set<string>() };
}

export function playMetaGame(
  pair: [string, string], fixture: MetaFixture, level: MetaLevel, maxMoves: number,
) {
  const { seed, firstPlayer, swapped } = fixture;
  const [a, b] = pair.map(id => deckById.get(id)!);
  const decks = swapped ? [b.list, a.list] as const : [a.list, b.list] as const;
  const [left, right] = decks;
  const cards = seats.map(observations);
  const idle = [0, 0];
  let moves = 0;
  let movesThisTurn = 0;
  let maxTurnMoves = 0;
  let idleStreak = 0;
  let turn = 1;
  let turnPlayer = firstPlayer;
  let acted = false;

  function endTurn() {
    idle[turnPlayer] = acted ? 0 : idle[turnPlayer] + 1;
    idleStreak = Math.max(idleStreak, idle[turnPlayer]);
    maxTurnMoves = Math.max(maxTurnMoves, movesThisTurn);
  }

  function seeHand(s: GameState, opening = false) {
    for (const p of seats) for (const u of s.players[p].hand) {
      const id = s.cards[u].defId;
      cards[p].seen.add(id);
      if (opening) cards[p].drawn.add(id);
    }
  }

  const match = createMatch({
    decks: [left, right], seed, firstPlayer, db: matchDatabase([left, right], CARD_DB),
    players: [{ kind: 'remote' }, { kind: 'remote' }],
    onState(s, events) {
      for (const { type, card, player } of events) {
        const id = card === undefined ? undefined : s.cards[card]?.defId;
        if (id && type === 'drew') cards[player].drawn.add(id);
        if (id && (type === 'drew' || type === 'addedToHand')) cards[player].seen.add(id);
        if (id && (type === 'summoned' || type === 'activated' || type === 'flipped')) {
          cards[player].played.add(id);
        }
        if (player === turnPlayer && ['summoned', 'activated', 'flipped', 'attackDeclared'].includes(type)) acted = true;
      }
      const side = s.players[turnPlayer];
      for (const u of [...side.mmz, ...side.stz, side.field]) {
        const c = u === null ? undefined : s.cards[u];
        if (c?.setTurn === turn && !c.faceUp) {
          cards[turnPlayer].played.add(c.defId);
          acted = true;
        }
      }
      seeHand(s);
      if (s.turn !== turn) {
        endTurn();
        turn = s.turn;
        turnPlayer = s.turnPlayer;
        acted = false;
        movesThisTurn = 0;
      }
    },
  });
  const bots = seats.map(p => botSeat(level, p, CARD_DB, { milliseconds: null, ownDeck: decks[p] }));
  const swap = (seat: PlayerId) => swapped ? 1 - seat : seat;
  let error: string | undefined;
  try {
    seeHand(match.state(), true);
    for (let p = match.actor(); p !== null && moves < maxMoves; p = match.actor()) {
      moves++;
      movesThisTurn++;
      bots[p](match);
    }
  } catch (cause) {
    error = cause instanceof Error ? (cause.stack ?? cause.message).split('\n').slice(0, 5).join('\n') : String(cause);
  } finally {
    match.dispose();
  }
  const state = match.state();
  const winner = state.winner;
  maxTurnMoves = Math.max(maxTurnMoves, movesThisTurn);
  return {
    ...fixture, first: swap(firstPlayer),
    winner: winner === 0 || winner === 1 ? swap(winner) : winner,
    turns: state.turn, moves, maxTurnMoves, idleStreak,
    end: error ? 'error' : winner === null ? 'limit' : state.drewFromEmpty.some(Boolean) ? 'deckout'
      : state.players.some(side => side.lp <= 0) ? 'lp' : 'effect',
    cards: (swapped ? [...cards].reverse() : cards).map(({ drawn, seen, played }) => ({
      drawn: [...drawn].sort(), seen: [...seen].sort(), played: [...played].sort(),
    })),
    ...(error || winner === null || state.turn === 1 ? {
      diagnostic: { error, phase: state.phase, log: state.log.slice(-8), lp: state.players.map(side => side.lp) },
    } : {}),
  };
}

const deckById = new Map(DECKS.map(deck => [deck.id, deck]));
