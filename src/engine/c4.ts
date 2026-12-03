import { destructionPrevention, destructionDestination, moveDestroyed } from './destruction';
import { tryDestructionOffer, tryDestructionSubstitute, tryParallelStandReplacement } from './substitution';
import { canPayLp } from './continuous';
import { countersOn, replaceDestruction, setCounters } from './effects/counters';
import { defOf } from './effects/filter';
import type { GameEvent, GameState, PlayerId } from './types';
import { eventOrigin, setPlayerLp } from './zones';

// Dùng menu hành động hiện có của lá mang C4, nhưng gỡ C4 là thao tác luật, không phải hiệu ứng lá bài.
export const DEFUSE_C4 = -2;
const DEFUSE_COST = 500;

export function canDefuse(s: GameState, p: PlayerId, uid: number): boolean {
  const card = s.cards[uid];
  return s.turnPlayer === p && (s.phase === 'main1' || s.phase === 'main2')
    && !s.prompt && !s.chain.length && s.priority === null
    && card?.controller === p && ['mmz', 'emz', 'stz', 'field'].includes(card.zone)
    && card.c4LockedTurn !== s.turn && s.players[p].c4DefusedTurn !== s.turn
    && countersOn(card, 'c4') > 0 && s.players[p].lp > DEFUSE_COST && canPayLp(s, p, DEFUSE_COST);
}

export function defuse(s: GameState, p: PlayerId, uid: number): GameEvent[] {
  const card = s.cards[uid];
  const amount = countersOn(card, 'c4');
  setPlayerLp(s, p, s.players[p].lp - DEFUSE_COST);
  setCounters(card, 0, 'c4');
  s.players[p].c4DefusedTurn = s.turn;
  s.log.push(`Người chơi ${p + 1} trả 500 LP để gỡ C4.`);
  return [{ type: 'counterSpent', player: p, card: uid, counter: 'c4', amount, reason: 'cost', stepStart: true }];
}

export function detonate(s: GameState, uid: number, source: number): GameEvent[] {
  const card = s.cards[uid];
  if (countersOn(card, 'c4') < 3 || replaceDestruction(s, uid)) return [];
  const canAsk = s.resolving || s.delayedResolution;
  const prevention = destructionPrevention(s, uid, 'effect', undefined, 'beforeStand');
  if (prevention) return prevention;
  const substitute = (canAsk ? tryDestructionOffer(s, uid) ?? tryParallelStandReplacement(s, uid) : undefined)
    ?? destructionPrevention(s, uid, 'effect', undefined, 'standOnly')
    ?? (canAsk ? tryDestructionSubstitute(s, uid) : undefined);
  if (s.prompt || substitute) return substitute ?? [];
  const destination = destructionDestination(s, uid, 'effect');
  const destroyed: GameEvent = { type: 'destroyed', player: card.controller, card: uid,
    from: eventOrigin(s, uid), source, countersBefore: { ...card.namedCounters },
    ...(card.token && { tokenDestroyed: true }) };
  s.log.push(`C4 phát nổ, phá huỷ ${defOf(s, uid).name}.`);
  return [destroyed, ...moveDestroyed(s, uid, destination)];
}
