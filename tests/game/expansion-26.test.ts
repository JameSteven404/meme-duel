import { currentAtk } from '../../src/engine/continuous';
import { countersOn } from '../../src/engine/effects/counters';
import { legalActions } from '../../src/engine/legal';
import { CARD_DB_ALL as CARD_DB } from '../../src/game/decks';
import { scenario, uid } from '../helpers/scenario';
import { act, activate, passAll, pick } from '../rules/_util';

const db = Object.values(CARD_DB).filter(c => c.tags.includes('truyen-tranh'));
const bunny = 'tho-bay-mau';
const book = 'tho-bay-mau-timeline-cua-toi-co-gi';
const page = 'goi-von-lam-phim-hoat-hinh';
const snark = 'toi-ghi-nhan-su-no-luc-cua-em';

test('Truyện Tranh: Like của fanpage thay tối đa nửa số sao khi Xuất Bản Sách', () => {
  let s = scenario({ db, p0: { hand: [bunny, 'xuat-ban-sach', book], stz: [{ id: page }], deck: [snark], gy: [snark] } });
  const [rabbit, ritual, boss] = s.players[0].hand;
  const site = uid(s, 0, 'stz'), inDeck = uid(s, 0, 'deck'), inGy = uid(s, 0, 'gy');
  s.cards[site].namedCounters = { like: 4 };
  s = passAll(act(s, 0, { type: 'normalSummon', uid: rabbit, tributes: [] }));
  s = passAll(pick(s, 0, site));
  s = passAll(pick(s, 0, inDeck));
  expect(countersOn(s.cards[site], 'like')).toBe(6);
  s = passAll(activate(s, 0, ritual));
  s = pick(s, 0, boss);
  expect(s.prompt).toMatchObject({ kind: 'materials', min: 1, max: 1, options: [rabbit] });
  s = passAll(pick(pick(s, 0, rabbit), 0, 0));
  s = passAll(pick(s, 0, inGy));
  expect(s.cards[boss]).toMatchObject({ properlySummoned: true, zone: 'mmz' });
  expect(s.players[0].hand).toEqual([inDeck, inGy]);
  expect(countersOn(s.cards[site], 'like')).toBe(0);
});

test('Truyện Tranh: Bẫy Câu châm biếm đã giải quyết cho fanpage Like và sách thêm ATK', () => {
  let s = scenario({ db, turn: 2, turnPlayer: 1, p0: {
    deck: [bunny], stz: [{ id: page }, { id: snark, set: true, setTurn: 1 }], mmz: [{ id: book }],
  }, p1: {
    mmz: [{ id: bunny }, { id: 'quynh-aka' }, { id: 'en-quen-nao' }], extra: ['hoi-fanpage-truyen-tranh-viet'],
  } });
  const site = uid(s, 0, 'stz'), trap = uid(s, 0, 'stz', 1), printed = uid(s, 0, 'mmz'), link = uid(s, 1, 'extra');
  const materials = s.players[1].mmz.filter((u): u is number => u !== null);
  s = act(s, 1, { type: 'extraSummon', uid: link, method: 'link' });
  s = pick(pick(s, 1, ...materials), 1, 5);
  s = passAll(activate(s, 0, trap));
  s = passAll(pick(s, 0, site));
  if (s.prompt?.kind === 'triggerOrder') s = passAll(pick(s, 0, ...s.prompt.options));
  expect(countersOn(s.cards[site], 'like')).toBe(3);
  expect(currentAtk(s, printed)).toBe(2700);
  expect(s.players[0].resolvedTrapTags).toContain('cau-che');
});

test('Truyện Tranh: Gọi Vốn có thể bốc bài tốn 3 Like hoặc gọi quái Nghi lễ từ 7 Like', () => {
  const s = scenario({ db, turn: 2, p0: { hand: [book], stz: [{ id: page }], deck: [bunny] } });
  const site = uid(s, 0, 'stz');
  const draw = { type: 'activate', uid: site, effectIndex: 2 };
  const summon = { type: 'activate', uid: site, effectIndex: 3 };
  s.cards[site].namedCounters = { like: 3 };
  expect(legalActions(s, 0)).toContainEqual(draw);
  s.cards[site].namedCounters.like = 6;
  expect(legalActions(s, 0)).not.toContainEqual(summon);
  s.cards[site].namedCounters.like = 7;
  expect(legalActions(s, 0)).toContainEqual(summon);
});
