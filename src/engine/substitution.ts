import { hasStatic } from './continuous';
import { defOf, matches } from './effects/filter';
import type { GameEvent, GameState } from './types';
import { monstersOf, moveCard } from './zones';

/** Hỏi người điều khiển bị phá. Trả [] chỉ khi cần chờ prompt hoặc đã trả bằng Token. */
export function tryDestructionSubstitute(s: GameState, uid: number): GameEvent[] | undefined {
  const card = s.cards[uid];
  const controller = card.controller;
  const grant = s.players[controller].destructionSubstitute;
  if (!grant || grant.turn !== s.turn || !matches(s, controller, uid, grant.rule.target)) return;
  const options = monstersOf(s, controller).filter(token => token !== uid && matches(s, controller, token, grant.rule.token)
    && !hasStatic(s, token, 'cannotBeDestroyedByEffect'));
  const pending = s.pendingSubstitute;
  if (pending?.victim === uid && pending.selected !== undefined) {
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
