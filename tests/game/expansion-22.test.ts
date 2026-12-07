import type { CardDef } from '../../src/cards/schema';
import { currentAtk } from '../../src/engine/continuous';
import { matches } from '../../src/engine/effects/filter';
import { CARD_DB_ALL as CARD_DB } from '../../src/game/decks';
import { scenario, uid } from '../helpers/scenario';
import { act, activate, passAll, pick } from '../rules/_util';

const db = Object.values(CARD_DB).filter(c => c.tags.includes('pokemon'));

test('Pokémon: Eevee lấy Tiến Hoá, Magikarp 1 sao gọi Gyarados 7 sao', () => {
  let s = scenario({ db, p0: { hand: ['eevee', 'magikarp-dung-splash', 'gyarados-noi-gian'], deck: ['tien-hoa'] },
    p1: { stz: [{ id: 'gotta-catch-em-all' }] } });
  const [eevee, karp, gyarados] = s.players[0].hand;
  const spell = uid(s, 0, 'deck'), backrow = uid(s, 1, 'stz');
  s = passAll(act(s, 0, { type: 'normalSummon', uid: eevee, tributes: [] }));
  expect(s.prompt).toMatchObject({ kind: 'target', options: [spell] });
  s = passAll(pick(s, 0, spell));
  s = passAll(activate(s, 0, spell));
  s = pick(s, 0, gyarados);
  expect(s.prompt).toMatchObject({ kind: 'materials', options: [karp] });
  s = passAll(pick(pick(s, 0, karp), 0, 1));
  s = passAll(pick(s, 0, backrow));
  expect(s.cards[gyarados]).toMatchObject({ zone: 'mmz', properlySummoned: true });
  expect(s.cards[karp].zone).toBe('gy');
  expect(s.cards[backrow].zone).toBe('gy');
});

test('Poké Ball bắt quái đủ yếu và Gotta Catch ’Em All bốc bài, tăng ATK cho đúng quái đã bắt', () => {
  const visitor: CardDef = { id: 'visitor', name: 'Quái thử', kind: 'monster', monsterType: 'normal',
    level: 4, atk: 1000, def: 1000, tags: [], effects: [] };
  let s = scenario({ db: [...db, visitor], p0: { stz: [{ id: 'gotta-catch-em-all' }], hand: ['poke-ball'], deck: ['eevee'] },
    p1: { mmz: [{ id: visitor.id }] } });
  const victim = uid(s, 1, 'mmz');
  s = passAll(pick(activate(s, 0, uid(s, 0, 'hand')), 0, victim));
  expect(s.cards[victim]).toMatchObject({ controller: 0, owner: 1, controlledByEffect: 'poke-ball' });
  expect(matches(s, 0, victim, { tag: 'pokemon' })).toBe(true);
  expect(currentAtk(s, victim)).toBe(1300);
  expect(s.players[0].hand.map(u => s.cards[u].defId)).toEqual(['eevee']);
});
