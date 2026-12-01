// Mô phỏng bot đấu bot cho thống kê cân bằng (không DOM). Một ván ~0,1–1 s.
import type { CardDef } from '../cards/schema';
import type { DeckList, PlayerId } from '../engine/types';
import { createMatch } from './match';

export interface SimResult {
  winner: PlayerId | 'draw' | null;
  /** GameState.turn lúc hết ván. */
  turns: number;
  /** id các lá từng nằm trên tay mỗi bên (kể cả 5 lá đầu), không trùng. */
  seen: [string[], string[]];
  /** Ván không kết thúc (engine kẹt): winner null. */
  stuck: boolean;
}

/** Chơi một ván giữa hai decklist ({ main: id[], extra: id[] }), cùng seed + cùng bộ = cùng kết quả. */
export function simulate(o: { decks: [DeckList, DeckList]; seed: number; db?: Record<string, CardDef>; firstPlayer?: PlayerId }): SimResult {
  const seen: [Set<string>, Set<string>] = [new Set(), new Set()];
  const m = createMatch({
    ...o, players: [{ kind: 'bot' }, { kind: 'bot' }],
    onState: s => { for (const p of [0, 1] as const) for (const u of s.players[p].hand) seen[p].add(s.cards[u].defId); },
  });
  const s = m.state();
  for (const p of [0, 1] as const) for (const u of s.players[p].hand) seen[p].add(s.cards[u].defId);
  return { winner: s.winner, turns: s.turn, seen: [[...seen[0]], [...seen[1]]], stuck: s.winner === null };
}
