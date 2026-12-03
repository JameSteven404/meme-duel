import { applyAction, IllegalActionError } from '../engine/apply';
import { legalActions } from '../engine/legal';
import type { Action, DeckList, GameState, PlayerId } from '../engine/types';
import type { PlayerView } from '../engine/view';
import { evaluate, initialWeights, trainedWeights, type Weights } from './evaluate';
import { scoredActions } from './greedy';
import { model, type Catalogue } from './model';

const profiles = {
  4: { candidateCount: 3, depth: 2, nodes: 66, milliseconds: 320 },
  5: { candidateCount: 8, milliseconds: 1700 },
};
const MAX_MILLISECONDS = 1750;

export interface SearchOptions {
  /** null cho self-play tất định; 0 là dùng ngay chính sách dự phòng. */
  milliseconds?: number | null;
  weights?: Weights;
  ownDeck?: DeckList;
}

type Ranked = ReturnType<typeof scoredActions>;
const actor = (s: GameState) => s.prompt?.player ?? s.turnPlayer;

function actionKey(s: GameState, a: Action): string | Action {
  if ('uid' in a && (s.cards[a.uid].zone === 'hand' || a.type === 'extraSummon')) {
    const c = s.cards[a.uid];
    if (a.type === 'placePendulum') return `${a.type}/${c.defId}/${a.index}`;
    if (a.type === 'activate') return `${a.type}/${c.defId}/${a.effectIndex}`;
    if (a.type === 'normalSummon' || a.type === 'set') return `${a.type}/${c.defId}/${a.tributes.join(',')}`;
    if (a.type === 'setSpellTrap') return `${a.type}/${c.defId}`;
    if (a.type === 'extraSummon') return `${a.type}/${c.defId}/${a.method}`;
  }
  return a;
}

function shortlist(s: GameState, ranked: Ranked, count: number, varied = false): Ranked {
  const keys = new Set<string | Action>();
  const unique = ranked.filter(({ action }) => {
    const key = actionKey(s, action);
    if (keys.has(key)) return false;
    keys.add(key);
    return true;
  });
  const picks = unique.slice(0, varied ? 2 : count);
  if (varied) {
    const types = new Set(picks.map(({ action }) => action.type));
    for (const item of unique) {
      if (picks.length >= count - 1) break;
      if (item.score < -5 || types.has(item.action.type)) continue;
      picks.push(item);
      types.add(item.action.type);
    }
    for (const item of unique) {
      if (picks.length >= count) break;
      if (!picks.includes(item)) picks.push(item);
    }
  }
  const wait = unique.find(({ action: a }) => a.type === 'pass' || (a.type === 'nextPhase' && !a.to));
  if ((count >= 3 || (count === 2 && s.prompt?.kind === 'priority')) && wait && !picks.includes(wait)) picks[count - 1] = wait;
  return picks;
}

const activated = (a: Action, turn: number) => a.type === 'activate' ? `${turn}/${a.uid}/${a.effectIndex}` : '';
const open = (s: GameState) => s.winner !== null || (!s.prompt && !s.attack && !s.chain.length);

function available(s: GameState, used: Set<string>): Action[] {
  const actions = legalActions(s, actor(s));
  const fresh = actions.filter(a => !used.has(activated(a, s.turn)));
  return fresh.length ? fresh : actions;
}

/** Một bước tìm kiếm gồm cả trả lời prompt và khép chain/đòn đánh của hành động đó. */
function settle(root: GameState, first: Action, used: Set<string>, step: () => boolean): GameState | undefined {
  let s = root;
  let a = first;
  for (let i = 0; i < 20 && step(); i++) {
    const key = activated(a, s.turn);
    if (key) used.add(key);
    try {
      s = applyAction(s, actor(s), a).state;
    } catch (error) {
      // Dữ liệu ẩn được lấy mẫu có thể làm nước gốc không còn hợp lệ trong thế giả.
      if (error instanceof IllegalActionError) return undefined;
      throw error;
    }
    if (open(s)) return s;
    const actions = available(s, used);
    if (!actions.length) break;
    a = actions.length === 1 ? actions[0] : scoredActions(s, actor(s), actions, 4)[0].action;
  }
  return undefined;
}

function tacticalValue(root: GameState, first: Action, p: PlayerId, depth: number, w: Weights, step: () => boolean): number | undefined {
  let used = new Set<string>();
  let s = settle(root, first, used, step);
  if (!s) return undefined;
  let value = evaluate(s, p, w, true);
  if (!depth || s.winner !== null) return value;
  const immediate = value;
  for (let i = 0; i < depth && s.turn === root.turn; i++) {
    const side: PlayerId = actor(s);
    const actions = available(s, used);
    const ranked = scoredActions(s, side, actions, 4);
    const choices = shortlist(s, ranked, i < 2 ? 2 : 1);
    let best: { state: GameState; value: number; used: Set<string>; score: number } | undefined;
    for (const { action, score } of choices) {
      const seen = new Set(used);
      const next = settle(s, action, seen, step);
      if (!next) continue;
      const v = evaluate(next, p, w, true);
      const rating = (side === p ? v : -v) + 0.65 * Math.tanh(score / 90);
      if (!best || rating > best.score) best = { state: next, value: v, used: seen, score: rating };
    }
    if (!best || best.state.turn !== root.turn) break;
    ({ state: s, value, used } = best);
    if (s.winner !== null) return value * 0.85;
  }
  return immediate * 0.5 + value * 0.5;
}

interface Line { state: GameState; value: number; used: Set<string> }

