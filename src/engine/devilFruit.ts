import { defOf, hasTag } from './effects/filter';
import type { GameState } from './types';

export function afraidOfWater(s: GameState, uid: number): boolean {
  const attack = s.attack;
  const card = s.cards[uid];
  if (!s.damageStep || !attack || !card || card.ignoresWaterTurn === s.turn) return false;
  const rival = attack.attacker === uid ? attack.target : attack.target === uid ? attack.attacker : null;
  if (rival === null || !s.cards[rival]) return false;
  const attribute = defOf(s, rival).attribute?.toLowerCase();
  return (attribute === 'water' || attribute === 'nuoc' || attribute === 'nước')
    && Object.values(s.cards).some(equip => equip.zone === 'stz' && equip.faceUp && equip.equippedTo === uid
      && hasTag(s, equip.uid, 'trai-ac-quy'));
}

export function fruitSuppressed(s: GameState, uid: number): boolean {
  const card = s.cards[uid];
  return card.zone === 'stz' && card.equippedTo !== null && hasTag(s, uid, 'trai-ac-quy') && afraidOfWater(s, card.equippedTo);
}
