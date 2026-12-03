import type { ActionDef } from '../cards/schema';
import type { GameEvent, GameState, PlayerId } from './types';
import { PENDULUM_ZONES } from './pendulum';
import { moveCard, openMmz } from './zones';
import { runAction } from './effects/actions';
import { defOf } from './effects/filter';
import { canSpecialSummon, registerSpecialSummon } from './summonLimits';

/** Luật Mèo của Meme Duel: trở về với cùng thế và tính như vừa được Triệu hồi Đặc biệt. */
export function banishForReturn(s: GameState, uid: number, p: PlayerId, at: ActionDef['returnAt'],
  reward?: NonNullable<import('./types').CardInst['temporaryBanish']>['reward'], allowSpellTrap = false): GameEvent[] {
  const card = s.cards[uid];
  const { controller, position, faceUp, zone } = card;
  if (zone !== 'mmz' && zone !== 'emz' && !(allowSpellTrap && (zone === 'stz' || zone === 'field'))) return [];
  const host = card.equippedTo === null ? undefined : s.cards[card.equippedTo];
  const spellTrap = zone === 'stz' || zone === 'field' ? {
    zone, slot: s.players[controller].stz.indexOf(uid), setTurn: card.setTurn, host: host && { uid: host.uid, seq: host.moveSeq },
  } as const : undefined;
  const events = [...moveCard(s, uid, 'banished', { faceUp: true }),
    { type: 'banished' as const, player: controller, card: uid, from: zone }];
  if (s.cards[uid]) {
    const due = at === 'nextStandbyOpponent'
      ? { phase: 'standby' as const, turn: s.turn + (s.turnPlayer === p ? 1 : 2) }
      : { phase: 'end' as const, turn: s.turn };
    card.temporaryBanish = { ...due, controller, position, faceUp, reward, ...(spellTrap && { spellTrap }) };
  }
  return events;
}

export function returnBanished(s: GameState, uid: number): GameEvent[] {
  const card = s.cards[uid];
  const returning = card?.temporaryBanish;
  if (!returning || card.zone !== 'banished') return [];
  const { controller, position, faceUp, reward, spellTrap } = returning;
  if (spellTrap) {
    const pl = s.players[controller];
    const scaleOnly = !spellTrap.host && defOf(s, uid).pendulum;
    const alternate = scaleOnly ? PENDULUM_ZONES.find(slot => pl.stz[slot] === null) : pl.stz.indexOf(null);
    const index = pl.stz[spellTrap.slot] === null ? spellTrap.slot : alternate;
    const host = spellTrap.host && s.cards[spellTrap.host.uid];
    if ((spellTrap.zone === 'field' ? pl.field !== null : index === undefined || index < 0)
      || (spellTrap.host && (!host?.faceUp || host.moveSeq !== spellTrap.host.seq))) return moveCard(s, uid, 'gy');
    const events = moveCard(s, uid, spellTrap.zone, { index, controller, faceUp });
    if (host) s.cards[uid].equippedTo = host.uid;
    if (!faceUp && spellTrap.setTurn !== undefined) s.cards[uid].setTurn = spellTrap.setTurn;
    return [...events, { type: 'returnedFromBanish', card: uid, player: controller, from: 'banished' }];
  }
  const index = openMmz(s, controller)[0];
  const def = defOf(s, uid);
  if (index === undefined || !canSpecialSummon(s, controller, def, 'effect', 'banished')) return moveCard(s, uid, 'gy');
  const events = moveCard(s, uid, 'mmz', { index, controller, position, faceUp });
  card.summonedTurn = s.turn;
  registerSpecialSummon(s, controller, [{ uid, method: 'effect', from: 'banished' }]);
  const base = { card: uid, player: controller, from: 'banished' as const };
  events.push({ ...base, type: 'returnedFromBanish' }, { ...base, type: 'summoned' }, { ...base, type: 'specialSummoned' });
  if (reward) events.push(...runAction(s, { source: reward.source, controller: reward.controller, targets: [], targetSeqs: [] }, reward.action));
  return events;
}

export function returnDueBanished(s: GameState, phase: 'end' | 'standby'): GameEvent[] {
  const due = Object.values(s.cards).filter(c => c.temporaryBanish?.phase === phase && c.temporaryBanish.turn === s.turn);
  return due.flatMap(c => returnBanished(s, c.uid));
}
