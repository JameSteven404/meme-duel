import cards from '../../docs/balance/effects-expansion/card-identity.json';
import type { CardDef } from '../../src/cards/schema';
import { validateCard } from '../../src/cards/validate';
import { currentAtk } from '../../src/engine/continuous';
import { defOf, hasName, isNegated } from '../../src/engine/effects/filter';
import { moveCard } from '../../src/engine/zones';
import { CARD_DB_ALL as CARD_DB } from '../../src/game/decks';
import { scenario, uid } from '../helpers/scenario';
import { act, activate, next, passAll, pick } from '../rules/_util';

const donor: CardDef = {
  id: 'kiem-thu-sao-chep', name: 'Quái mẫu', kind: 'monster', monsterType: 'effect',
  level: 4, atk: 1234, def: 567, tags: [], attribute: 'fire', race: 'Mẫu',
  effects: [{ type: 'ignition', actions: [{ type: 'damage', amount: 300, side: 'opponent' }] }],
};
const library = [...Object.values(CARD_DB), donor];

test('Ditto dùng tên, ATK và hiệu ứng đã sao chép, rồi trở về khi hết lượt', () => {
  let s = scenario({ db: library, turn: 2, p0: { mmz: [{ id: 'ditto-bien-hinh' }] },
    p1: { mmz: [{ id: donor.id }], deck: ['vo-tri'] } });
  const ditto = uid(s, 0, 'mmz'), sample = uid(s, 1, 'mmz');
  s = passAll(pick(activate(s, 0, ditto), 0, sample));
  expect(hasName(s, ditto, donor.id)).toBe(true);
  expect(hasName(s, ditto, 'ditto-bien-hinh')).toBe(false);
  expect(currentAtk(s, ditto)).toBe(1234);
  s = passAll(activate(s, 0, ditto));
  expect(s.players[1].lp).toBe(7700);
  s = passAll(act(s, 0, { type: 'nextPhase', to: 'end' }));
  s = passAll(next(s));
  expect(hasName(s, ditto, 'ditto-bien-hinh')).toBe(true);
});

test('Hổ Tên Thỏ đổi thông tin hai lá cùng lúc, giữ nguyên chỉ số chiến đấu', () => {
  let s = scenario({ db: library, turn: 2, p0: { hand: ['ho-ten-tho-tho-ten-ho'], mmz: [{ id: donor.id }] },
    p1: { mmz: [{ id: 'vo-tri' }] } });
  const one = uid(s, 0, 'mmz'), two = uid(s, 1, 'mmz');
  const original = defOf(s, two);
  s = passAll(pick(activate(s, 0, uid(s, 0, 'hand')), 0, one, two));
  expect(defOf(s, one).name).toBe(original.name);
  expect(defOf(s, two)).toMatchObject({ name: donor.name, attribute: donor.attribute, race: donor.race });
  expect(currentAtk(s, one)).toBe(1234);
  expect(hasName(s, two, donor.id)).toBe(true);
});

test('hiệu ứng vô hiệu ràng đúng mục tiêu tới khi quái mang hiệu ứng rời sân', () => {
  const name = 'hoi-cau-nao-kho-cau-do';
  let s = scenario({ db: library, turn: 2, p0: { hand: [name] }, p1: { mmz: [{ id: donor.id }] } });
  const source = uid(s, 0, 'hand'), target = uid(s, 1, 'mmz');
  s = passAll(pick(act(s, 0, { type: 'normalSummon', uid: source, tributes: [] }), 0, target));
  expect(isNegated(s, target)).toBe(true);
  moveCard(s, source, 'gy');
  expect(isNegated(s, target)).toBe(false);
});

test('Bài Bẫy Của Tao kích hoạt sau khi bị hiệu ứng đối thủ đẩy khỏi sân trong thế úp', () => {
  const spell: CardDef = {
    id: 'kiem-thu-day-bay', name: 'Phép thử trả Bẫy về tay', kind: 'spell', subtype: 'normal', tags: [],
    effects: [{ type: 'activate', target: { select: 'chosen', filter: { side: 'opponent', zone: 'stz' } },
      actions: [{ type: 'bounce', target: { select: 'chosen' } }] }],
  };
  const trap = 'may-da-kich-hoat-bai-bay-cua-tao';
  let s = scenario({ db: [...library, spell], turn: 2,
    p0: { hand: [spell.id], mmz: [{ id: donor.id }] },
    p1: { stz: [{ id: trap, set: true, setTurn: 1 }], deck: ['vo-tri'] },
  });
  const u = uid(s, 1, 'stz'), victim = uid(s, 0, 'mmz');
  s = passAll(pick(activate(s, 0, uid(s, 0, 'hand')), 0, u));
  expect(s.cards[u].zone).toBe('hand');
  expect(s.prompt).toMatchObject({ kind: 'target', player: 1, options: [victim] });
  s = passAll(pick(s, 1, victim));
  expect(s.cards[victim].zone).toBe('gy');
  expect(s.players[1].hand).toHaveLength(2);
});

test('các định nghĩa trong đợt nhận dạng đều hợp lệ', () => {
  for (const card of cards) {
    const result = validateCard(card);
    expect(result.ok, result.ok ? card.id : card.id + ': ' + result.errors.join(', ')).toBe(true);
    if (result.ok) expect(CARD_DB[card.id]).toEqual(result.card);
  }
});
