// Bot tham lam: chấm điểm từng action trong legalActions rồi chọn điểm cao nhất (hoà thì lấy action đứng trước).
// Không dùng ngẫu nhiên nên cùng state luôn ra cùng nước đi; tất định theo seed của ván.
import type { ActionDef, CardDef, EffectDef } from '../cards/schema';
import { currentAtk, currentDef } from '../engine/continuous';
import { REPLAY_CANCEL, REPLAY_DIRECT } from '../engine/battle';
import type { Action, GameState, PlayerId } from '../engine/types';
import { effectAt } from '../engine/pendulum';
import { monstersOf } from '../engine/zones';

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

function scoreAction(s: GameState, p: PlayerId, a: Action): number {
  const pr = s.prompt;
  switch (a.type) {
    case 'nextPhase': return 0;
    case 'pass': return 0;
    case 'activate': {
      const e = effectAt(def(s, a.uid), a.effectIndex)!;
      // Đang được hỏi phản hồi: chỉ chain khi lá có tác dụng phá/vô hiệu; không thì pass cho nhanh.
      if (pr?.kind === 'priority' && !actionsOf(e).some(x => DISRUPT.has(x.type))) return -1;
      return 10 + effectScore(e);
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
      return (d.atk ?? 0) < oppBest(s, p) ? 15 + ((d.def ?? 0) - lost) / 100 : 5;
    }
    case 'pendulumSummon': return 105;
    case 'placePendulum': {
      const other = s.players[p].stz[a.index === 0 ? 4 : 0];
      const scale = def(s, a.uid).pendulumScale ?? 0;
      if (other === null) return 65 + Math.abs(scale - 4);
      const gap = Math.abs((def(s, other).pendulumScale ?? scale) - scale);
      return gap > 1 ? 80 + gap : -1;
    }
    case 'extraSummon': return 60 + (def(s, a.uid).atk ?? 0) / 50;
    case 'setSpellTrap': return def(s, a.uid).kind === 'trap' || def(s, a.uid).subtype === 'quickplay' ? 12 : -1;
    case 'flipSummon': return 8;
    case 'changePosition': {
      const c = s.cards[a.uid];
      const best = oppBest(s, p);
      if (c.position === 'def') return currentAtk(s, a.uid) > best ? 6 : -1;
      return currentAtk(s, a.uid) < best && currentDef(s, a.uid) > currentAtk(s, a.uid) ? 4 : -1;
    }
    case 'attack': {
      const atk = currentAtk(s, a.attacker);
      // Đối thủ có Phép/Bẫy úp: đánh bằng quái yếu trước để dụ bẫy (vô hiệu đòn, phá quái tấn công…), lời ít thì thôi.
      const sets = s.players[1 - p].stz.filter(u => u !== null && !s.cards[u].faceUp).length;
      const risk = sets ? 4 * sets + atk / 50 : 0; // trừ nhanh hơn phần cộng theo ATK: quái yếu được chọn trước
      if (a.target === null) return 30 + atk / 100 - risk;
      const t = s.cards[a.target];
      if (!t.faceUp) return atk >= 1600 ? 5 - risk / 2 : -1; // quái úp: liều khi quái đủ mạnh
      const v = t.position === 'atk' ? currentAtk(s, a.target) : currentDef(s, a.target);
      return atk > v ? 20 + v / 100 - risk : -1;
    }
    case 'respond': return respondScore(s, p, a.choice);
    default: return 15; // action engine mới thêm (vd. Pendulum): dùng được thì dùng, xếp sau triệu hồi thường
  }
}

/** Điểm cho câu trả lời prompt; chỉ cần đúng thứ tự giữa các lựa chọn của cùng một prompt. */
function respondScore(s: GameState, p: PlayerId, choice: number[]): number {
  const pr = s.prompt!;
  const sum = (f: (u: number) => number) => choice.reduce((n, u) => n + f(u), 0);
  switch (pr.kind) {
    case 'optionalTrigger': return choice.length; // luôn dùng trigger tuỳ chọn
    case 'target': {
      const link = s.chain[s.chain.length - 1];
      const e = link && effectAt(def(s, link.uid), link.effectIndex);
      const harm = !!e && actionsOf(e).some(x => HARMFUL.has(x.type));
      // Hại: nhắm lá mạnh của đối thủ. Lợi (hồi sinh, tăng ATK…): nhắm lá mạnh của mình.
      return sum(u => (s.cards[u].controller === p) !== harm ? worth(s, u) : -worth(s, u)) + choice.length;
    }
    case 'cost': case 'discard': case 'tributes': return -sum(u => worth(s, u)); // bỏ lá ít giá trị nhất
    case 'materials': return -sum(u => worth(s, u));
    case 'pendulumMonster': return choice.length ? 1 + sum(u => worth(s, u)) : 0;
    case 'fusionMonster': case 'ritualMonster': return sum(u => def(s, u).atk ?? 0);
    case 'replay': {
      const u = choice[0];
      if (u === REPLAY_CANCEL) return 0;
      if (u === REPLAY_DIRECT) return 100;
      return 50 - (s.cards[u].faceUp ? currentAtk(s, u) : 1500) / 100;
    }
    default: return -choice.reduce((n, x, i) => n + x * 0.001 * (i + 1), 0); // mode, zone, triggerOrder…: lấy lựa chọn đầu
  }
}

/** Chọn action cho p trong `actions` (thường là legalActions(s, p)). Trả danh sách xếp theo điểm giảm dần để người gọi thử lần lượt. */
export function rankActions(s: GameState, p: PlayerId, actions: Action[]): Action[] {
  return actions.map((a, i) => ({ a, i, v: scoreAction(s, p, a) }))
    .sort((x, y) => y.v - x.v || x.i - y.i)
    .map(x => x.a);
}

/** Nước đi tốt nhất của bot. */
export function chooseAction(s: GameState, p: PlayerId, actions: Action[]): Action {
  return rankActions(s, p, actions)[0];
}
