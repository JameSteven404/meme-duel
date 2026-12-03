import type { EffectCtx } from './effects/actions';
import { runAction } from './effects/actions';
import type { CardInst, DelayedAction, GameEvent, GameState } from './types';
import { moveCard, openMmz } from './zones';

export function counterKinds(card: CardInst): (string | undefined)[] {
  const named = Object.entries(card.namedCounters ?? {}).filter(([, count]) => count > 0).map(([name]) => name);
  if (card.counters > 0) return [undefined, ...named];
  return named;
}

function dueFor(entry: DelayedAction, card: CardInst): boolean {
  if (!('action' in entry)) return false;
  const { ctx } = entry;
  return (ctx.source === card.uid && (entry.sourceSeq === undefined || entry.sourceSeq === card.moveSeq))
    || ctx.targets.some((uid, index) => uid === card.uid && ctx.targetSeqs[index] === card.moveSeq);
}

const finite = (turn: number | null | undefined): boolean => turn != null && turn < Number.MAX_SAFE_INTEGER;

export function hasDuration(s: GameState, uid: number): boolean {
  const card = s.cards[uid];
  return !!card.controlUntil || finite(card.negatedUntilTurn) || finite(card.nameAlias?.untilTurn)
    || card.mods.some(mod => finite(mod.untilTurn)) || !!card.grants?.some(grant => finite(grant.untilTurn))
    || !!card.identityChanges?.some(change => finite(change.untilTurn))
    || !!s.delayedActions?.some(entry => dueFor(entry, card));
}

export function expireCard(s: GameState, ctx: EffectCtx, uid: number | undefined): GameEvent[] {
  const resolving = s.resolving;
  if (!resolving) return [];
  const events: GameEvent[] = [];
  const parentPick = (resolving.pick ??= {});
  if (!parentPick.expiration) {
    const card = uid === undefined ? undefined : s.cards[uid];
    if (!card) return [];
    const selected = (s.delayedActions ?? []).filter(entry => 'action' in entry && dueFor(entry, card));
    const entries = selected.flatMap(entry => {
      if (!('action' in entry)) return [];
      const { ctx } = entry;
      if (ctx.source === card.uid) return [{ action: entry.action, ctx }];
      return [{ action: entry.action, ctx: { ...ctx, targets: [card.uid], targetSeqs: [card.moveSeq] } }];
    });
    if (selected.length) {
      s.delayedActions = (s.delayedActions ?? []).filter(entry => {
        if (!selected.includes(entry) || 'link' in entry) return true;
        if (entry.ctx.source === card.uid) return false;
        const original = entry.ctx;
        entry.ctx = {
          ...original,
          targets: original.targets.filter(target => target !== card.uid),
          targetSeqs: original.targetSeqs.filter((_, index) => original.targets[index] !== card.uid),
        };
        return entry.ctx.targets.length > 0;
      });
    }
    parentPick.expiration = { entries };
    if (finite(card.negatedUntilTurn)) card.negatedUntilTurn = null;
    if (finite(card.nameAlias?.untilTurn)) delete card.nameAlias;
    card.mods = card.mods.filter(mod => !finite(mod.untilTurn));
    if (card.grants) card.grants = card.grants.filter(grant => !finite(grant.untilTurn));
    if (card.identityChanges) card.identityChanges = card.identityChanges.filter(change => !finite(change.untilTurn));
    if (card.controlUntil) {
      const recipient = card.controlUntil.to;
      card.controlUntil = null;
      if (card.zone === 'emz') card.controller = recipient;
      else if (card.zone === 'mmz') events.push(...(openMmz(s, recipient).length
        ? moveCard(s, card.uid, 'mmz', { controller: recipient, faceUp: card.faceUp, position: card.position })
        : moveCard(s, card.uid, 'gy')));
    }
  }
  const progress = parentPick.expiration;
  const previous = resolving.previousActionEvents;
  for (const entry of [...progress.entries]) {
    events.push(...runAction(s, entry.ctx, entry.action));
    if (s.prompt) return events;
    progress.entries.shift();
    resolving.pick = { expiration: progress };
    resolving.previousActionEvents = previous;
  }
  s.log.push('Người chơi ' + (ctx.controller + 1) + ' cho hiệu ứng có thời hạn kết thúc sớm.');
  return events;
}
