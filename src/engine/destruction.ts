import type { DestructionReplacement } from '../cards/schema';
import { hasStatic, isUnaffected, liveContinuous } from './continuous';
import { runAction } from './effects/actions';
import { evalCondition } from './effects/condition';
import { defOf, matches } from './effects/filter';
import { PENDULUM_ZONES } from './pendulum';
import { shuffle } from './rng';
import type { GameEvent, GameState, PlayerId } from './types';
import { moveCard } from './zones';

type Cause = 'battle' | 'effect';
type MatchedRule = { source: number; controller: PlayerId; rule: DestructionReplacement; pendulumSlot?: number };

function replacement(s: GameState, uid: number, cause: Cause, redirect: boolean, opponent?: number, timing?: 'beforeStand' | 'standOnly'): MatchedRule | undefined {
  const victim = s.cards[uid];
  const controller = victim.controller;
  const fieldEffects = liveContinuous(s);
  const handEffects = s.players[controller].hand.flatMap(src => defOf(s, src).effects.flatMap((eff, effectIndex) =>
    eff.destructionReplacement?.fromHand && evalCondition(s, controller, eff.condition, src) ? [{ src, eff, effectIndex }] : []));
  for (const { src, eff, effectIndex } of [...fieldEffects, ...handEffects]) {
    const rule = eff.destructionReplacement;
    if (!rule || (rule.cause && rule.cause !== cause)) continue;
    if (timing && !!rule.destroySourceInstead !== (timing === 'standOnly')) continue;
    if ((rule.mode !== 'prevent') !== redirect) continue;
    const source = s.cards[src];
    const filter = eff.target?.filter;
    if (filter ? !matches(s, source.controller, uid, filter, src) : src !== uid) continue;
    if (rule.battleOpponent && (opponent === undefined || !matches(s, source.controller, opponent, rule.battleOpponent, src))) continue;
    if (src !== uid && isUnaffected(s, uid, src)) continue;
    if (rule.destroySourceInstead && (src === uid || hasStatic(s, src, 'cannotBeDestroyedByEffect'))) continue;
    if (victim.token && rule.mode !== 'prevent') continue;
    const used = 'destruction:' + src + ':' + effectIndex;
    if (rule.oncePerTurn && s.players[source.controller].usedOnce.includes(used)) continue;
    const pendulumSlot = rule.mode === 'pendulum'
      ? PENDULUM_ZONES.find(index => s.players[controller].stz[index] === null)
      : undefined;
    if (rule.mode === 'pendulum' && (pendulumSlot === undefined || !defOf(s, uid).pendulum)) continue;
    if (rule.oncePerTurn) s.players[source.controller].usedOnce.push(used);
    return { source: src, controller: source.controller, rule, pendulumSlot };
  }
}

function resolveReplacement(s: GameState, uid: number, match: MatchedRule): GameEvent[] {
  const {source,controller,rule}=match;
  if (rule.destroySourceInstead) {
    const card = s.cards[source];
    s.log.push(defOf(s, source).name + ' bị phá thay cho ' + defOf(s, uid).name + '.');
    return [{ type: 'destroyed', player: controller, card: source, from: card.zone, reason: 'effect' },
      ...moveDestroyed(s, source)];
  }
  if (!rule.actions) return [];
  return rule.actions.flatMap(action => runAction(s, {
    source, controller, targets: [uid], targetSeqs: [s.cards[uid]?.moveSeq ?? -1],
  }, action));
}

export function destructionPrevention(s: GameState, uid: number, cause: Cause, opponent?: number,
  timing?: 'beforeStand' | 'standOnly'): GameEvent[] | undefined {
  const match = replacement(s, uid, cause, false, opponent, timing);
  if (!match) return;
  return resolveReplacement(s, uid, match);
}

export function destructionDestination(s: GameState, uid: number, cause: Cause, opponent?: number): MatchedRule | undefined {
  const target = replacement(s, uid, cause, true, opponent);
  if (target || cause !== 'battle' || opponent === undefined || !s.cards[opponent]) return target;
  const controller = s.cards[opponent].controller;
  if (controller === s.cards[uid].controller) return;
  const rule = liveContinuous(s).find(({ src, eff }) => eff.banishBattleVictim && !isUnaffected(s, uid, src)
    && (eff.target?.filter ? matches(s, controller, opponent, eff.target.filter, src) : src === opponent));
  return rule && { source: rule.src, controller, rule: { mode: 'banished' } };
}

export function moveDestroyed(s: GameState, uid: number, match?: MatchedRule, by?: PlayerId): GameEvent[] {
  const mode = match?.rule.mode;
  const original = s.cards[uid];
  const hook = by === undefined ? undefined : s.players[by].attackTargetLock;
  if (hook?.turn === s.turn && hook.target === uid && hook.seq === original.moveSeq) hook.won = true;
  const owner = original.owner, controller = original.controller, from = original.zone;
  const destination = mode === 'pendulum' ? 'stz' : mode === 'hand' || mode === 'deck' || mode === 'banished' ? mode : 'gy';
  const events = moveCard(s, uid, destination, { index: match?.pendulumSlot, faceUp: destination !== 'deck', resetFieldState: destination === 'stz' });
  if (s.cards[uid]) s.cards[uid].destroyedTurn = s.turn;
  if (!match) return events;
  if (destination === 'deck' && s.cards[uid]?.zone === 'deck')
    [s.players[owner].deck, s.rng] = shuffle(s.players[owner].deck, s.rng);
  if (destination === 'banished' && s.cards[uid]?.zone === 'banished')
    events.push({ type: 'banished', player: controller, card: uid, from, source: match.source });
  return [...events, ...resolveReplacement(s, uid, match)];
}
