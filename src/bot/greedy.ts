// Chấm điểm hành động trên bàn dựng từ góc nhìn của bot, hoặc trên bàn giả của bộ tìm kiếm.
import type { ActionDef, CardDef, EffectDef } from '../cards/schema';
import { currentAtk, currentDef } from '../engine/continuous';
import { REPLAY_CANCEL, REPLAY_DIRECT } from '../engine/battle';
import type { Action, GameState, PlayerId } from '../engine/types';
import { effectAt } from '../engine/pendulum';
import { viewFor } from '../engine/view';
import { monstersOf } from '../engine/zones';
import { isHandTrap, model, other } from './model';

/** Action làm hại lá bị nhắm: mục tiêu nên là lá đối thủ. */
const HARMFUL = new Set<ActionDef['type']>(['destroy', 'banish', 'bounce', 'returnToDeck', 'sendToGrave', 'negate', 'negateEffect',
  'changePosition', 'takeControl', 'swapStats', 'setStat']);
/** Action đáng dùng để phản hồi (chain) thay vì pass. */
const DISRUPT = new Set<ActionDef['type']>(['negate', 'negateEffect', 'negateAttack', 'destroy', 'banish', 'bounce', 'endBattlePhase', 'returnToDeck']);
const GOOD: Partial<Record<ActionDef['type'], number>> = {
  draw: 30, search: 30, specialSummon: 40, summonToken: 25, damage: 20, destroy: 35, banish: 35, bounce: 25, heal: 5,
  changeStat: 10, negate: 30, negateEffect: 15, takeControl: 40, fusionSummon: 50, ritualSummon: 50, mill: 2, discard: -10, payLP: -5,
};

const def = (s: GameState, uid: number): CardDef => s.cards[uid].tokenDef ?? s.db[s.cards[uid].defId];
const actionsOf = (e: EffectDef): ActionDef[] => [...(e.actions ?? []), ...(e.modes ?? []).flatMap(m => m.actions)];
const atkOf = (s: GameState, uid: number) => (s.cards[uid].zone === 'mmz' || s.cards[uid].zone === 'emz' ? currentAtk(s, uid) : def(s, uid).atk ?? 0);
/** Giá trị thô của một lá: quái theo ATK, phép/bẫy tính như quái 1500. */
const worth = (s: GameState, uid: number) => (def(s, uid).kind === 'monster' ? atkOf(s, uid) : 1500);

function oppBest(s: GameState, p: PlayerId): number {
  return Math.max(0, ...monstersOf(s, (1 - p) as PlayerId).filter(u => s.cards[u].faceUp).map(u => currentAtk(s, u)));
}

function effectScore(e: EffectDef): number {
  return actionsOf(e).reduce((n, a) => n + (GOOD[a.type] ?? 5), 0);
}

function responseWorth(s: GameState, p: PlayerId, effect: EffectDef): number {
  const actions = actionsOf(effect);
  const link = s.chain.at(-1);
  const enemyLink = link && link.controller !== p && !link.negated;
  const enemySummon = s.pendingSummon && s.cards[s.pendingSummon.uid].controller !== p;
  const enemyAttack = s.attack && s.cards[s.attack.attacker]?.controller !== p;
  if (actions.every(a => a.type === 'negate' || a.type === 'negateAttack' || a.type === 'endBattlePhase')
    && !enemyLink && !enemySummon && !enemyAttack) return -45;
  if (actions.some(a => a.type === 'negate') && enemyLink) return 12;
  return 0;
}

