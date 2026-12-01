import type { CardDef, EffectDef } from '../cards/schema';
import { givePriority } from './chain';
import { hasStatic } from './continuous';
import { defOf } from './effects/filter';
import type { GameEvent, GameState, PlayerId } from './types';
import { moveCard } from './zones';

/** effectIndex từ 100 trở lên là hiệu ứng Pendulum: link chain và khoá 1 lần/lượt không lẫn với hiệu ứng quái. */
export const PENDULUM_BASE = 100;
/** Vùng Pendulum: ô Phép/Bẫy ngoài cùng trái và phải. */
export const PENDULUM_ZONES = [0, 4] as const;

export const effectAt = (def: CardDef, i: number): EffectDef | undefined =>
  i < PENDULUM_BASE ? def.effects[i] : def.pendulumEffects?.[i - PENDULUM_BASE];

/** Lá Pendulum ngửa ở stz[0]/stz[4] của người điều khiển: tính là lá Phép, chỉ hiệu ứng Pendulum có hiệu lực. */
export function inPendulumZone(s: GameState, uid: number): boolean {
  const c = s.cards[uid];
  if (!c || c.zone !== 'stz' || !c.faceUp || !defOf(s, uid).pendulum) return false;
  const stz = s.players[c.controller].stz;
  return PENDULUM_ZONES.some(i => stz[i] === uid);
}

/** Chỉ số hiệu ứng đang sống: ở ô Pendulum là hiệu ứng Pendulum, chỗ khác là hiệu ứng quái. */
export function liveEffectIndices(s: GameState, uid: number): number[] {
  const d = defOf(s, uid);
  return inPendulumZone(s, uid) ? (d.pendulumEffects ?? []).map((_, i) => PENDULUM_BASE + i) : d.effects.map((_, i) => i);
}

export function scaleOf(s: GameState, uid: number): number {
  const c = s.cards[uid];
  if (s.players[c.controller].stz[4] === uid && hasStatic(s, uid, 'rightScaleIs7')) return 7;
  return defOf(s, uid).pendulumScale ?? 0;
}

/** Scale của p: null nếu một trong hai ô Pendulum không có lá Pendulum ngửa. Gọi được sao nằm giữa low và high (không tính hai đầu). */
export function pendulumRange(s: GameState, p: PlayerId): { low: number; high: number } | null {
  const [l, r] = PENDULUM_ZONES.map(i => s.players[p].stz[i]);
  if (l === null || r === null || !inPendulumZone(s, l) || !inPendulumZone(s, r)) return null;
  const [a, b] = [scaleOf(s, l), scaleOf(s, r)];
  return { low: Math.min(a, b), high: Math.max(a, b) };
}

/** Kích hoạt lá Pendulum từ tay vào ô Pendulum: là kích hoạt lá Phép, link effectIndex -1 không có hiệu ứng. legalActions đã kiểm tra. */
export function placePendulum(s: GameState, p: PlayerId, uid: number, index: 0 | 4): GameEvent[] {
  s.prompt = null;
  s.priority = null;
  s.passes = 0;
  const events = moveCard(s, uid, 'stz', { index, faceUp: true });
  s.players[p].activationsThisTurn++;
  s.log.push(`Người chơi ${p + 1} kích hoạt ${defOf(s, uid).name} vào Vùng Pendulum.`);
  events.push({ type: 'activated', player: p, card: uid, from: 'hand', stepStart: true }, { type: 'activateSpell', player: p, card: uid, from: 'hand' });
  s.chain.push({ uid, effectIndex: -1, controller: p, speed: 1, targets: [], targetSeqs: [], negated: false });
  givePriority(s, (1 - p) as PlayerId);
  return events;
}
