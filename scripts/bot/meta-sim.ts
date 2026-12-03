import { botSeat, matchDatabase } from '../../src/bot/seat';
import { createGame } from '../../src/engine/setup';
import type { DeckList, GameState, PlayerId } from '../../src/engine/types';
import { CARD_DB, DECKS, hiddenSampleDecks } from '../../src/game/decks';
import { createMatch } from '../../src/game/match';

export { CARD_DB, DECKS };
export { fixtureAt, summarizeMeta } from './meta-stats';

const seats = [0, 1] as const;
export type MetaLevel = 3 | 4 | 5;

function isDeckList(value: unknown): value is DeckList {
  if (typeof value !== 'object' || value === null || !('main' in value) || !('extra' in value)) return false;
  const ids = (part: unknown): part is string[] => Array.isArray(part) && part.every(id => typeof id === 'string');
  return ids(value.main) && ids(value.extra);
}

export function metaInputs(includeHidden = false, overrides: unknown = {}) {
  const hidden = includeHidden ? hiddenSampleDecks() : undefined;
  const cards = hidden?.cards ?? CARD_DB;
  const decks = new Map([...DECKS, ...(hidden?.decks ?? [])].map(deck => [deck.id, deck]));
  if (typeof overrides !== 'object' || overrides === null || Array.isArray(overrides)) {
    throw new Error('--lists phải là object có id bộ mẫu làm khóa.');
  }
  for (const [id, list] of Object.entries(overrides)) {
    const deck = decks.get(id);
    if (!deck) throw new Error(`Không có bộ mẫu ${id}.`);
    if (!isDeckList(list)) throw new Error(`Danh sách ${id} cần main và extra là mảng id lá.`);
    decks.set(id, { ...deck, list });
  }
  for (const { id, list } of decks.values()) {
    try {
      createGame({ decks: [list, list], seed: 0, db: cards });
    } catch (error) {
      throw new Error(`Danh sách ${id}: ${error instanceof Error ? error.message : String(error)}`, { cause: error });
    }
  }
  return { cards, decks };
}

const publicInputs = metaInputs();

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
  pair: [string, string], fixture: MetaFixture, level: MetaLevel, maxMoves: number, inputs = publicInputs,
) {
  const { seed, firstPlayer, swapped } = fixture;
  const [a, b] = pair.map(id => inputs.decks.get(id)!.list);
  const decks = swapped ? [b, a] as const : [a, b] as const;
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
  const countedSets = new Set<number>();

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
    decks: [left, right], seed, firstPlayer, db: matchDatabase([left, right], inputs.cards),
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
        if (c?.setTurn === turn && !c.faceUp && !countedSets.has(c.uid)) {
          countedSets.add(c.uid);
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
        countedSets.clear();
      }
    },
  });
  const bots = seats.map(p => botSeat(level, p, inputs.cards, { milliseconds: null, ownDeck: decks[p] }));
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
    ...(error || winner === null || state.turn === 1 || maxTurnMoves >= 100 || idleStreak >= 3 ? {
      diagnostic: { error, phase: state.phase, log: state.log.slice(-8), lp: state.players.map(side => side.lp) },
    } : {}),
  };
}