function scoreAction(s: GameState, p: PlayerId, a: Action, tactical: boolean): number {
  const pr = s.prompt;
  switch (a.type) {
    case 'nextPhase': return 0;
    case 'pass': return 0;
    case 'activate': {
      const e = effectAt(def(s, a.uid), a.effectIndex);
      if (!e) return 5; // Nguồn hợp lệ nhưng chưa lộ định nghĩa trong góc nhìn (ví dụ hiệu ứng từ Bộ bài).
      // Đang được hỏi phản hồi: chỉ chain khi lá có tác dụng phá/vô hiệu; không thì pass cho nhanh.
      if (pr?.kind === 'priority' && !actionsOf(e).some(x => DISRUPT.has(x.type))) return -1;
      const cost = tactical ? (e.cost ?? []).reduce((n, x) => n + (x.type === 'payLP' && typeof x.amount === 'number' ? x.amount / 200 : 9), 0) : 0;
      const hold = tactical && s.cards[a.uid].zone === 'hand' && isHandTrap(def(s, a.uid)) ? 30 : 0;
      return 10 + effectScore(e) - cost - hold + (tactical && pr?.kind === 'priority' ? responseWorth(s, p, e) : 0);
    }
    case 'normalSummon': {
      const atk = def(s, a.uid).atk ?? 0;
      const lost = a.tributes.reduce((n, t) => n + atkOf(s, t), 0);
      return 20 + (atk - lost) / 50 + (atk >= oppBest(s, p) ? 20 : 0);
    }
    case 'set': {
      const d = def(s, a.uid);
      const lost = a.tributes.reduce((n, t) => n + atkOf(s, t), 0);
      // Úp khi quái yếu hơn quái mạnh nhất của đối thủ mà DEF khá.
      const threat = oppBest(s, p);
      const defense = d.def ?? 0;
      const flip = d.effects.some(e => e.type === 'flip') ? 18 : 0;
      return (d.atk ?? 0) < threat ? 9 + (defense - lost) / 110 + (defense >= threat ? 30 : 0) + flip : 5 + flip;
    }
    case 'pendulumSummon': return 105;
    case 'placePendulum': {
      const other = s.players[p].stz[a.index === 0 ? 4 : 0];
      const scale = def(s, a.uid).pendulumScale ?? 0;
      if (other === null) return 65 + Math.abs(scale - 4);
      const gap = Math.abs((def(s, other).pendulumScale ?? scale) - scale);
      return gap > 1 ? 80 + gap : -1;
    }
    case 'extraSummon': {
      const atk = def(s, a.uid).atk ?? 0;
      const ours = Math.max(0, ...monstersOf(s, p).map(uid => currentAtk(s, uid)));
      return 40 + atk / 55 - Math.max(0, ours - atk) / 35;
    }
    case 'setSpellTrap': return def(s, a.uid).kind === 'trap' || def(s, a.uid).subtype === 'quickplay' ? 12 : -1;
    case 'flipSummon': return (def(s, a.uid).effects.some(e => e.type === 'flip') ? 36 : 0)
      + (atkOf(s, a.uid) >= oppBest(s, p) ? 10 : -7);
    case 'changePosition': {
      const c = s.cards[a.uid];
      const best = oppBest(s, p);
      if (c.position === 'def') return currentAtk(s, a.uid) > best ? 6 : -1;
      return currentAtk(s, a.uid) < best && currentDef(s, a.uid) > currentAtk(s, a.uid) ? 4 : -1;
    }
    case 'attack': return attackScore(s, p, a.attacker, a.target, true, tactical);
    case 'respond': return respondScore(s, p, a.choice, tactical);
    default: return 15; // action engine mới thêm (vd. Pendulum): dùng được thì dùng, xếp sau triệu hồi thường
  }
}

function attackScore(s: GameState, p: PlayerId, attacker: number, target: number | null, bait: boolean, tactical = false): number {
  const atk = currentAtk(s, attacker);
  const opp = s.players[other(p)];
  const sets = bait ? opp.stz.filter(u => u !== null && !s.cards[u].faceUp).length : 0;
  const risk = sets ? Math.min(15, sets * 3) + atk / 65 : 0;
  if (target === null) return atk >= opp.lp ? 180 + (sets ? -atk / 100 : atk / 100) : 32 + atk / 100 - risk;
  const t = s.cards[target];
  if (!t.faceUp) return atk >= (tactical ? 1450 : 1600) ? 12 + atk / 250 - risk / 2 : -2;
  const v = t.position === 'atk' ? currentAtk(s, target) : currentDef(s, target);
  if (t.position === 'atk' && atk - v >= opp.lp) return 180 + (atk - v) / 100;
  if (atk === v && t.position === 'atk' && tactical) return 2 + (def(s, target).effects.length - def(s, attacker).effects.length) * 4;
  return atk > v ? 24 + v / 100 - risk : -2;
}

