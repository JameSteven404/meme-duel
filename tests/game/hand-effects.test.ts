import cards from '../../docs/balance/effects-expansion/hand-effects.json';
import type { CardDef } from '../../src/cards/schema';
import { validateCard } from '../../src/cards/validate';
import { currentAtk } from '../../src/engine/continuous';
import { hasTag } from '../../src/engine/effects/filter';
import { legalActions } from '../../src/engine/legal';
import { viewFor } from '../../src/engine/view';
import { CARD_DB } from '../../src/game/decks';
import { scenario, uid } from '../helpers/scenario';
import { act, activate, next, passAll, pick } from '../rules/_util';

const repeat: CardDef = {
  id: 'kiem-thu-them-hai', name: 'Thêm hai lần thử', kind: 'spell', subtype: 'normal', tags: [],
  effects: [{ type: 'activate', actions: [{ type: 'draw', amount: 1 }, { type: 'draw', amount: 1 }] }],
};
const library = [...Object.values(CARD_DB), repeat];

test('FBI xác định đúng lá thứ hai từ bộ lên tay, loại bỏ úp rồi trả lại ở End Phase', () => {
  let s = scenario({ db: library, turn: 2,
    p0: { hand: [repeat.id], deck: ['vo-tri', 'thang-ban-than'] },
    p1: { stz: [{ id: 'mo-cua-fbi-day', set: true, setTurn: 1 }] },
  });
  const first = uid(s, 0, 'deck'), second = uid(s, 0, 'deck', 1), trap = uid(s, 1, 'stz');
  s = passAll(activate(s, 0, uid(s, 0, 'hand')), 1);
  expect(s.prompt).toMatchObject({ kind: 'priority', player: 1 });
  s = passAll(activate(s, 1, trap));
  expect(s.cards[first].zone).toBe('hand');
  expect(s.cards[second]).toMatchObject({ zone: 'banished', faceUp: false });
  s = passAll(act(s, 0, { type: 'nextPhase', to: 'end' }));
  expect(s.cards[second].zone).toBe('hand');
});

test('Chết Xã Hội khóa mọi bản cùng tên, kể cả bản vừa bốc', () => {
  let s = scenario({ db: library, turn: 2,
    p0: { hand: ['chet-xa-hoi'] },
    p1: { hand: [repeat.id], deck: [repeat.id, 'vo-tri', 'vo-tri'] },
  });
  const locked = uid(s, 1, 'hand'), nextCopy = uid(s, 1, 'deck');
  s = passAll(activate(s, 0, uid(s, 0, 'hand')));
  expect(s.prompt).toMatchObject({ kind: 'target', player: 0, options: [locked] });
  s = passAll(pick(s, 0, locked));
  s = passAll(act(s, 0, { type: 'nextPhase', to: 'end' }));
  for(let i=0;i<3;i++) s = passAll(next(s));
  expect(s.cards[nextCopy].zone).toBe('hand');
  expect(legalActions(s, 1).some(a => a.type === 'activate' && [locked, nextCopy].includes(a.uid))).toBe(false);
});

test('hai lá liên kết nằm trong kho chơi và vẫn được tính là Tổng Tài trong luật', () => {
  const state = scenario({ db: library, p0: { hand: ['cocogoat-tang-ca','skin-dao-gia-bang-mot-can-nha'] } });
  expect(CARD_DB['cocogoat-tang-ca']).toBeDefined();
  expect(CARD_DB['skin-dao-gia-bang-mot-can-nha']).toBeDefined();
  expect(hasTag(state, uid(state, 0, 'hand'), 'tong-tai')).toBe(true);
});

test('lá chọn kín hỏi hai người và chỉ bốc khi cùng chọn', () => {
  const trap = 'ban-co-thay-sangtraan-dep-trai-than-thien';
  const setup = scenario({ db: library, turn: 2,
    p0: { stz: [{ id: trap, set: true, setTurn: 1 }], deck: ['vo-tri', 'thang-ban-than'] },
  });
  const first = passAll(activate(setup, 0, uid(setup, 0, 'stz')));
  expect(first.prompt).toMatchObject({ kind: 'mode', player: 0 });
  const second = passAll(pick(first, 0, 1));
  expect(second.prompt).toMatchObject({ kind: 'mode', player: 1 });
  expect(viewFor(second, 1)).not.toHaveProperty('secretPair');
  expect(passAll(pick(second, 1, 0)).players[0].hand).toHaveLength(0);
  expect(passAll(pick(second, 1, 1)).players[0].hand).toHaveLength(2);
});

test('mọi lá từ đợt tay bài và chỉ số nạp đúng định nghĩa', () => {
  expect(cards.length).toBeGreaterThan(0);
  for (const card of cards) {
    const result = validateCard(card);
    expect(result.ok, result.ok ? card.id : card.id + ': ' + result.errors.join(', ')).toBe(true);
    if (result.ok) expect(CARD_DB[card.id]).toEqual(result.card);
  }
});
