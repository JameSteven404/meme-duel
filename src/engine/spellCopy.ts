import type { ActionDef } from '../cards/schema';
import { copiedSpellTargets, modeOptions } from './activate';
import { canBanish } from './continuous';
import { runAction, seqsOf, type EffectCtx } from './effects/actions';
import { evalCondition } from './effects/condition';
import { defOf } from './effects/filter';
import type { GameEvent, GameState, PlayerId } from './types';
import { moveCard } from './zones';

export interface SpellCopyProgress {
  uid: number;
  seq: number;
  action: number;
  mode?: number;
  targets?: number[];
  previous?: GameEvent[];
  roll?: number;
}

function normalSpellEffect(s: GameState, p: PlayerId, uid: number) {
  if (s.cards[uid]?.zone !== 'gy' || s.cards[uid].owner === p || !canBanish(s, p, uid)) return;
  const def = defOf(s, uid);
  if (def.kind !== 'spell' || def.subtype !== 'normal' || def.limit === 1) return;
  const effect = def.effects.find(entry => entry.type === 'activate' && !entry.unavailableNormally);
  if (!effect || !evalCondition(s, p, effect.condition, uid)) return;
  return { ...effect, cost: undefined };
}

export function copyableSpell(s: GameState, p: PlayerId, uid: number): boolean {
  const effect = normalSpellEffect(s, p, uid);
  return !!effect && modeOptions(s, p, uid, effect).length > 0;
}

export function runSpellCopy(s: GameState, original: EffectCtx): GameEvent[] {
  const resolving = s.resolving;
  if (!resolving) return [];
  const uid = original.targets[0], card = s.cards[uid];
  if (!card || card.moveSeq !== original.targetSeqs[0]) return [];
  const p = original.controller;
  const effect = normalSpellEffect(s, p, uid);
  if (!effect) return [];
  const progress = (resolving.spellCopy ??= { uid, seq: card.moveSeq, action: 0 });
  if (progress.mode === undefined) {
    const modes = modeOptions(s, p, uid, effect);
    if (!modes.length) return [];
    if (modes.length > 1) {
      s.prompt = { id: s.nextUid++, player: p, kind: 'mode', options: modes, min: 1, max: 1, context: { copiedSpellMode: true } };
      return [];
    }
    progress.mode = modes[0];
  }
  if (!progress.targets) {
    const choice = copiedSpellTargets(s, p, uid, effect, progress.mode);
    if (choice) {
      if (choice.options.length < choice.min) return [];
      const { options, min, max, distinctNames, differentControllers, sameLevel } = choice;
      s.prompt = { id: s.nextUid++, player: p, kind: 'target', options, min, max,
        context: { copiedSpellTargets: true, distinctNames, differentControllers, sameLevel } };
      return [];
    }
    progress.targets = [];
  }
  const ctx: EffectCtx = { source: uid, controller: p, targets: progress.targets, targetSeqs: seqsOf(s, progress.targets), roll: progress.roll };
  const actions: ActionDef[] = effect.modes?.[progress.mode]?.actions ?? effect.actions ?? [];
  const prior = resolving.previousActionEvents;
  const events: GameEvent[] = [];
  for (; progress.action < actions.length; progress.action++) {
    const action = actions[progress.action];
    resolving.previousActionEvents = progress.previous;
    const result = !action.requiresPreviousEvent || progress.previous?.some(event => event.type === action.requiresPreviousEvent)
      ? runAction(s, ctx, action) : [];
    events.push(...result);
    progress.roll = ctx.roll;
    resolving.previousActionEvents = prior;
    if (s.prompt) return events;
    progress.previous = result;
    resolving.pick = undefined;
  }
  delete resolving.spellCopy;
  if (card.zone === 'gy' && card.moveSeq === progress.seq && canBanish(s, p, uid)) {
    events.push(...moveCard(s, uid, 'banished'), { type: 'banished', player: card.owner, card: uid, from: 'gy', source: original.source });
  }
  return events;
}
