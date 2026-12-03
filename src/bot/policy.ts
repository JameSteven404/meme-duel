import { nextRandom } from '../engine/rng';
import type { Action, PlayerId } from '../engine/types';
import type { PlayerView } from '../engine/view';
import { scoredActions } from './greedy';
import type { BotLevel } from './levels';
import { model, type Catalogue } from './model';
import { search, type SearchOptions } from './search';

export interface Decision {
  view: PlayerView;
  player: PlayerId;
  actions: readonly Action[];
}

export function chooseBotAction(level: BotLevel, { view, player, actions }: Decision, db: Catalogue, options?: SearchOptions): Action {
  const started = performance.now();
  if (!actions.length) throw new Error('Bot không có nước hợp lệ.');
  if (actions.length === 1) return actions[0];
  // Seed riêng của chính sách, chỉ lấy từ bộ đếm người chơi thấy được.
  const noise = Math.imul(view.turn, 0x85ebca6b) ^ Math.imul(view.nextUid, 0xc2b2ae35)
    ^ Math.imul(view.log.length + player, 0x27d4eb2d) ^ actions.length;
  if (level === 1) {
    const [skip, next] = nextRandom(noise);
    if (view.phase === 'battle' && skip < 0.55) {
      const phase = actions.find(a => a.type === 'nextPhase');
      if (phase) return phase;
    }
    return actions[Math.floor(nextRandom(next)[0] * actions.length)];
  }
  const deck = level >= 4 ? options?.ownDeck : undefined;
  const position = model(view, player, db, undefined, deck);
  const ranked = scoredActions(position, player, actions, level === 2 || level === 3 ? level : 4);
  return level <= 3 ? ranked[0].action : search(level as 4 | 5, position, view, player, db, ranked, noise, options, started);
}
