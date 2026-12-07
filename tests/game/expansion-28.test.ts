import { hasStatic } from '../../src/engine/continuous';
import { legalActions } from '../../src/engine/legal';
import { CARD_DB_ALL as CARD_DB } from '../../src/game/decks';
import { scenario, uid } from '../helpers/scenario';
import { act, activate, passAll, pick } from '../rules/_util';

const db = Object.values(CARD_DB).filter(c => c.tags.includes('ai-tech'));
const llm = 'la-mot-mo-hinh-ngon-ngu-lon-toi-khong-the';
const meme = 'ai-khong-the-thay-the-nhung-meme-nay';
const film = 'nguoi-viet-va-tac-pham-phim-bang-ai-cua-anh-ay';
const model = 'biet-tuot';
const frog = 'robot-gia-lap-vo-la-mot-con-ech-phat-no';

test('AI & Công Nghệ: tìm Tác Phẩm, gọi Mô hình, cào dữ liệu rồi tháo để bốc bài', () => {
  let s = scenario({ db, p0: { mmz: [{ id: meme }], hand: [llm], extra: [model], deck: [film, frog, frog] },
    p1: { gy: [frog] } });
  const setup = uid(s, 0, 'deck'), first = uid(s, 0, 'hand'), material = uid(s, 0, 'mmz');
  const boss = uid(s, 0, 'extra'), data = uid(s, 1, 'gy');
  s = passAll(act(s, 0, { type: 'normalSummon', uid: first, tributes: [] }));
  s = passAll(pick(s, 0, setup));
  s = passAll(activate(s, 0, setup));
  s = pick(s, 0, boss);
  s = passAll(pick(pick(s, 0, first, material), 0, 0));
  expect(s.prompt).toMatchObject({ kind: 'target', options: [data] });
  s = passAll(pick(s, 0, data));
  expect(s.cards[boss].overlay).toHaveLength(3);
  expect(s.cards[boss].overlay).toContain(data);
  expect(s.cards[data].owner).toBe(1);
  expect(s.cards[boss].properlySummoned).toBe(true);
  expect(hasStatic(s, boss, 'cannotAttack')).toBe(true);
  s = passAll(pick(activate(s, 0, boss), 0, material));
  expect(s.cards[material].zone).toBe('hand');
  expect(s.players[0].hand).toHaveLength(2);
  expect(legalActions(s, 0)).not.toContainEqual({ type: 'activate', uid: boss, effectIndex: 1 });
});

test('AI & Công Nghệ: chuyển đúng nguyên liệu của Xyz đối thủ được chọn', () => {
  let s = scenario({ db, turn: 2, p0: { mmz: [{ id: model }],
    stz: [{ id: 'giao-vien-bi-chi-trich-vi-cham-0-diem-bai-thi-dung-ai', set: true, setTurn: 1 }] },
  p1: { mmz: [{ id: model, overlay: [llm, frog] }, { id: model, overlay: [meme] }] } });
  const target = uid(s, 1, 'mmz'), other = uid(s, 1, 'mmz', 1), host = uid(s, 0, 'mmz'), trap = uid(s, 0, 'stz');
  const [a, b] = s.cards[target].overlay, [x] = s.cards[other].overlay;
  s = passAll(pick(activate(s, 0, trap), 0, target));
  expect(s.prompt).toMatchObject({ kind: 'target', options: [host] });
  s = pick(s, 0, host);
  expect(s.prompt).toMatchObject({ kind: 'target', options: [a, b], min: 1, max: 2 });
  s = pick(s, 0, a, b);
  expect(s.prompt).toMatchObject({ kind: 'target', options: [trap] });
  s = passAll(pick(s, 0, trap));
  expect(s.cards[host].overlay).toEqual([a, b]);
  expect(s.cards[target].overlay).toEqual([]);
  expect(s.cards[other].overlay).toEqual([x]);
});
