import type { Weights } from '../../src/bot/evaluate';
import { botSeat, matchDatabase } from '../../src/bot/seat';
import type { BotLevel } from '../../src/bot/levels';
import type { CardDef } from '../../src/cards/schema';
import { validateCard } from '../../src/cards/validate';
import type { DeckList, PlayerId } from '../../src/engine/types';
import { isExtraDeckMonster } from '../../src/engine/zones';
import firstEdition from '../../docs/balance/effects-v1.json';
import { createMatch } from '../../src/game/match';

export { initialWeights } from '../../src/bot/evaluate';
const v1 = firstEdition.flatMap(raw => {
  const result = validateCard(raw);
  return result.ok ? [result.card] : [];
});
const ids = new Set(v1.map(card => card.id));
const cards = v1.filter(card => card.monsterType !== 'ritual' || (card.ritualSpell && ids.has(card.ritualSpell)));
const catalogue = Object.fromEntries(cards.map(card => [card.id, card]));
const copies = (d: CardDef) => Array<string>(d.limit ?? 3).fill(d.id);
const summonSpell = (d: CardDef) => d.monsterType === 'ritual' || d.effects.some(e =>
  e.actions?.some(a => a.type === 'fusionSummon' || a.type === 'ritualSummon'));

// Dựng bộ mẫu theo danh sách V1 để các đợt mở rộng không đổi bài thi đã công bố.
export const ladderDecks = ['ai-hoi', 'ca-khia', 'toang', 'hoi-ae', 'lat-keo'].map((tag): DeckList => {
  const themed = cards.filter(d => d.tags.includes(tag) && !isExtraDeckMonster(d));
  themed.sort((a, b) => Number(summonSpell(b)) - Number(summonSpell(a)));
  const filler = cards.filter(d => d.tags.includes('trung-lap') && !isExtraDeckMonster(d));
  return {
    main: [...themed, ...filler].flatMap(copies).slice(0, 40),
    extra: cards.filter(d => d.tags.includes(tag) && isExtraDeckMonster(d)).flatMap(copies).slice(0, 15),
  };
});

export interface DuelJob {
  seed: number;
  firstPlayer: PlayerId;
  decks: [number, number];
  levels: [BotLevel, BotLevel];
  weights?: [Weights | undefined, Weights | undefined];
}

/** Self-play dùng cùng bộ điều khiển trận và ghế bot với trang chơi. Hai chính sách được truyền riêng cho từng ghế. */
export function simulate({ seed, firstPlayer, decks: picks, levels, weights }: DuelJob) {
  const decks: [DeckList, DeckList] = [ladderDecks[picks[0]], ladderDecks[picks[1]]];
  const match = createMatch({ decks, seed, firstPlayer, db: matchDatabase(decks, catalogue), players: [{ kind: 'remote' }, { kind: 'remote' }] });
  const seat = ([0, 1] as const).map(p => botSeat(levels[p], p, catalogue, { milliseconds: null, weights: weights?.[p] }));
  const counters = () => ({ moves: 0, decisions: 0, totalMs: 0, maxMs: 0 });
  const stats = [counters(), counters()];
  try {
    for (let i = 0, p = match.actor(); i < 2500 && p !== null; i++, p = match.actor()) {
      const { milliseconds, choices } = seat[p](match);
      const n = stats[p];
      n.moves++;
      if (choices > 1) n.decisions++;
      n.totalMs += milliseconds;
      n.maxMs = Math.max(n.maxMs, milliseconds);
    }
    const result = match.state();
    return { winner: result.winner, turns: result.turn, stats };
  } catch (cause) {
    const { turn, phase, prompt, log } = match.state();
    throw new Error(JSON.stringify({ seed, firstPlayer, picks, levels, turn, phase, prompt, log: log.slice(-6) }), { cause });
  } finally { match.dispose(); }
}
