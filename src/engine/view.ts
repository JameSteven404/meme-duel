import { hostOf } from './overlay';
import type { CardInst, GameState, PlayerId } from './types';

export interface HiddenCard { uid: number; hidden: true }
export type PlayerView = Omit<GameState, 'db' | 'rng' | 'seed' | 'cards'> & { cards: Record<number, CardInst | HiddenCard>; choiceCards?: Record<number, string> };

/** Góc nhìn của p: ẩn bộ bài cả hai bên, tay và lá úp của đối thủ. Bỏ cả seed vì seed tái tạo được thứ tự bộ. */
export function viewFor(s: GameState, p: PlayerId): PlayerView {
  const { db: _db, rng: _rng, seed: _seed, cards, ...rest } = s;
  const out: PlayerView = { ...structuredClone(rest), cards: {} };
  if (out.prompt && out.prompt.player !== p && (out.prompt.context as { deckOrder?: true } | undefined)?.deckOrder)
    out.prompt.options = [];
  for (const c of Object.values(cards)) {
    // Extra Deck đối thủ: lá úp chỉ lộ số lá; quái Pendulum ngửa trong Extra ai cũng thấy (nhánh !c.faceUp).
    // Nguyên liệu Xyz ngửa, lộ cho cả hai bên khi quái giữ nó ngửa; quái đối thủ úp thì nguyên liệu cũng ẩn.
    const host = c.zone === 'overlay' ? cards[hostOf(s, c.uid) ?? -1] : undefined;
    const hidden = c.zone === 'deck' || (c.controller !== p && (c.zone === 'hand' || !c.faceUp))
      || (host !== undefined && host.controller !== p && !host.faceUp);
    out.cards[c.uid] = hidden ? { uid: c.uid, hidden: true } : structuredClone(c);
  }
  // Chỉ người đang tìm trong bộ của mình được xem tên các lựa chọn, không lộ thứ tự bộ.
  if (s.prompt?.player === p && s.prompt.kind === 'target') {
    for (const uid of s.prompt.options) {
      const c = cards[uid];
      if (c?.zone === 'deck' && c.owner === p) (out.choiceCards ??= {})[uid] = c.defId;
    }
  }
  // Sắp uid trong bộ để không lộ thứ tự bộ (uid của lá từng lộ mặt vẫn nhận ra được).
  for (const pl of out.players) pl.deck.sort((a, b) => a - b);
  return out;
}
