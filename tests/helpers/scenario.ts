import type { CardDef } from '../../src/cards/schema';
import { emptyGame, newCard } from '../../src/engine/setup';
import type { GameState, Phase, PlayerId, Zone } from '../../src/engine/types';
import { CARDS } from '../fixtures/cards';

/** overlay: id các nguyên liệu Xyz nằm dưới quái này. */
export interface MonsterSpec { id: string; pos?: 'atk' | 'def'; faceDown?: boolean; summonedTurn?: number; overlay?: string[] }

export interface SideSpec {
  lp?: number; deck?: string[]; hand?: string[];
  mmz?: (MonsterSpec | null)[];
  /** emz[i] là Extra Monster Zone i (dùng chung hai bên); null để trống. */
  emz?: (MonsterSpec | null)[];
  /** Lá Pendulum (quái) chỉ được đặt ngửa ở ô 0/4 (Vùng Pendulum). */
  stz?: ({ id: string; set?: boolean; setTurn?: number } | null)[];
  field?: string; gy?: string[]; extra?: string[];
  /** Quái Pendulum ngửa trong Extra Deck, thêm sau `extra`. */
  extraFaceUp?: string[];
}

/** Dựng state trực tiếp, bỏ qua kiểm tra bộ bài. deck[0] là đỉnh bộ. db mặc định là bộ lá test. */
export function scenario(spec: { db?: CardDef[]; turn?: number; turnPlayer?: PlayerId; phase?: Phase; p0?: SideSpec; p1?: SideSpec }): GameState {
  const s = emptyGame(Object.fromEntries((spec.db ?? CARDS).map(c => [c.id, c])), 1);
  s.turn = spec.turn ?? 1;
  s.turnPlayer = spec.turnPlayer ?? 0;
  s.phase = spec.phase ?? 'main1';
  for (const p of [0, 1] as const) {
    const side = (p === 0 ? spec.p0 : spec.p1) ?? {};
    const pl = s.players[p];
    const mk = (id: string, zone: Zone, faceUp: boolean) => {
      if (!s.db[id]) throw new Error(`scenario: không có lá "${id}"`);
      return newCard(s, id, p, zone, faceUp);
    };
    pl.lp = side.lp ?? 8000;
    for (const z of ['deck', 'hand', 'gy', 'extra'] as const)
      pl[z] = (side[z] ?? []).map(id => mk(id, z, z !== 'deck' && z !== 'extra'));
    pl.extra.push(...(side.extraFaceUp ?? []).map(id => mk(id, 'extra', true)));
    const monster = (m: MonsterSpec, zone: 'mmz' | 'emz') => {
      const u = mk(m.id, zone, !m.faceDown);
      Object.assign(s.cards[u], { position: m.pos ?? (m.faceDown ? 'def' : 'atk'), summonedTurn: m.summonedTurn ?? null });
      s.cards[u].overlay = (m.overlay ?? []).map(id => mk(id, 'overlay', true));
      return u;
    };
    (side.mmz ?? []).forEach((m, i) => { if (m) pl.mmz[i] = monster(m, 'mmz'); });
    (side.emz ?? []).forEach((m, i) => { if (m) s.emz[i] = monster(m, 'emz'); });
    (side.stz ?? []).forEach((t, i) => {
      if (!t) return;
      const d = s.db[t.id];
      if (d?.kind === 'monster' && !(d.pendulum && !t.set && (i === 0 || i === 4)))
        throw new Error(`scenario: quái "${t.id}" chỉ vào ô Phép/Bẫy khi là Pendulum ngửa ở ô 0/4`);
      const u = mk(t.id, 'stz', !t.set);
      s.cards[u].setTurn = t.setTurn ?? null;
      pl.stz[i] = u;
    });
    if (side.field) pl.field = mk(side.field, 'field', true);
  }
  return s;
}

export function uid(s: GameState, p: PlayerId, zone: Exclude<Zone, 'overlay'>, index = 0): number {
  const v = zone === 'field' ? s.players[p].field : zone === 'emz' ? s.emz[index] : s.players[p][zone][index];
  if (v == null) throw new Error(`uid: ${zone}[${index}] của người chơi ${p} trống`);
  return v;
}