function simpleScore(s: GameState, p: PlayerId, a: Action): number {
  switch (a.type) {
    case 'normalSummon': return 20 + (def(s, a.uid).atk ?? 0) / 100;
    case 'set': return (def(s, a.uid).def ?? 0) / 250 - 7 * a.tributes.length;
    case 'flipSummon': return 5;
    case 'attack': return attackScore(s, p, a.attacker, a.target, false);
    case 'setSpellTrap': return def(s, a.uid).kind === 'trap' ? 6 : -1;
    case 'activate': {
      const effect = effectAt(def(s, a.uid), a.effectIndex);
      const actions = effect?.actions ?? [];
      if (actions.some(x => x.type === 'damage' && typeof x.amount === 'number' && x.side === 'opponent')) return 18;
      if (s.attack && s.cards[s.attack.attacker]?.controller !== p && actions.some(x => x.type === 'negateAttack')) return 18;
      return -1;
    }
    case 'extraSummon': return 12 + (def(s, a.uid).atk ?? 0) / 100;
    case 'pendulumSummon': return 25;
    case 'respond': return respondScore(s, p, a.choice, false);
    case 'pass': case 'nextPhase': return 0;
    default: return -1;
  }
}

/** Điểm cho câu trả lời prompt; chỉ cần đúng thứ tự giữa các lựa chọn của cùng một prompt. */
function respondScore(s: GameState, p: PlayerId, choice: number[], tactical: boolean): number {
  const pr = s.prompt!;
  const sum = (f: (u: number) => number) => choice.reduce((n, u) => n + f(u), 0);
  const link = s.chain.at(-1);
  const e = link && effectAt(def(s, link.uid), link.effectIndex);
  switch (pr.kind) {
    case 'optionalTrigger': return choice.length; // luôn dùng trigger tuỳ chọn
    case 'target': {
      const actions = link?.mode !== undefined ? e?.modes?.[link.mode]?.actions : e?.actions;
      const harm = (actions ?? (e ? actionsOf(e) : [])).some(x => HARMFUL.has(x.type));
      // Hại: nhắm lá mạnh của đối thủ. Lợi (hồi sinh, tăng ATK…): nhắm lá mạnh của mình.
      return sum(u => (s.cards[u].controller === p) !== harm ? worth(s, u) : -worth(s, u)) + choice.length;
    }
    case 'cost': case 'discard': case 'tributes': return -sum(u => worth(s, u) + (tactical && isHandTrap(def(s, u)) ? 1000 : 0));
    case 'materials': return -sum(u => worth(s, u));
    case 'pendulumMonster': return choice.length ? 1 + sum(u => worth(s, u)) : 0;
    case 'fusionMonster': case 'ritualMonster': return sum(u => def(s, u).atk ?? 0);
    case 'replay': {
      const u = choice[0];
      if (u === REPLAY_CANCEL) return 0;
      return s.attack ? attackScore(s, p, s.attack.attacker, u === REPLAY_DIRECT ? null : u, false, tactical) : 0;
    }
    case 'mode': return tactical ? (e?.modes?.[choice[0]]?.actions ?? []).reduce((n, a) => n + (GOOD[a.type] ?? 5), 0) : -choice[0];
    default: return -choice.reduce((n, x, i) => n + x * 0.001 * (i + 1), 0); // mode, zone, triggerOrder…: lấy lựa chọn đầu
  }
}

export function scoredActions(s: GameState, p: PlayerId, actions: readonly Action[], level: 2 | 3 | 4) {
  return actions.map((action, index) => ({ action, index, score: level === 2 ? simpleScore(s, p, action) : scoreAction(s, p, action, level === 4) }))
    .sort((x, y) => y.score - x.score || x.index - y.index);
}

/** Chọn action cho p trong `actions` (thường là legalActions(s, p)). Trả danh sách xếp theo điểm giảm dần để người gọi thử lần lượt. */
export function rankActions(s: GameState, p: PlayerId, actions: Action[]): Action[] {
  if (actions.length < 2) return actions;
  const view = viewFor({ ...s, log: [] }, p);
  return scoredActions(model(view, p, s.db), p, actions, 3).map(x => x.action);
}

/** Nước đi tốt nhất của bot. */
export function chooseAction(s: GameState, p: PlayerId, actions: Action[]): Action {
  return rankActions(s, p, actions)[0];
}
