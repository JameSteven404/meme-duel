import type { ActivationRule, CardKind } from '../cards/schema';
import { canPayLp, liveContinuous } from './continuous';
import { runAction } from './effects/actions';
import { evalCondition } from './effects/condition';
import { currentName, defOf, isNegated, kindOf, matches } from './effects/filter';
import { chainEffect, PENDULUM_BASE } from './pendulum';
import { nextRandom } from './rng';
import { collectCoinHeads } from './triggers';
import type { ChainLink, GameEvent, GameState } from './types';

export const DECLARED_KINDS: readonly CardKind[] = ['monster', 'spell', 'trap'];

export function activationKindBlocked(s: GameState, player: 0 | 1, kind: CardKind): boolean {
  const state = s.players[player];
  return !!state.blockedActivationKinds?.includes(kind)
    || ((s.phase === 'main1' || s.phase === 'battle') && !!state.battleActivationLocks?.includes(kind));
}
const FIELD = ['mmz', 'emz', 'stz', 'field'];

export function recordActivation(s: GameState, link: ChainLink): void {
  if (link.activationRecorded || !s.cards[link.uid]) return;
  link.activationRecorded = true;
  const card = s.cards[link.uid];
  const def = defOf(s, link.uid);
  const effect = chainEffect(s, link);
  const placedScale = link.effectIndex < 0 || link.effectIndex >= PENDULUM_BASE;
  const kind = placedScale ? 'spell' : kindOf(s, link.uid);
  if (kind === 'monster') card.effectActivatedTurn = s.turn;
  const pl = s.players[link.controller];
  const name = currentName(s, link.uid);
  const byName = pl.activationNameCounts ??= Object.create(null) as Record<string, number>;
  byName[name] = (Object.hasOwn(byName, name) ? byName[name] : 0) + 1;
  for (const names of [pl.activatedCardsThisDuel ??= [], pl.activatedCardsThisTurn ??= []])
    if (!names.includes(def.id)) names.push(def.id);
  const opponent = (1 - link.controller) as 0 | 1;
  const guess = s.players[opponent].activationGuess;
  if (guess) {
    if (guess.untilTurn >= s.turn && guess.kind === kind) link.activationGuessReward = opponent;
    delete s.players[opponent].activationGuess;
  }
  if (effect?.cannotBeNegatedWhen && evalCondition(s, link.controller, effect.cannotBeNegatedWhen, link.uid))
    link.cannotBeNegated = true;
  const counts = pl.activationsByKind ??= {};
  counts[kind] = (counts[kind] ?? 0) + 1;
  const actions = link.mode === undefined ? effect?.actions : effect?.modes?.[link.mode]?.actions;
  const damage = actions?.some(action => action.type === 'damage' || action.damageOnDestroy !== undefined) ?? false;
  if (damage) pl.damageActivationsThisTurn = (pl.damageActivationsThisTurn ?? 0) + 1;
  for (const tag of [...def.tags, ...(card.gainedTags ?? [])]) {
    const tags = pl.activatedTagsThisTurn ??= [];
    if (!tags.includes(tag)) tags.push(tag);
  }

  for (const { src, eff } of liveContinuous(s)) {
    const rule = eff.activationRule;
    if (!rule || (link.cannotBeNegated && rule.operation !== 'loseLP')) continue;
    const source = s.cards[src];
    if ((rule.opponentOnly && source.controller === link.controller)
      || (rule.opponentsTurn && source.controller === s.turnPlayer)
      || (rule.kind && rule.kind !== kind)
      || (rule.targetedSelf && !link.targets.includes(src))
      || (rule.activatorFilter && !matches(s, source.controller, link.uid, rule.activatorFilter, src))
      || (rule.targetFilter && !link.targets.some(uid => matches(s, source.controller, uid, rule.targetFilter!, src)))
      || (rule.declaredKind && source.declaredActivationKind !== kind)
      || (rule.cardActivationsOnly && link.effectIndex !== -1 && effect?.type !== 'activate')) continue;
    if (s.chain.some(open => open.uid === src && (open.effectIndex === -1
      || chainEffect(s, open)?.type === 'activate'))) continue;
    const ordinal = rule.countBy === 'kind' ? counts[kind]
      : rule.countBy === 'damage' ? (damage ? pl.damageActivationsThisTurn : undefined) : pl.activationsThisTurn;
    if (rule.ordinal !== undefined && !activationNumberMatches(s, src, rule, ordinal)) continue;
    (link.automaticResponses ??= []).push({ source: src, seq: source.moveSeq, rule });
  }
}

function activationNumberMatches(s: GameState, source: number, rule: ActivationRule, ordinal: number | undefined): boolean {
  if (ordinal === rule.ordinal) return true;
  return rule.ordinal !== undefined && ordinal === rule.ordinal + 1 && rule.twiceWith !== undefined
    && Object.values(s.cards).some(card => card.controller === s.cards[source].controller
      && card.faceUp && (card.zone === 'mmz' || card.zone === 'emz') && defOf(s, card.uid).id === rule.twiceWith && !isNegated(s, card.uid));
}

/** Áp dụng một lần mỗi quy tắc đã có hiệu lực khi mắt xích được kích hoạt. */
export function applyActivationRules(s: GameState, link: ChainLink): GameEvent[] {
  const events: GameEvent[] = [];
  const entries = link.automaticResponses ?? [];
  for (let index = link.automaticResponseIndex ?? 0; index < entries.length && !link.negated; index++) {
    const { source, seq, rule } = entries[index];
    const card = s.cards[source];
    if (!card?.faceUp || card.moveSeq !== seq || !FIELD.includes(card.zone) || isNegated(s, source)) {
      link.automaticResponseIndex = index + 1;
      delete link.activationPayment;
      continue;
    }
    const amount = rule.amount ?? 0;
    const ctx = { source, controller: card.controller, targets: [], targetSeqs: [] };
    if (rule.operation === 'payOrNegate' && link.activationPayment === undefined && canPayLp(s, link.controller, amount)) {
      s.log.push(`${defOf(s, source).name}: lựa chọn 1 trả ${amount} LP, lựa chọn 2 bỏ qua và bị vô hiệu.`);
      s.prompt = { id: s.nextUid++, player: link.controller, kind: 'mode', options: [0, 1], min: 1, max: 1,
        context: { activationPayment: true } };
      return events;
    }
    link.automaticResponseIndex = index + 1;
    const paid = link.activationPayment;
    delete link.activationPayment;
    if (rule.operation === 'loseLP' || (rule.operation === 'payOrNegate' && paid)) {
      events.push(...runAction(s, ctx, {
        type: rule.operation === 'loseLP' ? 'loseLP' : 'payLP', side: link.controller === card.controller ? 'self' : 'opponent', amount,
      }));
      continue;
    }
    if (rule.operation === 'coinNegate') {
      const [roll, next] = nextRandom(s.rng);
      s.rng = next;
      s.log.push(`Người chơi ${link.controller + 1} tung đồng xu: ${roll < 0.5 ? 'ngửa' : 'sấp'}.`);
      if (roll < 0.5) collectCoinHeads(s, link.controller, 1);
      if ((roll < 0.5) !== !!rule.negateOnHeads) continue;
    }
    link.negated = true;
    events.push({ type: 'effectNegated', player: link.controller, card: link.uid, from: s.cards[link.uid]?.zone, source });
  }
  return events;
}
