import type { TopInspection } from '../cards/schema';
import type { EffectCtx } from './effects/actions';
import { defOf, matches } from './effects/filter';
import { shuffle } from './rng';
import type { GameEvent, GameState, PlayerId } from './types';
import { moveCard } from './zones';

export function revealCards(s: GameState, uids: number[], audience: PlayerId | 'both'): void {
  if (!uids.length) return;
  const names = uids.map(uid => defOf(s, uid).name).join(', ');
  if (audience === 'both') {
    s.log.push(`Công khai ${names}.`);
    return;
  }
  (s.privateReveals ??= {})[audience] = {
    cards: Object.fromEntries(uids.map(uid => [uid, defOf(s, uid).id])),
    message: `Người chơi ${audience + 1} xem ${names}.`,
  };
}

export function inspectTop(s: GameState, ctx: EffectCtx, spec: TopInspection, count: number): GameEvent[] {
  if (!s.resolving) return [];
  const p = ctx.controller;
  const pl = s.players[p];
  const top = pl.deck.slice(0, count);
  if (!top.length) return [];
  const pick = (s.resolving.pick ??= {});
  if (!pick.topInspection) {
    revealCards(s, top, spec.public ? 'both' : p);
    pick.topInspection = {};
  }
  const progress = pick.topInspection;
  if (progress.selected === undefined) {
    const choices = spec.take ? top.filter(uid => matches(s, p, uid, spec.take!, ctx.source)) : [];
    if (choices.length) {
      s.prompt = { id: s.nextUid++, player: p, kind: 'target', options: choices, min: 1, max: 1,
        context: { inspectionChoice: true } };
      return [];
    }
    progress.selected = null;
  }
  const remainder = top.filter(uid => uid !== progress.selected);
  if (spec.rest === 'bottom' && remainder.length > 1 && !progress.order) {
    s.prompt = { id: s.nextUid++, player: p, kind: 'target', options: remainder, min: remainder.length, max: remainder.length,
      context: { inspectionOrder: true, deckOrder: true } };
    return [];
  }
  const events = progress.selected === null ? [] : moveCard(s, progress.selected, 'hand');
  if (spec.rest === 'shuffle') [pl.deck, s.rng] = shuffle(pl.deck, s.rng);
  else pl.deck = [...pl.deck.filter(uid => !remainder.includes(uid)), ...(progress.order ?? remainder)];
  return events;
}
