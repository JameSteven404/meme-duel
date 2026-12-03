import type { SampleDeck } from '../../src/game/decks';
import type { MetaFixture, playMetaGame } from './meta-sim';

type Game = ReturnType<typeof playMetaGame>;
type Side = 0 | 1;
const sides = [0, 1] as const;
const z95 = 1.959963984540054;
const smallSampleT95 = [
  12.706, 4.303, 3.182, 2.776, 2.571, 2.447, 2.365, 2.306, 2.262, 2.228,
  2.201, 2.179, 2.160, 2.145, 2.131, 2.120, 2.110, 2.101, 2.093, 2.086,
  2.080, 2.074, 2.069, 2.064, 2.060, 2.056, 2.052, 2.048, 2.045, 2.042,
];

/** Tráo ghế và quyền đi trước trong mỗi nhóm bốn ván, dùng seed độc lập cho từng ván. */
export function fixtureAt(baseSeed: number, index: number): MetaFixture {
  return {
    seed: (baseSeed + index) >>> 0,
    firstPlayer: (index % 2) as Side,
    swapped: index % 4 >= 2,
  };
}

export function proportion(wins: number, n: number) {
  if (!n) return { wins, n, rate: null, ci95: null };
  const rate = wins / n;
  const z2 = z95 * z95;
  const center = (rate + z2 / (2 * n)) / (1 + z2 / n);
  const radius = z95 * Math.sqrt(rate * (1 - rate) / n + z2 / (4 * n * n)) / (1 + z2 / n);
  return { wins, n, rate, ci95: [Math.max(0, center - radius), Math.min(1, center + radius)] };
}

export function duration(values: number[]) {
  const n = values.length;
  if (!n) return { n, mean: null, ci95: null };
  const mean = values.reduce((total, value) => total + value, 0) / n;
  if (n < 2) return { n, mean, ci95: null };
  const variance = values.reduce((total, value) => total + (value - mean) ** 2, 0) / (n - 1);
  const critical = smallSampleT95[n - 2] ?? (n <= 61 ? 2.042 : n <= 121 ? 2.000 : 1.980);
  const radius = critical * Math.sqrt(variance / n);
  return { n, mean, ci95: [Math.max(0, mean - radius), mean + radius] };
}

const completed = (game: Game) => game.winner !== null && game.end !== 'error';
const gameStats = (games: Game[], wonBy: (game: Game) => number) =>
  proportion(games.reduce((n, g) => n + Number(g.winner === wonBy(g)), 0), games.length);

function matchup([a, b]: [string, string], games: Game[]) {
  const finished = games.filter(completed);
  return {
    a, b, attempted: games.length,
    draws: finished.filter(game => game.winner === 'draw').length,
    first: gameStats(finished, game => game.first),
    turns: duration(finished.map(game => game.turns)),
    sides: sides.map(side => ({
      all: gameStats(finished, () => side),
      first: gameStats(finished.filter(game => game.first === side), () => side),
      second: gameStats(finished.filter(game => game.first !== side), () => side),
    })),
  };
}

interface Appearance { game: Game; side: Side }

function deckStats(deck: SampleDeck, appearances: Appearance[]) {
  const wins = (rows: Appearance[]) => proportion(rows.filter(({ game, side }) => game.winner === side).length, rows.length);
  const perCard = (id: string) => {
    const has = (mode: 'drawn' | 'seen' | 'played') => appearances.filter(({ game, side }) => game.cards[side][mode].includes(id));
    const drawn = has('drawn');
    const seen = has('seen');
    const played = has('played');
    return {
      copies: [...deck.list.main, ...deck.list.extra].filter(card => card === id).length,
      played: proportion(played.length, appearances.length),
      winDrawn: wins(drawn),
      winUndrawn: wins(appearances.filter(({ game, side }) => !game.cards[side].drawn.includes(id))),
      winSeen: wins(seen),
      winPlayed: wins(played),
    };
  };
  return {
    id: deck.id, name: deck.name, list: deck.list,
    win: wins(appearances),
    first: wins(appearances.filter(({ game, side }) => game.first === side)),
    second: wins(appearances.filter(({ game, side }) => game.first !== side)),
    turns: duration(appearances.map(({ game }) => game.turns)),
    cards: Object.fromEntries([...new Set([...deck.list.main, ...deck.list.extra])].sort().map(id => [id, perCard(id)])),
  };
}

export function summarizeMeta(decks: SampleDeck[], results: { pair: [string, string]; games: Game[] }[]) {
  const games = results.flatMap(row => row.games);
  const finished = games.filter(completed);
  const forDeck = new Map(decks.map(deck => [deck.id, [] as Appearance[]]));
  for (const { pair, games } of results) for (const game of games) {
    if (completed(game)) for (const side of sides) forDeck.get(pair[side])!.push({ game, side });
  }
  const diagnostics = results.flatMap(({ pair, games }) => games.flatMap(game => {
    if (completed(game) && game.turns > 1 && game.maxTurnMoves < 100 && game.idleStreak < 3) return [];
    const { cards: _cards, ...detail } = game;
    return [{ pair, ...detail }];
  }));
  return {
    attempted: games.length, completed: finished.length,
    draws: finished.filter(game => game.winner === 'draw').length,
    deckouts: finished.filter(game => game.end === 'deckout').length,
    failures: games.filter(game => game.end === 'error').length,
    limits: games.filter(game => game.end === 'limit').length,
    turnOneWins: finished.filter(game => game.turns === 1 && game.winner !== 'draw').length,
    first: gameStats(finished, game => game.first),
    second: gameStats(finished, game => 1 - game.first),
    turns: duration(finished.map(game => game.turns)),
    moves: duration(finished.map(game => game.moves)),
    pairs: results.map(({ pair, games }) => matchup(pair, games)),
    decks: decks.map(deck => deckStats(deck, forDeck.get(deck.id)!)),
    diagnostics,
  };
}
