/*
 * Hệ toạ độ mũi tên Link: một lưới 3x5 nhìn từ phía P0.
 * Hàng 0 là MMZ của P1, hàng 1 là EMZ (EMZ 0 ở cột 1, EMZ 1 ở cột 3), hàng 2 là MMZ của P0.
 * MMZ i của P0 ở cột i; MMZ i của P1 ở cột 4 - i.
 * Mũi tên nhìn từ phía người điều khiển lá: lá của P0 có `top` = hàng - 1; lá của P1 lật cả hàng lẫn cột.
 * Ô ngoài lưới, hoặc ô hàng 1 ở cột 0/2/4, không phải là ô.
 */
import type { LinkArrow } from '../cards/schema';
import { hasStatic } from './continuous';
import { defOf } from './effects/filter';
import type { GameState, PlayerId } from './types';
import { openMmz } from './zones';

export type Cell = { row: number; col: number };

const DELTA: Record<LinkArrow, [number, number]> = {
  topLeft: [-1, -1], top: [-1, 0], topRight: [-1, 1], left: [0, -1],
  right: [0, 1], bottomLeft: [1, -1], bottom: [1, 0], bottomRight: [1, 1],
};
const mmzRow = (p: PlayerId) => (p === 0 ? 2 : 0);
const mmzCol = (p: PlayerId, i: number) => (p === 0 ? i : 4 - i);
const isCell = ({ row, col }: Cell) => row >= 0 && row <= 2 && col >= 0 && col <= 4 && (row !== 1 || col === 1 || col === 3);

/** Ô của lá trong MMZ/EMZ; null nếu lá không ở đó. */
export function cellOf(s: GameState, uid: number): Cell | null {
  const c = s.cards[uid];
  if (!c) return null;
  if (c.zone === 'emz') return { row: 1, col: s.emz.indexOf(uid) === 0 ? 1 : 3 };
  if (c.zone === 'mmz') return { row: mmzRow(c.controller), col: mmzCol(c.controller, s.players[c.controller].mmz.indexOf(uid)) };
  return null;
}

/** Các ô (kể cả ngoài lưới) mà mũi tên `arrows` của lá uid hướng tới, đã đổi sang toạ độ P0. */
function arrowTargets(s: GameState, uid: number, arrows: LinkArrow[]): Cell[] {
  const at = cellOf(s, uid);
  if (!at) return [];
  return arrowCells(at, s.cards[uid].controller, arrows);
}

export function arrowCells(at: Cell, controller: PlayerId, arrows: LinkArrow[]): Cell[] {
  const k = controller === 0 ? 1 : -1;
  return arrows.map(a => ({ row: at.row + k * DELTA[a][0], col: at.col + k * DELTA[a][1] }));
}

/** Các ô mà mũi tên của quái Link ngửa trên sân trỏ tới; lá khác trả về []. */
export function pointedCells(s: GameState, uid: number): Cell[] {
  const def = defOf(s, uid);
  if (def.monsterType !== 'link' || !s.cards[uid].faceUp) return [];
  return arrowTargets(s, uid, def.linkArrows ?? []).filter(isCell);
}

const fieldMonsters = (s: GameState): number[] =>
  [...s.players[0].mmz, ...s.players[1].mmz, ...s.emz].filter((u): u is number => u !== null);
const same = (a: Cell | null, b: Cell) => !!a && a.row === b.row && a.col === b.col;

/** Chỉ số MMZ của p được ít nhất một quái Link (của bất kỳ ai, không nằm trong `gone`) trỏ tới. */
export function linkedMmz(s: GameState, p: PlayerId, gone: number[] = []): number[] {
  const cells = fieldMonsters(s).filter(u => !gone.includes(u)).flatMap(u => pointedCells(s, u));
  return [0, 1, 2, 3, 4].filter(i => cells.some(c => same(c, { row: mmzRow(p), col: mmzCol(p, i) })));
}

/**
 * Mã ô (zoneCode) cho quái từ Extra Deck, tính như các lá `gone` đã rời sân. Ô bị khoá luôn bị bỏ.
 * arrowsOnly (Link, Pendulum từ Extra Deck): chỉ MMZ được trỏ tới; EMZ trống nếu p chưa giữ EMZ.
 */
export function extraZones(s: GameState, p: PlayerId, opts: { gone?: number[]; arrowsOnly: boolean }): number[] {
  const gone = opts.gone ?? [];
  const linked = opts.arrowsOnly ? linkedMmz(s, p, gone) : null;
  const out = openMmz(s, p, gone).filter(i => !linked || linked.includes(i));
  const free = (u: number | null) => u === null || gone.includes(u);
  if (!s.emz.some(u => !free(u) && s.cards[u!].controller === p)) s.emz.forEach((u, i) => { if (free(u)) out.push(5 + i); });
  return out;
}

/** Quái nằm ở ô mà một quái Link trỏ tới. */
export const isLinked = (s: GameState, uid: number): boolean =>
  fieldMonsters(s).some(u => pointedCells(s, u).some(c => same(cellOf(s, uid), c)));

/** Hai quái Link trỏ vào nhau. */
export const coLinked = (s: GameState, a: number, b: number): boolean =>
  pointedCells(s, a).some(c => same(cellOf(s, b), c)) && pointedCells(s, b).some(c => same(cellOf(s, a), c));

/** Chỉ số MMZ của p bị khoá bởi lockOppZonesInArrowColumns của quái đối thủ (cột mũi tên trái/phải, kể cả khi hàng EMZ ở đó không phải ô). */
export function lockedMmz(s: GameState, p: PlayerId): number[] {
  const cols = fieldMonsters(s)
    .filter(u => s.cards[u].controller !== p && hasStatic(s, u, 'lockOppZonesInArrowColumns'))
    .flatMap(u => arrowTargets(s, u, (defOf(s, u).linkArrows ?? []).filter(a => a === 'left' || a === 'right')).map(c => c.col));
  return [0, 1, 2, 3, 4].filter(i => cols.includes(mmzCol(p, i)));
}
