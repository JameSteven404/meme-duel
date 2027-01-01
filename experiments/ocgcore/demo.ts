import { cardType, OcgCore } from './core.ts';
import type { CardData, OcgDuel, Placement, Scripts } from './core.ts';
import { command, integers, location, message, position, Reader, selectCards, selectPlaces } from './wire.ts';
import type { Player, Prompt } from './wire.ts';

const signal = 99010000;
const names = ['Trạm Đèn', 'Bến Gió'] as const;
const monsters = ([0, 1] as const).map(player => Array.from({ length: 13 }, (_, index): CardData => ({
  code: signal + 10 + player * 20 + index,
  type: cardType.normal,
  level: 4,
  atk: 1330 + (index * 7 % 13) * 50 + player * 20,
  def: 900 + index * 40,
})));
const cards: CardData[] = [{ code: signal, type: cardType.spell }, ...monsters.flat()];
const stats = new Map(cards.map(card => [card.code, card]));
const decks = monsters.map(monsterList => [signal, ...monsterList.map(card => card.code)].flatMap(code => [code, code, code]));

function shuffle(deck: readonly number[], seed: number): number[] {
  const result = [...deck];
  let state = (seed >>> 0) || 1;
  for (let i = result.length - 1; i > 0; i--) {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    const other = (state >>> 0) % (i + 1);
    [result[i], result[other]] = [result[other], result[i]];
  }
  return result;
}

/** Ocgcore draws from the back of its deck. The public fixture order starts at the top. */
export function deckPlacements(player: Player, topFirst: readonly number[]): Placement[] {
  return [...topFirst].reverse().map(code => ({ code, player, location: location.deck, slot: 0, position: position.set }));
}

function attackValue(code: number): number { return stats.get(code)?.atk ?? 0; }

function bestIndex<T extends { code: number }>(cards: readonly T[], value: (code: number) => number): number {
  let best = 0;
  for (let i = 1; i < cards.length; i++) {
    if (value(cards[i].code) > value(cards[best].code)) best = i;
  }
  return best;
}

export function basicAnswer(prompt: Prompt): Uint8Array {
  switch (prompt.kind) {
    case 'chain': return integers(prompt.forced ? 0 : -1);
    case 'position':
      for (const flag of [position.attack, position.defense, position.set]) {
        if (prompt.options & flag) return integers(flag);
      }
      throw new Error('No supported battle position');
    case 'place':
      if (prompt.places.length < prompt.count) throw new Error('Too few legal zones');
      return selectPlaces(...prompt.places.slice(0, prompt.count));
    case 'card':
      return selectCards(...Array.from({ length: prompt.min }, (_, index) => index));
    case 'one': return prompt.done ? integers(-1) : integers(1, 0);
    case 'yesNo': return integers(1);
    case 'sort': return Uint8Array.of(0xff);
    case 'idle':
      if (prompt.battle) return command(6);
      if (prompt.end) return command(7);
      throw new Error('Demo bot cannot leave Main Phase');
    case 'battle':
      if (prompt.end) return command(3);
      if (prompt.main2) return command(2);
      throw new Error('Demo bot cannot leave Battle Phase');
  }
}

function answer(prompt: Prompt): Uint8Array {
  if (prompt.kind === 'idle') {
    if (prompt.activate.length) return command(5);
    if (prompt.summon.length) return command(0, bestIndex(prompt.summon, attackValue));
  }
  if (prompt.kind === 'battle' && prompt.attack.length) return command(1, bestIndex(prompt.attack, attackValue));
  if (prompt.kind === 'card' && prompt.min === 1) {
    return selectCards(bestIndex(prompt.cards, code => -attackValue(code)));
  }
  return basicAnswer(prompt);
}

export interface DuelResult {
  seed: number;
  deckNames: typeof names;
  deckSizes: [number, number];
  winner: Player;
  winReason: number;
  lp: [number, number];
  turns: number;
  prompts: number;
  steps: number;
  summons: number;
  attacks: number;
  spellActivations: number;
  elapsedMs: number;
}

export function playDemo(core: OcgCore, scripts: Scripts, seed = 27): DuelResult {
  const start = performance.now();
  // Each opening hand gets one demo spell to exercise Lua for every seed.
  const placements = ([0, 1] as const).flatMap(p => deckPlacements(p, [
    signal, ...shuffle(decks[p].slice(1), seed ^ ((p + 1) * 0x9e3779b9)),
  ]));
  const duel = core.duel({ seed, cards, placements, scripts });
  try {
    return finishDemo(duel, seed, start);
  } finally {
    duel.close();
  }
}

function finishDemo(duel: OcgDuel, seed: number, start: number): DuelResult {
  let turns = 0;
  let prompts = 0;
  let summons = 0;
  let attacks = 0;
  let spellActivations = 0;
  let winner: Player | undefined;
  let winReason = 0;
  for (let steps = 1; steps <= 3000; steps++) {
    const step = duel.step();
    for (const event of step.events) {
      if (event.kind === message.turn) turns++;
      if (event.kind === message.summoned) summons++;
      if (event.kind === message.attack) attacks++;
      if (event.kind === message.chaining && new Reader(event.data).u32() === signal) spellActivations++;
      if (event.kind === message.win) {
        const win = new Reader(event.data);
        winner = win.player();
        winReason = win.u8();
      }
    }
    if (step.prompt) {
      duel.respond(answer(step.prompt));
      prompts++;
    }
    if (step.status !== 'ended') continue;
    if (winner === undefined || turns < 2 || !summons || !attacks || spellActivations < 2) throw new Error('No completed sample duel');
    const [a, b] = duel.field();
    return {
      seed, deckNames: names, deckSizes: [decks[0].length, decks[1].length], winner, winReason,
      lp: [Math.max(0, a.lp), Math.max(0, b.lp)], turns, prompts, steps, summons, attacks, spellActivations, elapsedMs: performance.now() - start,
    };
  }
  throw new Error('Demo exceeded 3,000 core steps at seed ' + seed);
}
