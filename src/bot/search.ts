import { applyAction, IllegalActionError } from '../engine/apply';
import { legalActions } from '../engine/legal';
import type { Action, GameState, PlayerId } from '../engine/types';
import type { PlayerView } from '../engine/view';
import { evaluate, initialWeights, trainedWeights, type Weights } from './evaluate';
import { scoredActions } from './greedy';
import { model, type Catalogue } from './model';

const profiles = {
  4: { candidateCount: 2, worlds: 1, depth: 0, nodes: 30, milliseconds: 320 },
  5: { candidateCount: 7, worlds: 3, depth: 7, nodes: 420, milliseconds: 1700 },
};

export interface SearchOptions {
  /** null cho self-play tất định; 0 là dùng ngay chính sách dự phòng. */
  milliseconds?: number | null;
  weights?: Weights;
}

type Ranked = ReturnType<typeof scoredActions>;
const actor = (s: GameState) => s.prompt?.player ?? s.turnPlayer;

function actionKey(s: GameState, a: Action): string | Action {
  if ('uid' in a && s.cards[a.uid].zone === 'hand') {
    const c = s.cards[a.uid];
    if (a.type === 'placePendulum') return `${a.type}/${c.defId}/${a.index}`;
    if (a.type === 'activate') return `${a.type}/${c.defId}/${a.effectIndex}`;
    if (a.type === 'normalSummon' || a.type === 'set') return `${a.type}/${c.defId}/${a.tributes.join(',')}`;
    if (a.type === 'setSpellTrap') return `${a.type}/${c.defId}`;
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
  for (let i = 0; i < 14 && step(); i++) {
    const key = activated(a, s.turn);
    if (key) used.add(key);
    try {
      s = applyAction(s, actor(s), a).state;
    } catch (error) {
      // Dữ liệu ẩn được lấy mẫu có thể làm nước gốc không còn hợp lệ trong thế giả.
      if (error instanceof IllegalActionError || s === root) return undefined;
      throw error;
    }
    if (open(s)) return s;
    const actions = available(s, used);
    if (!actions.length) break;
    a = actions.length === 1 ? actions[0] : scoredActions(s, actor(s), actions, 4)[0].action;
  }
  return undefined;
}

function rollout(root: GameState, first: Action, p: PlayerId, depth: number, w: Weights, deep: boolean, step: () => boolean): number | undefined {
  let used = new Set<string>();
  let s = settle(root, first, used, step);
  if (!s) return undefined;
  let value = evaluate(s, p, w, deep);
  if (!depth || s.winner !== null) return value;
  const immediate = value;
  const lastTurn = root.turn + 1;
  let decisions = 0;
  for (let i = 0; i < 15 && decisions < depth; i++) {
    const side: PlayerId = actor(s);
    const actions = available(s, used);
    const ranked = scoredActions(s, side, actions, 4);
    const choices = shortlist(s, ranked, decisions < 2 ? 3 : 1);
    let best: { state: GameState; value: number; used: Set<string>; score: number } | undefined;
    for (const { action, score } of choices) {
      const seen = new Set(used);
      const next = settle(s, action, seen, step);
      if (!next) continue;
      const v = evaluate(next, p, w, true);
      const rating = (side === p ? v : -v) + 0.65 * Math.tanh(score / 90);
      if (!best || rating > best.score) best = { state: next, value: v, used: seen, score: rating };
    }
    if (!best || best.state.turn > lastTurn) break;
    if (choices.length > 1) decisions++;
    ({ state: s, value, used } = best);
    if (s.winner !== null) return immediate * 0.7 + Math.sign(value) * 22;
  }
  return immediate * 0.55 + value * 0.45;
}

/** Tính kỳ vọng trên vài thế bài ẩn, có cùng các giả định cho tất cả nước đang so trong một lượt tìm. */
export function search(
  level: 4 | 5, position: GameState, view: PlayerView, p: PlayerId, catalogue: Catalogue,
  ranked: Ranked, noise: number, options: SearchOptions = {},
): Action {
  const cfg = profiles[level];
  const budget = options.milliseconds === null ? Infinity : Math.max(0, options.milliseconds ?? cfg.milliseconds);
  const stop = performance.now() + budget;
  const withinTime = () => performance.now() < stop;
  const fallback = ranked[0].action;
  if (budget === 0 || (view.prompt?.kind === 'zone' && view.pendingExtra?.method !== 'link')) return fallback;
  const picks = shortlist(position, ranked, cfg.candidateCount, level === 5);
  if (picks.length < 2) return fallback;

  const w = options.weights ?? (level === 5 ? trainedWeights : initialWeights);
  const totals = picks.map(() => 0);
  const worst = picks.map(() => Infinity);
  let totalWeight = 0;
  for (let i = 0; i < cfg.worlds && withinTime(); i++) {
    const world = i === 0 ? position : model(view, p, catalogue, noise + Math.imul(i, 0x9e3779b1));
    const deep = level === 5;
    const start = evaluate(world, p, w, deep);
    const weight = i === 0 ? 2 : 1;
    const nodesPerWorld = cfg.nodes * (i === 0 && deep ? 0.55 : deep ? 0.225 : 1);
    const scores = picks.map(({ action, score }) => {
      let nodes = Math.floor(nodesPerWorld / picks.length);
      const value = rollout(world, action, p, i === 0 ? cfg.depth : 2, w, deep, () => nodes-- > 0 && withinTime());
      // Nếu giả định làm thay đổi tính hợp lệ ở gốc, vẫn giữ thứ tự từ đánh giá hành động thật.
      const gain = (value ?? start) - start;
      return (i > 0 ? Math.max(-24, Math.min(24, gain)) : gain) + Math.tanh(score / 90) * (deep ? 1.55 : 1.8);
    });
    if (!withinTime()) break;
    scores.forEach((v, j) => { totals[j] += v * weight; worst[j] = Math.min(worst[j], v); });
    totalWeight += weight;
  }
  if (totalWeight === 0) return fallback;
  const values = totals.map((v, j) => level === 5 ? v / totalWeight * 0.90 + worst[j] * 0.10 : v);
  return picks[values.indexOf(Math.max(...values))].action;
}
