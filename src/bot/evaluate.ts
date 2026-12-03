import { currentAtk, currentDef, hasStatic, setStatValue } from '../engine/continuous';
import { defOf } from '../engine/effects/filter';
import type { GameState, PlayerId } from '../engine/types';
import { monstersOf } from '../engine/zones';
import { isHandTrap, other } from './model';
import weights from './weights.json';

export type Weights = typeof weights;
export const trainedWeights: Weights = weights;
export const initialWeights: Weights = {
  life: 2.5, hand: 0.8, ready: 0.6, board: 1.25, power: 1.65, backrow: 0.72, pressure: 1.45, reserve: 0.25,
};

interface Fighter { atk: number; def: number; guard: number; attacks: boolean; inAttack: boolean; material: number; protected: boolean }

function fighters(s: GameState, p: PlayerId, modifiers: boolean, statics: boolean): Fighter[] {
  return monstersOf(s, p).map(uid => {
    const c = s.cards[uid];
    const stat = (kind: 'atk' | 'def') => Math.max(0, c.mods.reduce((n, mod) => {
      return mod.stat === kind && mod.mode === 'add' && (mod.untilTurn === null || mod.untilTurn >= s.turn) ? n + mod.value : n;
    }, setStatValue(s, uid, kind)));
    const atk = modifiers ? currentAtk(s, uid) : stat('atk');
    const def = modifiers ? currentDef(s, uid) : stat('def');
    const inAttack = c.faceUp && c.position === 'atk';
    const attacks = !(statics && hasStatic(s, uid, 'cannotAttack'));
    return { atk, def, guard: inAttack ? atk : def, attacks, inAttack, material: c.overlay.length,
      protected: statics && hasStatic(s, uid, 'cannotBeDestroyedByBattle') };
  });
}

function forecast(ours: Fighter[], theirs: Fighter[]): number {
  const available = ours.filter(f => f.attacks && f.inAttack).map(f => f.atk).sort((a, b) => a - b);
  let damage = 0;
  let cleared = 0;
  for (const target of [...theirs].sort((a, b) => b.guard - a.guard)) {
    const i = available.findIndex(atk => atk > target.guard);
    if (i < 0) continue;
    const [atk] = available.splice(i, 1);
    if (!target.protected) cleared++;
    if (target.inAttack) damage += atk - target.guard;
  }
  if (cleared === theirs.length) damage += available.reduce((sum, atk) => sum + atk, 0);
  // Dọn đường cho lượt sau vẫn có giá trị nếu chưa thể đánh trực tiếp trong lượt này.
  return damage + cleared * 350;
}

function resources(s: GameState, p: PlayerId, monsters: Fighter[], enemy: Fighter[], deep: boolean): Weights {
  const side = s.players[p];
  const defense = Math.max(0, ...enemy.map(x => x.guard));
  let power = 0;
  let damage = 0;
  let strongest = 0;
  for (const f of monsters) {
    const body = Math.max(f.attacks ? f.atk : 0, f.def * 0.82);
    strongest = Math.max(strongest, body);
    power += body / 3800 + f.material * 0.1;
    if (f.attacks && f.inAttack) damage += Math.max(0, f.atk - defense);
  }
  const backrow = [...side.stz, side.field].reduce<number>((n, uid) => {
    if (uid === null) return n;
    const d = defOf(s, uid);
    const reactive = d.kind === 'trap' || d.subtype === 'quickplay';
    return n + (reactive ? 1.35 : d.effects.length || d.pendulum ? 1 : 0.35);
  }, 0);
  const hand = side.hand.map(uid => defOf(s, uid));
  const ready = hand.filter(d => d.kind === 'monster' && (d.level ?? 0) <= 4 && d.monsterType !== 'ritual');
  const bench = deep ? Math.max(0, ...ready.map(card => Math.max(card.atk ?? 0, (card.def ?? 0) * 0.8))) / 2200 : 0;
  const pendulum = side.extra.filter(uid => s.cards[uid].faceUp).length;
  const scales = [side.stz[0], side.stz[4]].flatMap(uid => uid === null ? [] : defOf(s, uid).pendulumScale ?? []);
  const range = scales.length === 2 && Math.abs(scales[0] - scales[1]) > 1;
  const reserve = Math.min(7, side.gy.length) / 4 + pendulum * (deep && range ? 2 : 1) + (deep && range ? 2 : 0);
  const pressure = deep ? forecast(monsters, enemy) : damage;
  return {
    life: Math.log1p(side.lp / 1600), hand: hand.length,
    ready: Math.min(2, ready.length) * (monsters.length ? 0.55 : 1) + bench + hand.filter(isHandTrap).length,
    board: monsters.length, power: power + strongest / (deep ? 1550 : 2600), backrow,
    pressure: pressure / 3200 * Math.min(2.4, 8000 / Math.max(s.players[other(p)].lp, 1800)),
    reserve: reserve - Math.max(0, 5 - side.deck.length),
  };
}

/** Chỉ chấm kết quả trên bàn giả của bộ tìm kiếm. */
export function evaluate(s: GameState, p: PlayerId, w: Weights, deep: boolean): number {
  if (s.winner !== null) return s.winner === 'draw' ? 0 : s.winner === p ? 90 : -90;
  let modifiers = false;
  let statics = false;
  for (const side of s.players) for (const uid of [...side.mmz, ...side.stz, side.field, ...s.emz]) {
    if (uid === null || !s.cards[uid].faceUp) continue;
    const c = s.cards[uid];
    const d = defOf(s, uid);
    statics ||= Boolean(c.grants?.length);
    for (const e of [...d.effects, ...(d.pendulumEffects ?? [])]) {
      if (e.type !== 'continuous') continue;
      modifiers ||= Boolean(e.modifiers?.length);
      statics ||= Boolean(e.static?.length);
    }
  }
  const a = fighters(s, p, modifiers, statics);
  const b = fighters(s, other(p), modifiers, statics);
  const ours = resources(s, p, a, b, deep);
  const theirs = resources(s, other(p), b, a, deep);
  return (Object.keys(w) as (keyof Weights)[]).reduce((sum, key) => sum + w[key] * (ours[key] - theirs[key]), 0);
}
