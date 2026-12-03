import { hasStatic, isUnaffected } from './continuous';
import { runAction } from './effects/actions';
import { shuffle } from './rng';
import { equippedStand } from './standUnion';
import { canSummonByEffect, defOf, isNegated, matches } from './effects/filter';
import type { GameEvent, GameState } from './types';
import { monstersOf, moveCard, openMmz } from './zones';

/** Hỏi người điều khiển bị phá. Trả [] chỉ khi cần chờ prompt hoặc đã trả bằng Token. */
export function tryDestructionSubstitute(s: GameState, uid: number): GameEvent[] | undefined {
  const card = s.cards[uid];
  const controller = card.controller;
  const grant = s.players[controller].destructionSubstitute;
  if (!grant || grant.turn !== s.turn || !matches(s, controller, uid, grant.rule.target)) return;
  const options = monstersOf(s, controller).filter(token => token !== uid && matches(s, controller, token, grant.rule.token)
    && !hasStatic(s, token, 'cannotBeDestroyedByEffect'));
  const pending = s.pendingSubstitute;
  if (pending?.victim === uid && !pending.parallelStand && pending.selected !== undefined) {
    delete s.pendingSubstitute;
    const selected = pending.selected;
    if (selected === null || !options.includes(selected)) return;
    const token = s.cards[selected];
    const destroyed: GameEvent = { type:'destroyed', player:controller, card:selected, from:token.zone,
      source:grant.source, reason:'effect', tokenDestroyed:true };
    s.log.push(defOf(s, selected).name + ' bị phá thay cho ' + (card.faceUp ? defOf(s, uid).name : 'quái úp') + '.');
    return [destroyed, ...moveCard(s, selected, 'gy')];
  }
  if (!options.length) return;
  s.pendingSubstitute = { victim: uid };
  s.prompt = { id: s.nextUid++, player: controller, kind:'target', options, min:0, max:1, context:{ destructionSubstitute:true } };
  s.log.push('Chọn Token để phá thay cho ' + (card.faceUp ? defOf(s, uid).name : 'quái úp') + '.');
  return [];
}

/** Nhánh tùy chọn trước khi Stand có thể tự phá thay. Người dùng cũ được gửi đi, quái cùng tên đến từ bộ. */
export function tryParallelStandReplacement(s: GameState, victim: number): GameEvent[] | undefined {
  const stand = equippedStand(s, victim);
  if (stand === undefined || !defOf(s, stand).parallelStandReplacement || isNegated(s, stand)
    || s.cards[stand].standReplacementTurn === s.turn) return;
  const card = s.cards[victim];
  const player = card.controller;
  const pending = s.pendingSubstitute;
  if (pending && (pending.victim !== victim || !pending.parallelStand)) return;
  const summon = { type: 'specialSummon', target: { select: 'chosen' } } as const;
  const options = !openMmz(s, player, [victim]).length ? [] : s.players[player].deck.filter(uid => s.cards[uid].defId === card.defId
    && !isUnaffected(s, uid, stand) && canSummonByEffect(s, uid, summon, player));
  if (pending?.selected !== undefined) {
    delete s.pendingSubstitute;
    const picked = pending.selected;
    if (picked === null || !options.includes(picked)) return;
    const equipment = s.cards[stand];
    equipment.standReplacementTurn = s.turn;
    equipment.equippedTo = null;
    const events = moveCard(s, victim, 'gy');
    events.push(...runAction(s, { source: stand, controller: player, targets: [picked], targetSeqs: [s.cards[picked].moveSeq] }, summon));
    if (events.some(event => event.type === 'specialSummoned' && event.card === picked)) {
      equipment.equippedTo = picked;
      [s.players[player].deck, s.rng] = shuffle(s.players[player].deck, s.rng);
    } else events.push(...moveCard(s, stand, 'gy'));
    return events;
  }
  if (!options.length) return;
  s.pendingSubstitute = { victim, parallelStand: true };
  s.prompt = { id: s.nextUid++, player, kind: 'target', options, min: 0, max: 1, context: { destructionSubstitute: true } };
  s.log.push(defOf(s, stand).name + ': chọn quái cùng tên từ bộ để thay người dùng, hoặc bỏ qua.');
  return [];
}
