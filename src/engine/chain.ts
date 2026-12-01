import { canActivate } from './activate';
import { IllegalActionError } from './apply';
import { runAction } from './effects/actions';
import { defOf } from './effects/filter';
import { advancePhase } from './phases';
import type { GameEvent, GameState, PlayerId } from './types';
import { moveCard } from './zones';

/** Lá Phép/Bẫy ở lại sân sau khi resolve; còn lại vào mộ. */
const STAYS = ['continuous', 'field', 'equip'];

export function givePriority(s: GameState, p: PlayerId): void {
  s.priority = p;
  s.prompt = { id: s.nextUid++, player: p, kind: 'priority', options: [], min: 0, max: 0 };
}

const hasResponse = (s: GameState, p: PlayerId): boolean =>
  Object.values(s.cards).some(c => c.controller === p && defOf(s, c.uid).effects.some((_, i) => canActivate(s, p, c.uid, i)));

/** Người có lượt muốn đổi pha: đối thủ có hiệu ứng Speed ≥ 2 dùng được thì hỏi priority trước, không thì đổi pha ngay. */
export function requestNextPhase(s: GameState): GameEvent[] {
  if (s.chain.length) throw new IllegalActionError('Không đổi pha khi chain chưa giải quyết xong.');
  s.eventsThisStep = []; // sắp đổi pha: event cũ hết thời điểm phản hồi
  const opp = (1 - s.turnPlayer) as PlayerId;
  s.priority = opp;
  if (hasResponse(s, opp)) {
    s.prompt = { id: s.nextUid++, player: opp, kind: 'priority', options: [], min: 0, max: 0, context: { nextPhase: true } };
    return [];
  }
  s.priority = null;
  return advancePhase(s);
}

/**
 * Người giữ priority bỏ qua. Người vừa kích hoạt coi như đã pass, nên pass này là pass liên tiếp thứ hai: chain resolve.
 * Chain trống (cửa sổ trước khi đổi pha): đổi pha.
 */
export function pass(s: GameState, p: PlayerId): GameEvent[] {
  if (s.prompt?.kind !== 'priority' || s.prompt.player !== p) throw new IllegalActionError('Người chơi này không giữ quyền ưu tiên.');
  s.prompt = null;
  s.priority = null;
  s.log.push(`Người chơi ${p + 1} bỏ qua.`);
  return s.chain.length ? resolveChain(s) : advancePhase(s);
}

/** Resolve chain từ link trên cùng xuống. Link bị vô hiệu thì bỏ qua và lá Phép/Bẫy của nó vào mộ. */
export function resolveChain(s: GameState): GameEvent[] {
  const events: GameEvent[] = [];
  s.prompt = null;
  s.priority = null;
  while (s.chain.length) {
    const i = s.chain.length - 1;
    const link = s.chain[i];
    const def = defOf(s, link.uid);
    const eff = def.effects[link.effectIndex];
    if (link.negated) s.log.push(`Hiệu ứng của ${def.name} bị vô hiệu.`);
    else {
      const ctx = { source: link.uid, controller: link.controller, targets: link.targets, targetSeqs: link.targetSeqs,
        eventCard: link.eventCard, chainIndex: i };
      const actions = eff.modes ? eff.modes[link.mode ?? 0].actions : eff.actions ?? [];
      for (const a of actions) events.push(...runAction(s, ctx, a));
    }
    s.chain.pop();
    const c = s.cards[link.uid];
    if (def.kind !== 'monster' && (c.zone === 'stz' || c.zone === 'field') && c.faceUp && (link.negated || !STAYS.includes(def.subtype ?? '')))
      events.push(...moveCard(s, link.uid, 'gy'));
  }
  return events;
}
