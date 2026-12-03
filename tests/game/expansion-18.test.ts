import { attackLimit } from '../../src/engine/battle';
import { countersOn } from '../../src/engine/effects/counters';
import { legalActions } from '../../src/engine/legal';
import { CARD_DB } from '../../src/game/decks';
import { scenario, uid } from '../helpers/scenario';
import { act, activate, next, passAll, pick, RULE_CARDS } from '../rules/_util';

const db = [...Object.values(CARD_DB).filter(c => c.tags.includes('genshin')), ...RULE_CARDS];
const wish = 'cau-nguyen';
const childe = 'childe-bao-het';
const zhongli = 'zhongli-quen-mang-mora';
const raiden = 'raiden-shogun-loi-than';

test('Genshin: Klee đặt Hỏa, Childe gây Bốc Hơi, nhân đôi sát thương rồi mất Dấu', () => {
  let s = scenario({ db, turn: 2, p0: { hand: ['klee-nem-bom-nay-nay'], mmz: [{ id: childe }] },
    p1: { mmz: [{ id: zhongli }] } });
  const defender = uid(s, 1, 'mmz');
  s = passAll(act(s, 0, { type: 'normalSummon', uid: uid(s, 0, 'hand'), tributes: [] }));
  s = passAll(pick(s, 0, defender));
  expect(s.cards[defender].elementMark).toBe('pyro');
  expect(s.players[1].lp).toBe(7700);
  s = passAll(next(s));
  s = passAll(act(s, 0, { type: 'attack', attacker: uid(s, 0, 'mmz'), target: defender }));
  expect(s.cards[defender]).toMatchObject({ zone: 'gy' });
  expect(s.cards[defender].elementMark).toBeUndefined();
  expect(s.players[1].lp).toBe(7100);
});

test('Genshin: Xyz Raiden rồi dùng Cầu Nguyện gắn bản trùng lên C4', () => {
  let s = scenario({ db, turn: 2, p0: { hand: [wish], deck: [childe],
    mmz: [{ id: childe }, { id: zhongli }, { id: 'kaeya-lai-treu-diluc' }], extra: [raiden] } });
  const boss = uid(s, 0, 'extra'), spell = uid(s, 0, 'hand'), duplicate = uid(s, 0, 'deck');
  const materials = s.players[0].mmz.filter(u => u !== null);
  s = act(s, 0, { type: 'extraSummon', uid: boss, method: 'xyz' });
  s = passAll(pick(pick(s, 0, ...materials), 0, 0));
  expect(s.cards[boss].overlay).toEqual(materials);
  expect(attackLimit(s, boss)).toBe(1);
  s = passAll(activate(s, 0, spell));
  s = passAll(activate(s, 0, spell, 1));
  expect(s.players[0].lp).toBe(7500);
  expect(s.cards[boss].overlay).toEqual([...materials, duplicate]);
  expect(s.players[0].hand).not.toContain(duplicate);
  expect(attackLimit(s, boss)).toBe(2);
  expect(legalActions(s, 0)).not.toContainEqual({ type: 'activate', uid: spell, effectIndex: 1 });
});

test('Genshin: lượt Cầu Nguyện trượt thứ chín xóa Pity và cho chọn quái', () => {
  let s = scenario({ db, turn: 2, p0: { stz: [{ id: wish }], deck: ['r-zero', childe, zhongli] } });
  const spell = uid(s, 0, 'stz'), miss = uid(s, 0, 'deck'), chosen = uid(s, 0, 'deck', 2);
  s.cards[spell].namedCounters = { pity: 8 };
  s = passAll(activate(s, 0, spell, 1));
  expect(s.cards[miss].zone).toBe('gy');
  expect(countersOn(s.cards[spell], 'pity')).toBe(0);
  s = passAll(pick(s, 0, chosen));
  expect(s.players[0].hand).toContain(chosen);
});
