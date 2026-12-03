import { effectLpFrozen } from './damage';
import type { ActionDef, Element, ElementReaction } from '../cards/schema';
import { hasStatic, isUnaffected } from './continuous';
import { runAction } from './effects/actions';
import { defOf, isNegated, matches } from './effects/filter';
import type { GameEvent, GameState, PlayerId } from './types';
import { monstersOf, setPlayerLp } from './zones';

const reactions: Partial<Record<Element, Partial<Record<Element, ElementReaction>>>> = {
  pyro: { hydro: 'vaporize', cryo: 'melt', electro: 'overload', dendro: 'burning' },
  hydro: { cryo: 'freeze', electro: 'electro-charged', dendro: 'bloom' },
  cryo: { electro: 'superconduct' },
  dendro: { electro: 'quicken' },
};

const reactionName: Record<ElementReaction, string> = {
  vaporize: 'Bốc Hơi', melt: 'Tan Chảy', overload: 'Quá Tải', superconduct: 'Siêu Dẫn',
  freeze: 'Đóng Băng', 'electro-charged': 'Điện Cảm', burning: 'Thiêu Đốt', bloom: 'Nở Rộ',
  quicken: 'Sinh Trưởng', swirl: 'Khuếch Tán', crystallize: 'Kết Tinh',
};

export function elementOf(s: GameState, uid: number): Element | undefined {
  const card = s.cards[uid];
  const change = card.elementOverride;
  return change && (change.untilTurn === null || change.untilTurn >= s.turn) ? change.element : defOf(s, uid).element;
}

export function elementMarkOf(s: GameState, uid: number): Element | undefined {
  const mark = s.cards[uid].elementMark;
  if (mark) return mark;
  for (const source of Object.values(s.cards)) {
    if (!source.faceUp || !['mmz', 'emz', 'stz', 'field'].includes(source.zone) || isNegated(s, source.uid)) continue;
    const aura = defOf(s, source.uid).effects.find(e => e.suppliesElementMark && e.target?.filter);
    if (aura?.target?.filter && matches(s, source.controller, uid, aura.target.filter, source.uid)) return aura.suppliesElementMark;
  }
  return undefined;
}

function reactionFor(incoming: Element, old: Element): ElementReaction | undefined {
  if (incoming === 'anemo') return 'swirl';
  if (incoming === 'geo') return 'crystallize';
  if (old === 'anemo') return 'swirl';
  if (old === 'geo') return 'crystallize';
  return reactions[incoming]?.[old] ?? reactions[old]?.[incoming];
}

export function announceVaporize(s: GameState, source: number): GameEvent[] {
  return resolveReaction(s, source, source, 'vaporize', 'hydro', 'pyro');
}

/** Mỗi quái giữ một Dấu. Một phản ứng dựa trên Dấu đã có và tiêu thụ Dấu thật. */
export function applyElement(s: GameState, source: number, uid: number, element?: Element, keepMark?: true,
  force?: ElementReaction): GameEvent[] {
  const target = s.cards[uid];
  if (!target || (target.zone !== 'mmz' && target.zone !== 'emz')) return [];
  const incoming = element ?? elementOf(s, source);
  if (!incoming || isUnaffected(s, uid, source)) return [];
  if (target.controller !== s.cards[source].controller && hasStatic(s, source, 'cannotApplyElementMark')) return [];
  const old = elementMarkOf(s, uid);
  if (!old || (!force && old === incoming)) {
    if (!keepMark && !old) target.elementMark = incoming;
    return [];
  }
  const reaction = force ?? reactionFor(incoming, old);
  if (!keepMark && !(reaction === 'freeze' && old === 'hydro' && hasStatic(s, source, 'freezeKeepsHydroMark')))
    delete target.elementMark;
  return reaction ? resolveReaction(s, source, uid, reaction, old, incoming) : [];
}

function resolveReaction(s: GameState, source: number, uid: number, reaction: ElementReaction, old: Element, incoming: Element): GameEvent[] {
  const actor = s.cards[source];
  const target = s.cards[uid];
  const player = actor.controller;
  const events: GameEvent[] = [{ type: 'elementReacted', player, card: source, source, reaction }];
  const onTarget = (action: ActionDef) => runAction(s, { source, controller: player, targets: [uid], targetSeqs: [target.moveSeq] }, action);
  const isCurrentAttack = s.attack?.attacker === source && s.attack.target === uid;
  s.log.push(reactionName[reaction] + ' kích hoạt.');
  switch (reaction) {
    case 'vaporize':
      if (isCurrentAttack) s.attack!.vaporized = true;
      break;
    case 'overload':
      if (isCurrentAttack && s.damageStep !== 'afterCalc' && s.damageStep !== 'end') s.attack!.overloaded = { uid, seq: target.moveSeq };
      else events.push(...onTarget({ type: 'destroy' }));
      break;
    case 'melt':
      events.push(...onTarget({ type: 'changeStat', stat: 'atk', amount: -1000, duration: 'turn' }));
      break;
    case 'superconduct':
      events.push(...onTarget({ type: 'setStat', stat: 'def', amount: 0, duration: 'turn' }));
      break;
    case 'freeze': {
      const untilTurn = s.turn + (target.controller === s.turnPlayer ? 2 : 1);
      (target.grants ??= []).push({ k: 'cannotAttack', untilTurn }, { k: 'cannotChangePosition', untilTurn });
      break;
    }
    case 'electro-charged':
      events.push(...onTarget({ type: 'damage', side: player === target.controller ? 'self' : 'opponent', amount: 500 }));
      break;
    case 'burning': {
      const player = s.players[target.controller];
      (player.burningEnds ??= []).push(s.turn + Number(s.phase === 'end'));
      break;
    }
    case 'bloom':
      events.push(...onTarget({ type: 'summonToken', side: player === target.controller ? 'self' : 'opponent',
        token: { id: 'token-hat-thao', name: 'Hạt Thảo', level: 1, atk: 0, def: 0, leavesFieldDamage: 500 } }));
      break;
    case 'quicken':
      events.push(...onTarget({ type: 'draw', amount: 1 }));
      break;
    case 'swirl': {
      const spread = old === 'anemo' ? incoming : old;
      for (const other of monstersOf(s, (1 - player) as PlayerId)) {
        if (other !== uid && !isUnaffected(s, other, source)) s.cards[other].elementMark = spread;
      }
      break;
    }
    case 'crystallize':
      break;
  }
  if (reaction === 'crystallize' || monstersOf(s, player).some(u => hasStatic(s, u, 'alsoCrystallize'))) {
    if (reaction !== 'crystallize') events.push({ type: 'elementReacted', player, card: source, source, reaction: 'crystallize' });
    events.push(...onTarget({ type: 'heal', amount: 500 }));
    if (actor.zone === 'mmz' || actor.zone === 'emz') actor.destructionShield = true;
  }
  return events;
}

export function applyEndPhaseBurns(s: GameState): void {
  for (const p of [0, 1] as const) {
    const player = s.players[p];
    if (!player.burningEnds?.length) continue;
    const count = player.burningEnds.filter(first => first <= s.turn).length;
    if (count && !effectLpFrozen(s, p)) {
      setPlayerLp(s, p, Math.max(0, player.lp - count * 300));
      s.log.push(`Người chơi ${p + 1} mất ${count * 300} LP do Thiêu Đốt.`);
    }
    player.burningEnds = player.burningEnds.filter(first => first >= s.turn);
  }
}
