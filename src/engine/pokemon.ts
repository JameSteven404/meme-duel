import { defOf } from './effects/filter';
import type { GameState } from './types';

const names = new Map([['lua', 'fire'], ['dat', 'earth'], ['nuoc', 'water'], ['gio', 'wind'], ['anh-sang', 'light']]);
const advantage = new Map([
  ['fire', ['earth']], ['earth', ['water']], ['water', ['fire']], ['light', ['water', 'wind']],
]);

export function pokemonHasAdvantage(s: GameState, uid: number, other: number): boolean {
  if (!s.cards[uid] || !s.cards[other]) return false;
  const own = defOf(s, uid).attribute ?? '';
  const rival = defOf(s, other).attribute ?? '';
  return advantage.get(names.get(own) ?? own)?.includes(names.get(rival) ?? rival) ?? false;
}
