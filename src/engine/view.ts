import { hostOf } from './overlay';
import type { CardInst, GameState, PlayerId } from './types';

export interface HiddenCard { uid: number; hidden: true }
export type PlayerView = Omit<GameState, 'db' | 'rng' | 'seed' | 'cards'> & { cards: Record<number, CardInst | HiddenCard> };

/** Góc nhìn của p: ẩn bộ bài cả hai bên, tay và lá úp của đối thủ. Bỏ cả seed vì seed tái tạo được thứ tự bộ. */
export function viewFor(s: GameState, p: PlayerId): PlayerView {
  const { db: _db, rng: _rng, seed: _seed, cards, ...rest } = structuredClone(s);
  const out: PlayerView = { ...rest, cards: {} };
  for (const c of Object.values(cards)) {
    // Extra Deck đối thủ (úp mặt) chỉ lộ số lá. Kế hoạch 4: quái Pendulum ngửa trong Extra lộ qua chính nhánh !c.faceUp này.
    // Nguyên liệu Xyz ngửa, lộ cho cả hai bên khi quái giữ nó ngửa; quái đối thủ úp thì nguyên liệu cũng ẩn.
    const host = c.zone === 'overlay' ? cards[hostOf(s, c.uid) ?? -1] : undefined;
    const hidden = c.zone === 'deck' || (c.controller !== p && (c.zone === 'hand' || !c.faceUp))
      || (host !== undefined && host.controller !== p && !host.faceUp);
    out.cards[c.uid] = hidden ? { uid: c.uid, hidden: true } : c;
  }
  // Sắp uid trong bộ để không lộ thứ tự bộ (uid của lá từng lộ mặt vẫn nhận ra được).
  for (const pl of out.players) pl.deck.sort((a, b) => a - b);
  return out;
}
