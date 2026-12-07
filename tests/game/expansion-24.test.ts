import { currentAtk, currentDef } from '../../src/engine/continuous';
import { countersOn } from '../../src/engine/effects/counters';
import { CARD_DB_ALL as CARD_DB } from '../../src/game/decks';
import { scenario, uid } from '../helpers/scenario';
import { act, activate, passAll, pick } from '../rules/_util';

const db = Object.values(CARD_DB).filter(c => c.tags.includes('naruto'));
const naruto = 'dattebayo';
const gaara = 'gaara-cua-lang-cat';
const kakashi = 'kakashi-doc-sach';
const signs = 'ket-an';
const release = 'giai-phong-vi-thu';
const fox = 'cuu-vi-kurama';

test('Naruto: tích Ấn trên hai quái, trả đủ chi phí và Dung hợp Cửu Vĩ bằng Jinchūriki', () => {
  let s = scenario({ db, p0: { hand: [naruto, signs, release], mmz: [{ id: kakashi }], extra: [fox] } });
  const [ninja, seal, spell] = s.players[0].hand, partner = uid(s, 0, 'mmz'), boss = uid(s, 0, 'extra');
  s = passAll(act(s, 0, { type: 'normalSummon', uid: ninja, tributes: [] }));
  expect(countersOn(s.cards[ninja], 'an')).toBe(2);
  s = passAll(pick(activate(s, 0, seal), 0, partner));
  expect(countersOn(s.cards[partner], 'an')).toBe(3);
  s = passAll(activate(s, 0, spell));
  expect(countersOn(s.cards[ninja], 'an') + countersOn(s.cards[partner], 'an')).toBe(2);
  s = pick(s, 0, boss);
  expect(s.prompt).toMatchObject({ kind: 'materials', options: expect.arrayContaining([ninja, partner]) });
  s = passAll(pick(pick(s, 0, ninja, partner), 0, 0));
  expect(s.prompt).toMatchObject({ kind: 'target', options: [boss] });
  s = passAll(pick(s, 0, boss));
  expect(s.cards[boss].properlySummoned).toBe(true);
  expect(countersOn(s.cards[boss], 'an')).toBe(3);
});

test('Naruto: trần 10 Ấn trên cả sân và Gaara nhận DEF khi dùng Ấn cho Chidori', () => {
  let s = scenario({ db, p0: { hand: [signs, 'chidori'], mmz: [{ id: gaara }, { id: naruto }] } });
  const [seal, spell] = s.players[0].hand, sand = uid(s, 0, 'mmz'), leader = uid(s, 0, 'mmz', 1);
  s.cards[sand].namedCounters = { an: 9 };
  s = passAll(pick(activate(s, 0, seal), 0, leader));
  expect(countersOn(s.cards[leader], 'an')).toBe(1);
  s = passAll(pick(activate(s, 0, spell), 0, leader));
  expect(currentAtk(s, leader)).toBe(2100);
  expect(currentDef(s, sand)).toBe(2300);
  expect(countersOn(s.cards[sand], 'an') + countersOn(s.cards[leader], 'an')).toBe(9);
});
