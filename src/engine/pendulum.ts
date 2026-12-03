import type { CardDef, EffectDef } from '../cards/schema';
import { givePriority } from './chain';
import { recordActivation } from './activationRules';
import { currentLevel, hasStatic, liveContinuous } from './continuous';
import { defOf, matches, monsterEffectsAvailable, nomiLocked } from './effects/filter';
import { extraZones } from './link';
import { summonWindow } from './summon';
import { canSpecialSummon } from './summonLimits';
import type { ChainLink, GameEvent, GameState, PlayerId } from './types';
import { moveCard, openMmz } from './zones';

/** effectIndex từ 100 trở lên là hiệu ứng Pendulum: link chain và khoá 1 lần/lượt không lẫn với hiệu ứng quái. */
export const PENDULUM_BASE = 100;
/** Vùng Pendulum: ô Phép/Bẫy ngoài cùng trái và phải. */
export const PENDULUM_ZONES = [0, 4] as const;

export const effectAt = (def: CardDef, i: number): EffectDef | undefined =>
  i < PENDULUM_BASE ? def.effects[i] : def.pendulumEffects?.[i - PENDULUM_BASE];

export const chainEffect = (s: GameState, link: ChainLink): EffectDef | undefined =>
  link.effectSnapshot ?? effectAt(defOf(s, link.uid), link.effectIndex);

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
  if (!monsterEffectsAvailable(s, uid)) {
    if (d.gemini && (s.cards[uid].normalUntilTurn ?? -1) < s.turn)
      return d.effects.flatMap((effect, index) => effect.whileOffline ? [index] : []);
    return [];
  }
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
  events.push({ type: 'activated', player: p, card: uid, from: 'hand', activation: 'card', stepStart: true },
    { type: 'activateSpell', player: p, card: uid, from: 'hand', activation: 'card' });
  s.chain.push({ uid, effectIndex: -1, controller: p, speed: 1, targets: [], targetSeqs: [], negated: false,
    placementSeq: s.cards[uid].moveSeq });
  recordActivation(s, s.chain.at(-1)!);
  givePriority(s, (1 - p) as PlayerId);
  return events;
}

/** Số lần Triệu hồi Pendulum mỗi lượt: 1, thêm 1 nếu một lá p điều khiển có static extraPendulumSummon đang hiệu lực. */
export const pendulumSummonsAllowed = (s: GameState, p: PlayerId): number =>
  Object.values(s.cards).some(c => c.controller === p && hasStatic(s, c.uid, 'extraPendulumSummon')) ? 2 : 1;

type Pick = { uid: number; zone: number };

/** Ô cho quái uid khi các ô trong picks đã được chọn. Tay: MMZ trống không bị khoá. Extra Deck: ô được trỏ tới / EMZ, mỗi người 1 EMZ. */
function pendulumZones(s: GameState, p: PlayerId, uid: number, picks: Pick[]): number[] {
  const taken = picks.map(x => x.zone);
  if (s.cards[uid].zone !== 'extra') return openMmz(s, p).filter(i => !taken.includes(i));
  const emzTaken = taken.some(z => z >= 5);
  return extraZones(s, p, { arrowsOnly: true }).filter(z => !taken.includes(z) && !(z >= 5 && emzTaken));
}

/** Quái gọi được thêm: trên tay (không phải Ritual) hoặc Pendulum ngửa trong Extra Deck, sao nằm giữa hai Scale, còn ô. */
export function pendulumCandidates(s: GameState, p: PlayerId, picks: Pick[]): number[] {
  const r = pendulumRange(s, p);
  if (!r) return [];
  const pl = s.players[p];
  const hand = pl.hand.filter(u => defOf(s, u).kind === 'monster' && defOf(s, u).monsterType !== 'ritual');
  const extra = pl.extra.filter(u => s.cards[u].faceUp && defOf(s, u).pendulum);
  const extraGrave = pl.gravePendulumTurn !== s.turn && picks.length > 0 && !picks.some(pick => s.cards[pick.uid].zone === 'gy')
    ? liveContinuous(s).filter(({ src, eff }) => s.cards[src].controller === p && !!eff.pendulumFromGrave)
    : [];
  const grave = extraGrave.length ? pl.gy.filter(uid => defOf(s, uid).kind === 'monster'
    && !nomiLocked(s, uid) && extraGrave.some(({ src, eff }) => matches(s, p, uid, eff.pendulumFromGrave!, src))) : [];
  return [...hand, ...extra, ...grave].filter(u => {
    const lv = currentLevel(s, u);
    return lv !== null && lv > r.low && lv < r.high && !picks.some(x => x.uid === u)
      && canSpecialSummon(s, p, defOf(s, u), 'pendulum', s.cards[u].zone) && pendulumZones(s, p, u, picks).length > 0;
  });
}

/** Action pendulumSummon: legalActions đã kiểm Pha Chính, trạng thái mở, Scale, số lần và có ứng viên. */
export function startPendulumSummon(s: GameState, p: PlayerId): GameEvent[] {
  s.pendingPendulum = { player: p, picks: [] };
  return pendulumStep(s);
}

/**
 * Chạy lại sau mỗi prompt: quái đang chờ ô thì hỏi 'zone' (bỏ qua nếu chỉ 1 ô), rồi hỏi quái tiếp theo ('pendulumMonster', trả lời rỗng = xong).
 * Xong (done hoặc hết ứng viên): cả nhóm lên sân cùng lúc, một cửa sổ summoning chung.
 */
export function pendulumStep(s: GameState, done = false): GameEvent[] {
  const x = s.pendingPendulum!;
  const p = x.player;
  if (x.current !== undefined) {
    const zones = pendulumZones(s, p, x.current, x.picks);
    if (zones.length > 1) {
      s.prompt = { id: s.nextUid++, player: p, kind: 'zone', options: zones, min: 1, max: 1 };
      return [];
    }
    x.picks.push({ uid: x.current, zone: zones[0] });
    delete x.current;
  }
  const options = done ? [] : pendulumCandidates(s, p, x.picks);
  if (options.length) {
    s.prompt = { id: s.nextUid++, player: p, kind: 'pendulumMonster', options, min: x.picks.length ? 0 : 1, max: 1 };
    return [];
  }
  delete s.pendingPendulum;
  const ev: GameEvent[] = [];
  for (const { uid, zone } of x.picks) {
    const from = s.cards[uid].zone;
    if (from === 'gy') s.players[p].gravePendulumTurn = s.turn;
    moveCard(s, uid, zone < 5 ? 'mmz' : 'emz', { index: zone < 5 ? zone : zone - 5, faceUp: true, position: 'atk', controller: p });
    Object.assign(s.cards[uid], { summonedTurn: s.turn, pendulumSummonedTurn: s.turn });
    ev.push({ type: 'summoned', player: p, card: uid, from }, { type: 'specialSummoned', player: p, card: uid, from },
      { type: 'pendulumSummoned', player: p, card: uid, from });
  }
  s.players[p].pendulumSummonsThisTurn++;
  s.log.push(`Người chơi ${p + 1} Triệu hồi Pendulum ${x.picks.map(m => defOf(s, m.uid).name).join(', ')}.`);
  const [first, ...rest] = x.picks;
  const events = summonWindow(s, p, first.uid, ev, { countSpecial: true, group: rest.map(m => ({ uid: m.uid, seq: s.cards[m.uid].moveSeq })) });
  if (!s.pendingSummon) s.eventsThisStep = events; // như synchroStep: đối thủ phản hồi được việc triệu hồi
  return events;
}
