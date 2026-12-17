import type { Action, DeckList, GameEvent } from '../engine/types';
import { CARD_DB } from '../game/decks';
import { createMatch, type Match, type MatchView } from '../game/match';
import { isAction } from '../net/protocol';
import type { BotLevel } from './levels';
import { botSeat, matchDatabase } from './seat';

export type BotRequest =
  | { type: 'start'; decks: [DeckList, DeckList]; seed: number; delay: number; level: BotLevel; milliseconds?: number }
  | { type: 'action'; action: Action };
export type BotReply = { view: MatchView; events: GameEvent[] } | { error: string };

let match: Match | undefined;
let timer: ReturnType<typeof setTimeout> | undefined;
let delay = 0;
let move: ReturnType<typeof botSeat>;

const reportError = (error: unknown) => {
  self.postMessage({ error: error instanceof Error ? error.message : String(error) } satisfies BotReply);
};

function schedule(): void {
  if (timer !== undefined || match?.actor() !== 1) return;
  timer = setTimeout(() => {
    timer = undefined;
    if (!match || match.actor() !== 1) return;
    try {
      move(match);
      schedule();
    } catch (error) { reportError(error); }
  }, delay);
}

self.onmessage = ({ data }: MessageEvent<BotRequest>) => {
  try {
    if (data.type === 'start') {
      clearTimeout(timer);
      timer = undefined;
      match?.dispose();
      delay = data.delay;
      move = botSeat(data.level, 1, CARD_DB, { milliseconds: data.milliseconds, ownDeck: data.decks[1] });
      match = createMatch({
        decks: data.decks, seed: data.seed, db: matchDatabase(data.decks, CARD_DB),
        players: [{ kind: 'local' }, { kind: 'remote' }],
      });
      match.subscribe(0, (view, events) => self.postMessage({ view, events } satisfies BotReply));
    } else {
      // Chặn message hỏng ở biên worker, giống parseMsg ở biên mạng.
      if (!isAction(data.action)) throw new Error('Hành động không hợp lệ.');
      match?.submit(0, data.action);
    }
    schedule();
  } catch (error) { reportError(error); }
};
