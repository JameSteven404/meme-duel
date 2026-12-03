import type { MaterialRestriction, MaterialUse } from '../cards/schema';
import { defOf } from './effects/filter';
import type { GameState } from './types';

export function canUseMaterial(s: GameState, uid: number, use: MaterialUse): boolean {
  const card = s.cards[uid];
  if ((card.materialLocks?.[use] ?? -1) >= s.turn || card.controlUntil?.materialUses?.includes(use)) return false;
  const def = defOf(s, uid);
  return use === 'tribute' ? !def.cannotBeTributed : !def.cannotBeMaterial?.includes(use);
}

export function restrictMaterials(s: GameState, uid: number, restriction: MaterialRestriction): void {
  const locked = (s.cards[uid].materialLocks ??= {});
  const until = s.turn + (restriction.throughNextTurn ? 1 : 0);
  for (const use of restriction.use) locked[use] = Math.max(locked[use] ?? -1, until);
}
