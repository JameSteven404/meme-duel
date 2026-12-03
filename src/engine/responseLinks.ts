import type { ActionDef } from '../cards/schema';
import type { EffectCtx } from './effects/actions';
import { defOf, hasTag, kindOf } from './effects/filter';
import { chainEffect } from './pendulum';
import type { ChainLink, GameEvent, GameState, PlayerId } from './types';
import { monstersOf } from './zones';

export function newestOpponentDamage(s: GameState, p: PlayerId): number {
  return s.completedChain?.damageByOpponent?.[p] ?? 0;
}

export function handResponsePermit(s: GameState, p: PlayerId, uid: number): ChainLink | undefined {
  const def = defOf(s, uid);
  if (def.kind !== 'trap' && def.subtype !== 'quickplay') return;
  return [...s.chain].reverse().find(link => {
    if (link.controller !== p || link.negated || link.handResponseUsed || !link.activationRecorded) return false;
    const permit = chainEffect(s, link)?.handResponseOnActivation;
    return permit?.kind === def.kind && hasTag(s, uid, permit.tag);
  });
}

export function searchRecipient(s: GameState, uid: number): PlayerId {
  const card = s.cards[uid], rule = s.chain.at(-1)?.searchTaker;
  if (rule === undefined || rule === card.owner) return card.owner;
  const def = defOf(s, uid);
  if (def.limit === 1 || hasTag(s, uid, 'phong-an')) return card.owner;
  const player = s.players[rule];
  const field = [...monstersOf(s, rule), ...player.stz, player.field];
  return field.some(other => other !== null && s.cards[other].faceUp && kindOf(s, other) === def.kind)
    ? rule : card.owner;
}

export function respondToLink(s: GameState, ctx: EffectCtx, kind: NonNullable<ActionDef['respondedLink']>): GameEvent[] {
  if (ctx.chainIndex === undefined) return [];
  const link = s.chain[ctx.chainIndex - 1];
  if (!link || link.controller === ctx.controller) return [];
  if (kind === 'mirror') { link.mirrorLossesFor = ctx.controller; return []; }
  if (kind === 'interceptSearch') {
    link.searchTaker ??= ctx.controller;
    return [];
  }
  if (kind === 'echo') {
    if (link.echoTarget) return [];
    const options = monstersOf(s, link.controller);
    const progress = s.resolving?.pick;
    if (!options.length) return [];
    if (!progress?.targets) {
      s.prompt = { id: s.nextUid++, player: link.controller, kind: 'target', options, min: 1, max: 1 };
      return [];
    }
    const uid = progress.targets[0];
    if (options.includes(uid)) link.echoTarget = { uid, seq: s.cards[uid].moveSeq };
    return [];
  }
  if (kind === 'redirectTarget') {
    const uid = ctx.targets[0], card = s.cards[uid];
    const i = link.targets.findIndex((target, index) => target === ctx.source && link.targetSeqs[index] === s.cards[ctx.source].moveSeq);
    if (i !== -1 && card?.faceUp && card.moveSeq === ctx.targetSeqs[0] && monstersOf(s, ctx.controller).includes(uid)
      && !link.targets.includes(uid)) {
      link.targets[i] = uid;
      link.targetSeqs[i] = card.moveSeq;
    }
    return [];
  }
  (link.resolutionFollowers ??= []).push({ source: ctx.source, player: ctx.controller, kind });
  return [];
}

type Step = { action: ActionDef; context: EffectCtx; original?: true; combinePrevious?: true };

export function chainResolutionSteps(s: GameState, link: ChainLink, context: EffectCtx, actions: ActionDef[]): Step[] {
  const result: Step[] = [];
  const echo = link.echoTarget;
  const initialTarget = chainEffect(s, link)?.target;
  for (const action of actions) {
    const chosen = !action.chooseOnResolve && (action.target?.select === 'chosen' || (!action.target && initialTarget?.select === 'chosen'));
    if (echo && chosen && !link.targets.includes(echo.uid)) {
      result.push({ action, context: { ...context, targets: [...context.targets, echo.uid], targetSeqs: [...context.targetSeqs, echo.seq] }, original: true });
    } else result.push({ action, context, original: true });
    if (link.mirrorLossesFor === undefined || !['discard', 'mill', 'loseLP', 'damage'].includes(action.type)) continue;
    const side = action.side ?? (action.type === 'damage' ? 'opponent' : 'self');
    if (side === 'both' || (side === 'self' && !action.target)) continue;
    if (action.target && chosen && !context.targets.some(uid => s.cards[uid]?.controller === link.mirrorLossesFor)) continue;
    const target = action.type === 'discard' && action.target
      ? { ...action.target, select: 'chosen' as const, filter: { ...action.target.filter, side: 'self' as const } } : undefined;
    result.push({ action: { ...action, side: 'self', target, chooseOnResolve: !!target || undefined },
      context: { ...context, targets: [], targetSeqs: [] }, combinePrevious: true });
  }
  for (const follower of link.resolutionFollowers ?? []) {
    const action: ActionDef = follower.kind === 'draw' ? { type: 'draw', side: 'self', amount: 1 }
      : follower.kind === 'return' ? { type: 'bounce', returnLinkedSource: true }
      : { type: 'returnToDeck', toDeckBottom: true, chooseOnResolve: true, chooser: 'opponent',
        target: { select: 'chosen', filter: { zone: 'hand', side: 'opponent' } } };
    result.push({ action, context: { ...context, source: follower.source, controller: follower.player, targets: [], targetSeqs: [] } });
  }
  return result;
}
