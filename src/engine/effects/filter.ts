import type { CardDef, Filter } from '../../cards/schema';
import type { GameState, PlayerId } from '../types';

export const defOf = (s: GameState, uid: number): CardDef => s.cards[uid].tokenDef ?? s.db[s.cards[uid].defId];

/** Lá có khớp filter không, nhìn từ phía viewer ("self" = viewer). Không xét luật chọn mục tiêu. */
export function matches(s: GameState, viewer: PlayerId, uid: number, f: Filter, sourceUid?: number): boolean {
  const c = s.cards[uid];
  if (!c) return false;
  const d = defOf(s, uid);
  if (f.side === 'self' && c.controller !== viewer) return false;
  if (f.side === 'opponent' && c.controller === viewer) return false;
  if (f.zone !== undefined && !(Array.isArray(f.zone) ? f.zone : [f.zone]).includes(c.zone)) return false;
  if (f.kind !== undefined && d.kind !== f.kind) return false;
  if (f.tag !== undefined && !d.tags.includes(f.tag)) return false;
  if (f.id !== undefined && d.id !== f.id) return false;
  if (f.attribute !== undefined && d.attribute !== f.attribute) return false;
  if (f.race !== undefined && d.race !== f.race) return false;
  if (f.levelMin !== undefined && !(d.level !== undefined && d.level >= f.levelMin)) return false;
  if (f.levelMax !== undefined && !(d.level !== undefined && d.level <= f.levelMax)) return false;
  // shortcut: atkMin/atkMax so với ATK gốc; đổi sang currentAtk khi có Task 9.
  if (f.atkMin !== undefined && !(d.atk !== undefined && d.atk >= f.atkMin)) return false;
  if (f.atkMax !== undefined && !(d.atk !== undefined && d.atk <= f.atkMax)) return false;
  if (f.faceUp !== undefined && c.faceUp !== f.faceUp) return false;
  if (f.position !== undefined && c.position !== f.position) return false;
  if (f.self && uid !== sourceUid) return false;
  if (f.notSelf && uid === sourceUid) return false;
  return true;
}

/** Lá đang bị vô hiệu hiệu ứng? negatedUntilTurn là lượt cuối còn hiệu lực. Task 9 hasStatic dùng chung hàm này. */
export const isNegated = (s: GameState, uid: number): boolean => {
  const n = s.cards[uid].negatedUntilTurn;
  return n !== null && n >= s.turn;
};

// shortcut: chỉ xét static của chính lá; Task 9 thay bằng hasStatic (gồm static được trao và bị vô hiệu).
const untargetable = (s: GameState, uid: number): boolean => {
  const c = s.cards[uid];
  return c.faceUp && !isNegated(s, uid) && (c.zone === 'mmz' || c.zone === 'stz' || c.zone === 'field')
    && defOf(s, uid).effects.some(e => e.static?.includes('cannotBeTargetedByOpponent'));
};

/** Các lá viewer có thể chọn làm mục tiêu: khớp filter, trừ lá đối thủ không cho chọn. Thứ tự theo uid. */
export function candidates(s: GameState, viewer: PlayerId, f: Filter, sourceUid?: number): number[] {
  return Object.values(s.cards)
    .filter(c => matches(s, viewer, c.uid, f, sourceUid) && !(c.controller !== viewer && untargetable(s, c.uid)))
    .map(c => c.uid);
}
