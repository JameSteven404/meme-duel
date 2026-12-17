import { isAction } from '../src/net/protocol';
import { createMatch, type Match, type MatchView } from '../src/game';
import type { Action, DeckList, GameEvent } from '../src/engine/types';

export type BotRequest =
  | { type: 'start'; decks: [DeckList, DeckList]; seed: number; delay: number }
  | { type: 'action'; action: Action };
export type BotReply = { view: MatchView; events: GameEvent[] } | { error: string };

let match: Match | undefined;
self.onmessage = ({ data }: MessageEvent<BotRequest>) => {
  try {
    if (data.type === 'start') {
      match?.dispose();
      match = createMatch({ decks: data.decks, seed: data.seed, players: [{ kind: 'local' }, { kind: 'bot' }], botDelayMs: data.delay });
      match.subscribe(0, (view, events) => self.postMessage({ view, events } satisfies BotReply));
    } else {
      // Chặn message hỏng ở biên worker, giống parseMsg ở biên mạng.
      if (!isAction(data.action)) throw new Error('Hành động không hợp lệ.');
      match?.submit(0, data.action);
    }
  } catch (e) {
    self.postMessage({ error: e instanceof Error ? e.message : String(e) } satisfies BotReply);
  }
};
