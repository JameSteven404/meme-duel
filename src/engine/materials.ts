import type { MaterialRestriction, MaterialUse } from '../cards/schema';
import { evalCondition } from './effects/condition';
import { defOf, matches } from './effects/filter';
import type { GameState } from './types';

export function canUseMaterial(s: GameState, uid: number, use: MaterialUse, host?: number): boolean {
  const card = s.cards[uid];
  if ((card.materialLocks?.[use] ?? -1) >= s.turn || card.controlUntil?.materialUses?.includes(use)) return false;
  const def = defOf(s, uid);
  const onlyFor = def.opponentFieldMaterialOnlyFor;
  if (onlyFor && card.owner !== card.controller && ['mmz', 'emz'].includes(card.zone)
    && (host === undefined || use === 'tribute' || !matches(s, s.cards[host].controller, host, onlyFor, uid))) return false;
  if (use === 'link' && def.canLinkWhen && !evalCondition(s, card.controller, def.canLinkWhen, uid)) return false;
  return use === 'tribute' ? !def.cannotBeTributed : !def.cannotBeMaterial?.includes(use);
}

export function restrictMaterials(s: GameState, uid: number, restriction: MaterialRestriction): void {
  const locked = (s.cards[uid].materialLocks ??= {});
  const until = s.turn + (restriction.throughNextTurn ? 1 : 0);
  for (const use of restriction.use) locked[use] = Math.max(locked[use] ?? -1, until);
}
