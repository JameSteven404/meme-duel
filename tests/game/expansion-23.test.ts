import { currentAtk, hasStatic } from '../../src/engine/continuous';
import { candidates } from '../../src/engine/effects/filter';
import { CARD_DB_ALL as CARD_DB } from '../../src/game/decks';
import { scenario, uid } from '../helpers/scenario';
import { act, activate, passAll, pick } from '../rules/_util';

const db = Object.values(CARD_DB).filter(c => c.tags.includes('hallyu'));
const trainee = 'thuc-tap-sinh-7-nam-chua-duoc-debut';
const actor = 'nam-phu-tot-bung-luon-thua';
const debut = 'nhom-tan-binh-debut';
const top = 'len-top-1-show-am-nhac';

test('Hallyu: Thực Tập Sinh gọi Nam Phụ, Debut lên sân rồi chồng Comeback', () => {
  let s = scenario({ db, p0: { hand: [trainee, actor, 'comeback'], extra: [debut, top] } });
  const [first, second, comeback] = s.players[0].hand;
  const [rank4, rank5] = s.players[0].extra;
  s = passAll(act(s, 0, { type: 'normalSummon', uid: first, tributes: [] }));
  s = passAll(pick(s, 0, second));
  s = act(s, 0, { type: 'extraSummon', uid: rank4, method: 'xyz' });
  s = passAll(pick(pick(s, 0, first, second), 0, 0));
  s = passAll(pick(activate(s, 0, comeback), 0, rank4));
  expect(s.prompt).toMatchObject({ kind: 'target', options: [rank5] });
  s = passAll(pick(s, 0, rank5));
  expect(s.cards[rank5].overlay).toEqual([rank4, first, second]);
  expect(s.cards[rank5].properlySummoned).toBe(true);
  expect(hasStatic(s, rank5, 'cannotAttack')).toBe(true);
  expect(CARD_DB.comeback.limit).toBe(2);
});

test('Hallyu: Fan Cứng gắn hai lá mộ, Lightstick bảo vệ Xyz khỏi chọn mục tiêu bởi Bẫy', () => {
  let s = scenario({ db, turn: 2, p0: {
    mmz: [{ id: debut }], hand: ['fan-cung-di-vote-den-3-gio-sang', 'lightstick'], gy: [trainee, actor],
  }, p1: { stz: [{ id: 'mat-tri-nho-tap-cuoi', set: true, setTurn: 1 }] } });
  const [vote, equip] = s.players[0].hand, [a, b] = s.players[0].gy;
  const host = uid(s, 0, 'mmz'), trap = uid(s, 1, 'stz');
  s = passAll(pick(activate(s, 0, vote), 0, host));
  expect(s.prompt).toMatchObject({ kind: 'target', options: [a, b], min: 1, max: 2 });
  s = passAll(pick(s, 0, a, b));
  expect(s.cards[host].overlay).toEqual([a, b]);
  s = passAll(pick(activate(s, 0, equip), 0, host));
  expect(currentAtk(s, host)).toBe(2700);
  const filter = { zone: 'mmz', side: 'opponent' } as const;
  expect(candidates(s, 1, filter, trap)).toEqual([]);
  expect(candidates(s, 1, filter)).toEqual([host]);
});

test('Hallyu: Maknae về tay khi Lên Top 1 tháo lá đó làm chi phí', () => {
  let s = scenario({ db, turn: 2, p0: { mmz: [{ id: top, overlay: ['maknae-on-top'] }] },
    p1: { stz: [{ id: 'mat-tri-nho-tap-cuoi', set: true, setTurn: 2 }] } });
  const host = uid(s, 0, 'mmz'), trap = uid(s, 1, 'stz'), material = s.cards[host].overlay[0];
  s = passAll(pick(activate(s, 0, host), 0, trap));
  expect(s.cards[trap].zone).toBe('gy');
  expect(s.players[0].hand).toContain(material);
});
