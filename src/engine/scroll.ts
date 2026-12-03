import type { ActionDef } from '../cards/schema';
import { runAction, type EffectCtx } from './effects/actions';
import { canSummonByEffect, defOf, hasTag } from './effects/filter';
import type { GameEvent, GameState } from './types';
import { moveCard, openMmz } from './zones';

export function scrollDeck(s: GameState, ctx: EffectCtx, action: ActionDef): GameEvent[] {
  const player = s.players[ctx.controller];
  if (!s.resolving || player.scrollLockedTurn === s.turn || !player.deck.length) return [];

  const pick = (s.resolving.pick ??= {});
  if (!pick.scroll) {
    const seen = player.deck.slice(0, action.count ?? 1);
    pick.scroll = { seen };
    s.log.push(`Người chơi ${ctx.controller + 1} lật khi Lướt: ${seen.map(u => defOf(s, u).name).join(', ')}.`);
  }
  const progress = pick.scroll;
  const revealed = progress.seen;
  const triggers = revealed.filter(u => hasTag(s, u, action.scrollTag ?? 'reels')
    && defOf(s, u).effects.some(effect => effect.type === 'trigger' && effect.when?.event === 'scrolledTo'));
  const alternatives = action.scrollAlternative ? revealed.filter(u => hasTag(s, u, action.scrollTag ?? 'reels')
    && (action.scrollAlternative === 'hand' || (defOf(s, u).kind === 'monster'
      && openMmz(s, ctx.controller).length && canSummonByEffect(s, u, { type: 'specialSummon' }, ctx.controller)))) : [];
  if (progress.alternate === undefined && triggers.length && alternatives.length) {
    s.prompt = { id: s.nextUid++, player: ctx.controller, kind: 'mode', options: [0, 1], min: 1, max: 1,
      context: { scrollMode: true } };
    s.log.push(action.scrollAlternative === 'hand'
      ? 'Lựa chọn 1 dùng hiệu ứng của lá vừa lướt. Lựa chọn 2 thêm lá lên tay.'
      : 'Lựa chọn 1 dùng hiệu ứng của lá vừa lướt. Lựa chọn 2 triệu hồi đặc biệt lá đó.');
    return [];
  }
  const alternate = progress.alternate ?? alternatives.length > 0;
  const options = alternate ? alternatives : triggers;
  if (progress.chosen === undefined && options.length) {
    s.prompt = { id: s.nextUid++, player: ctx.controller, kind: 'target', options, min: 0, max: 1,
      context: { scrollChoice: true } };
    return [];
  }
  const selected = progress.chosen;
  const bottom = revealed.filter(u => u !== selected);
  if (!progress.order && bottom.length > 1) {
    s.prompt = { id: s.nextUid++, player: ctx.controller, kind: 'target', options: bottom, min: bottom.length, max: bottom.length,
      context: { deckOrder: true, scrollOrder: true } };
    return [];
  }
  const moved = new Set(bottom);
  player.deck = [...player.deck.filter(u => !moved.has(u)), ...(progress.order ?? bottom)];
  const events: GameEvent[] = [{ type: 'deckScrolled', player: ctx.controller, card: ctx.source, cards: revealed, amount: revealed.length }];
  if (selected == null) return events;
  if (!alternate) events.push({ type: 'scrolledTo', player: ctx.controller, card: selected, source: ctx.source, from: 'deck' });
  else if (action.scrollAlternative === 'hand') events.push(...moveCard(s, selected, 'hand'));
  else {
    events.push(...runAction(s, { ...ctx, targets: [selected], targetSeqs: [s.cards[selected].moveSeq] },
      { type: 'specialSummon' }));
  }
  return events;
}
