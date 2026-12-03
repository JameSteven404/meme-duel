import { defOf, hasTag } from './effects/filter';
import { canSpecialSummon } from './summonLimits';
import type { GameEvent, GameState, PlayerId } from './types';
import { moveCard, openMmz } from './zones';

export function equippedStand(s: GameState, host: number): number | undefined {
  return Object.values(s.cards).find(card => card.faceUp && card.zone === 'stz' && card.equippedTo === host
    && hasTag(s, card.uid, 'stand'))?.uid;
}

export function canEquipStand(s: GameState, player: PlayerId, stand: number, host: number): boolean {
  const equip = s.cards[stand], target = s.cards[host];
  return !!equip && equip.controller === player && ['hand', 'mmz', 'emz'].includes(equip.zone) && hasTag(s, stand, 'stand')
    && !!target?.faceUp && target.controller === player && (target.zone === 'mmz' || target.zone === 'emz')
    && hasTag(s, host, 'nguoi-dung') && equippedStand(s, host) === undefined
    && s.players[player].stz.includes(null);
}

export function canUseStandProcedure(s: GameState, uid: number, procedure: 'equip' | 'unequip'): boolean {
  const card = s.cards[uid];
  if (card.standProcedureTurn === s.turn) return false;
  if (procedure === 'equip') return s.players[card.controller].stz.includes(null)
    && (card.zone !== 'hand' || s.players[card.controller].standFromHandTurn !== s.turn);
  return card.equippedTo !== null && openMmz(s, card.controller).length > 0
    && canSpecialSummon(s, card.controller, defOf(s, uid), 'effect', 'stz');
}

export function equipStand(s: GameState, player: PlayerId, stand: number, host: number): GameEvent[] {
  const events = moveCard(s, stand, 'stz', { faceUp: true, controller: player });
  s.cards[stand].equippedTo = host;
  s.log.push(defOf(s, stand).name + ' trang bị cho ' + defOf(s, host).name + '.');
  return events;
}
