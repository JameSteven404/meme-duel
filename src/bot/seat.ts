import { IllegalActionError } from '../engine/apply';
import { legalActions } from '../engine/legal';
import type { Action, DeckList, PlayerId } from '../engine/types';
import { viewFor } from '../engine/view';
import type { Match } from '../game/match';
import type { BotLevel } from './levels';
import type { Catalogue } from './model';
import { chooseBotAction } from './policy';
import type { SearchOptions } from './search';

/** Lõi trận chỉ cần định nghĩa của lá có trong hai bộ. Catalogue công khai của bot là đối số riêng. */
export function matchDatabase(decks: [DeckList, DeckList], catalogue: Catalogue) {
  const ids = new Set(decks.flatMap(d => [...d.main, ...d.extra]));
  return Object.fromEntries([...ids].filter(id => Object.hasOwn(catalogue, id) && catalogue[id]).map(id => [id, catalogue[id]]));
}

export function botSeat(level: BotLevel, player: PlayerId, catalogue: Catalogue, search?: SearchOptions) {
  let turn = 0;
  let moves = 0;
  const uses = new Map<string, number>();
  const key = (a: Action) => a.type === 'activate' ? `${a.uid}:${a.effectIndex}` : undefined;
  return (match: Match) => {
    const state = match.state();
    if (turn !== state.turn) {
      turn = state.turn;
      moves = 0;
      uses.clear();
    }
    const legal = legalActions(state, player);
    if (!legal.length) throw new Error(`Bot ${player + 1} không có hành động, lượt ${turn}.`);
    const candidates = legal.filter(a => (uses.get(key(a) ?? '') ?? 0) < 3);
    const safe = candidates.find(a => a.type === 'pass' || a.type === 'nextPhase');
    const actions = ++moves > 100 && safe ? [safe] : candidates.length ? candidates : legal;
    const start = performance.now();
    const choice = actions.length === 1 ? actions[0] : chooseBotAction(level, {
      view: viewFor(state, player), player, actions,
    }, catalogue, search);
    const milliseconds = performance.now() - start;
    try {
      match.submit(player, choice);
      const effect = key(choice);
      if (effect) uses.set(effect, (uses.get(effect) ?? 0) + 1);
    } catch (error) {
      if (!(error instanceof IllegalActionError) || !safe || safe === choice) throw error;
      match.submit(player, safe);
    }
    return { milliseconds, choices: actions.length };
  };
}