function resolveLine(state: GameState, action: Action, used: Set<string>, p: PlayerId, w: Weights, step: () => boolean): Line | undefined {
  const nextUsed = new Set(used);
  const next = settle(state, action, nextUsed, step);
  return next && { state: next, used: nextUsed, value: evaluate(next, p, w, true) };
}

/** Đi tiếp đến cuối lượt của đối thủ, ưu tiên nhánh mà bên đang đi đánh giá cao. */
function followLine(root: GameState, first: Line, p: PlayerId, w: Weights, step: () => boolean): number {
  let line = first;
  for (let i = 0; i < 14 && line.state.winner === null; i++) {
    const state = line.state;
    const side = actor(state);
    const ranked = scoredActions(state, side, available(state, line.used), 4);
    const choices = shortlist(state, ranked, i < 4 || state.phase === 'battle' ? 2 : 1);
    let best: Line | undefined;
    let score = -Infinity;
    for (const candidate of choices) {
      const next = resolveLine(state, candidate.action, line.used, p, w, step);
      if (!next) continue;
      const rating = (side === p ? next.value : -next.value) + 0.9 * Math.tanh(candidate.score / 70);
      if (rating > score) {
        score = rating;
        best = next;
      }
    }
    if (!best || best.state.turn > root.turn + 1) break;
    line = best;
  }
  if (line.state.winner !== null) return line.value * (line.state.turn === root.turn ? 0.95 : 0.78);
  return first.value * 0.25 + line.value * 0.75;
}

function bossSearch(
  root: GameState, view: PlayerView, p: PlayerId, catalogue: Catalogue, picks: Ranked,
  noise: number, w: Weights, withinTime: () => boolean, deck?: DeckList,
): Action {
  const seen = new Set<string>();
  const initial = evaluate(root, p, w, true);
  const candidates = picks.flatMap(({ action, score }) => {
    let nodes = 14;
    const line = resolveLine(root, action, seen, p, w, () => nodes-- > 0 && withinTime());
    const prior = Math.tanh(score / 90);
    return line ? [{ action, line, prior, score: line.value - initial + prior }] : [];
  }).sort((a, b) => b.score - a.score);
  if (!candidates.length) return picks[0].action;

  const finalists = candidates.slice(0, 3);
  const advance = candidates.find(({ action }) => action.type === 'nextPhase' && !action.to);
  if (advance && !finalists.includes(advance) && advance.score >= finalists.at(-1)!.score - 1.25) finalists.push(advance);
  const scores = finalists.map(({ line, prior }) => {
    let nodes = 48;
    return followLine(root, line, p, w, () => nodes-- > 0 && withinTime()) - initial + prior;
  });

  const opponent = p === 0 ? 1 : 0;
  const side = root.players[opponent];
  const hasSet = [...side.mmz, ...side.stz, side.field].some(uid => uid !== null && !root.cards[uid].faceUp);
  for (let i = 1; i <= 2 && (hasSet || side.hand.length) && withinTime(); i++) {
    const world = model(view, p, catalogue, noise + Math.imul(i, 0x9e3779b1), deck);
    const start = evaluate(world, p, w, true);
    const risks = finalists.map(({ action, line }) => {
      let nodes = 14;
      const next = resolveLine(world, action, seen, p, w, () => nodes-- > 0 && withinTime());
      if (!next) return 0;
      const expected = line.value - initial;
      const observed = next.value - start;
      return Math.max(-18, Math.min(6, observed - expected));
    });
    if (withinTime()) risks.forEach((risk, index) => { scores[index] += risk * 0.36; });
  }
  return finalists[scores.indexOf(Math.max(...scores))].action;
}

/** Tính kỳ vọng trên vài thế bài ẩn, có cùng các giả định cho tất cả nước đang so trong một lượt tìm. */
export function search(
  level: 4 | 5, position: GameState, view: PlayerView, p: PlayerId, catalogue: Catalogue,
  ranked: Ranked, noise: number, options: SearchOptions = {}, started = performance.now(),
): Action {
  const cfg = profiles[level];
  const requested = options.milliseconds ?? cfg.milliseconds;
  const limit = Number.isFinite(requested) ? Math.min(MAX_MILLISECONDS, Math.max(0, requested)) : cfg.milliseconds;
  const stop = options.milliseconds === null ? Infinity : started + limit;
  const withinTime = () => performance.now() < stop;
  const fallback = ranked[0].action;
  if (!withinTime() || (view.prompt?.kind === 'zone' && view.pendingExtra?.method !== 'link')) return fallback;
  // Một trigger đã xếp có thể xuất phát từ lá trên tay đối thủ. Nếu nguồn còn ẩn,
  // không chạy engine với một định nghĩa khác dán vào uid đang có trong chain.
  if ([...view.chain, ...view.pendingTriggers].some(({ uid }) => {
    const card = view.cards[uid];
    return !card || 'hidden' in card;
  })) return fallback;
  const picks = shortlist(position, ranked, cfg.candidateCount, level === 5);
  if (picks.length < 2) return fallback;

  const w = options.weights ?? (level === 5 ? trainedWeights : initialWeights);
  if (level === 5) return bossSearch(position, view, p, catalogue, picks, noise, w, withinTime, options.ownDeck);
  const start = evaluate(position, p, w, true);
  const values = picks.map(({ action, score }) => {
    let nodes = Math.floor(profiles[4].nodes / picks.length);
    const value = tacticalValue(position, action, p, profiles[4].depth, w, () => nodes-- > 0 && withinTime());
    return (value ?? start) - start + Math.tanh(score / 90) * 1.65;
  });
  return withinTime() ? picks[values.indexOf(Math.max(...values))].action : fallback;
}
