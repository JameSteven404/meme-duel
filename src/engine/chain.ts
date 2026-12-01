import { canActivate } from './activate';
import { IllegalActionError } from './apply';
import { runAction } from './effects/actions';
import { defOf } from './effects/filter';
import { passBattleWindow } from './battle';
import { advancePhase } from './phases';
import { finishSummon } from './summon';
import type { GameEvent, GameState, PlayerId } from './types';
import { checkWin } from './win';
import { moveCard } from './zones';

/** Lá Phép/Bẫy ở lại sân sau khi resolve; còn lại vào mộ. */
const STAYS = ['continuous', 'field', 'equip'];

export function givePriority(s: GameState, p: PlayerId): void {
  s.priority = p;
  s.prompt = { id: s.nextUid++, player: p, kind: 'priority', options: [], min: 0, max: 0 };
}

export const hasResponse = (s: GameState, p: PlayerId): boolean =>
  Object.values(s.cards).some(c => c.controller === p && defOf(s, c.uid).effects.some((_, i) => canActivate(s, p, c.uid, i)));

/** Người có lượt muốn đổi pha: đối thủ có hiệu ứng Speed ≥ 2 dùng được thì hỏi priority trước, không thì đổi pha ngay. */
export function requestNextPhase(s: GameState): GameEvent[] {
  if (s.chain.length) throw new IllegalActionError('Không đổi pha khi chain chưa giải quyết xong.');
  const opp = (1 - s.turnPlayer) as PlayerId;
  s.priority = opp;
  // Hỏi trước khi xoá event: đối thủ còn phản hồi được việc vừa xảy ra (vd. quái vừa được triệu hồi).
  if (hasResponse(s, opp)) {
    s.prompt = { id: s.nextUid++, player: opp, kind: 'priority', options: [], min: 0, max: 0, context: { nextPhase: true } };
    return [];
  }
  s.priority = null;
  s.eventsThisStep = []; // đổi pha: event cũ hết thời điểm phản hồi
  return advancePhase(s);
}

/**
 * Người giữ priority bỏ qua. Chain trống: cửa sổ của đòn tấn công thì đi tiếp (battle.ts), không thì đổi pha.
 * Chain có link: cần hai lần pass liên tiếp mới resolve. Người còn lại không có gì dùng được thì coi như pass luôn.
 */
export function pass(s: GameState, p: PlayerId): GameEvent[] {
  if (s.prompt?.kind !== 'priority' || s.prompt.player !== p) throw new IllegalActionError('Người chơi này không giữ quyền ưu tiên.');
  const responseWindow = (s.prompt.context as { response?: boolean } | undefined)?.response;
  s.prompt = null;
  s.priority = null;
  s.log.push(`Người chơi ${p + 1} bỏ qua.`);
  if (!s.chain.length) {
    if (s.pendingSummon) return finishSummon(s);
    if (responseWindow) return []; // cửa sổ phản hồi sau hành động của người có lượt: quay lại trạng thái mở
    return s.attack ? passBattleWindow(s, p) : advancePhase(s);
  }
  s.passes++;
  const other = (1 - p) as PlayerId;
  s.priority = other; // canActivate chỉ cho người giữ priority
  if (s.passes < 2 && hasResponse(s, other)) {
    givePriority(s, other);
    return [];
  }
  const events = resolveChain(s);
  return s.pendingSummon && s.winner === null ? [...events, ...finishSummon(s)] : events;
}

/**
 * Resolve chain từ link trên cùng xuống. Link bị vô hiệu thì bỏ qua.
 * Lá Phép/Bẫy cần vào mộ chỉ vào mộ sau khi cả chain resolve xong (lá đã rời chỗ trong lúc đó thì bỏ qua).
 */
export function resolveChain(s: GameState): GameEvent[] {
  const events: GameEvent[] = [];
  const cleanup: { uid: number; seq: number }[] = [];
  s.prompt = null;
  s.priority = null;
  s.passes = 0;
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
    checkWin(s); // LP về 0 giữa chain là thua ngay, các link còn lại không resolve
    if (s.winner !== null) return events;
    const c = s.cards[link.uid];
    if (def.kind !== 'monster' && (c.zone === 'stz' || c.zone === 'field') && c.faceUp && (link.negated || !STAYS.includes(def.subtype ?? '')))
      cleanup.push({ uid: link.uid, seq: c.moveSeq });
  }
  for (const { uid, seq } of cleanup) if (s.cards[uid].moveSeq === seq) events.push(...moveCard(s, uid, 'gy').map(e => ({ ...e, cleanup: true as const })));
  return events;
}
