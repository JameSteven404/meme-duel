import hidden from '../../docs/balance/effects-expansion/hidden-systems.json';
import acn from '../../docs/balance/effects-expansion/16.json';
import type { CardDef } from '../../src/cards/schema';
import { validateCard } from '../../src/cards/validate';
import { currentAtk, hasStatic } from '../../src/engine/continuous';
import { legalActions } from '../../src/engine/legal';
import { canUseMaterial } from '../../src/engine/materials';
import { viewFor } from '../../src/engine/view';
import { CARD_DB } from '../../src/game/decks';
import { scenario, uid } from '../helpers/scenario';
import { act, activate, passAll, pick } from '../rules/_util';

const tribute: CardDef = { id: 'kiem-thu-trieu-hoi-te', name: 'Quái thử triệu hồi tế', kind: 'monster',
  monsterType: 'effect', level: 6, atk: 2000, def: 1000, tags: ['tong-tai'], effects: [] };
const material: CardDef = { id: 'kiem-thu-vat-te-cap-4', name: 'Vật tế thử cấp 4', kind: 'monster',
  monsterType: 'normal', level: 4, atk: 1000, def: 900, tags: [], effects: [] };
const heal: CardDef = { id: 'kiem-thu-hoi-lp', name: 'Phép thử hồi LP', kind: 'spell', subtype: 'normal', tags: [],
  effects: [{ type: 'activate', cost: [{ type: 'payLP', amount: 700 }], actions: [{ type: 'heal', amount: 1000, side: 'self' }] }] };
const destroy: CardDef = { id: 'kiem-thu-pha-cap', name: 'Phép thử phá cặp', kind: 'spell', subtype: 'normal', tags: [],
  effects: [{ type: 'activate', target: { select: 'chosen', filter: { side: 'opponent', zone: 'mmz' } },
    actions: [{ type: 'destroy', target: { select: 'chosen' } }] }] };
const flip: CardDef = { ...destroy, id: 'kiem-thu-lat-uk', effects: [{ type: 'activate',
  target: { select: 'chosen', filter: { side: 'self', zone: 'mmz', faceUp: false } },
  actions: [{ type: 'flipUp', target: { select: 'chosen' } }] }] };
const validated = [...hidden, ...acn].map(row => validateCard(row));
const db = [...Object.values(CARD_DB), ...validated.flatMap(result => result.ok ? [result.card] : []), tribute, material, heal, destroy, flip];
const set = (id: string) => ({ id, set: true, setTurn: 1 });

test('định nghĩa hai hệ ẩn hợp lệ và không hiện trong CARD_DB công khai', () => {
  for (const row of hidden) {
    const result = validateCard(row);
    expect(result.ok, result.ok ? row.id : row.id + ': ' + result.errors.join(', ')).toBe(true);
    expect(CARD_DB[row.id]).toBeUndefined();
  }
});

test('Đừng Khinh Thiếu Niên Nghèo Triệu hồi hiến tế trong lượt đối thủ', () => {
  let s = scenario({ db, turn: 3, turnPlayer: 1, p0: { lp: 6000, hand: [tribute.id],
    mmz: [{ id: material.id }], stz: [set('dung-khinh-thieu-nien-ngheo')],
  }, p1: { hand: [heal.id] } });
  const host = uid(s, 0, 'hand'), offering = uid(s, 0, 'mmz');
  s = activate(s, 1, uid(s, 1, 'hand'));
  s = passAll(activate(s, 0, uid(s, 0, 'stz')));
  expect(s.prompt).toMatchObject({ player: 0, kind: 'ritualMonster', options: [host] });
  s = pick(s, 0, host);
  expect(s.prompt?.options).toEqual([offering]);
  s = passAll(pick(s, 0, offering));
  expect(s.cards[host]).toMatchObject({ zone: 'mmz', controller: 0, summonMaterials: [offering] });
  expect(s.cards[offering].zone).toBe('gy');
  expect(s.turnPlayer).toBe(1);
});

test('Một Ngày Trăm Họ chỉ bảo vệ quái còn lại khi quái được chọn đã bị phá', () => {
  let s = scenario({ db, turn: 3, turnPlayer: 1, p0: { mmz: [{ id: material.id }, { id: material.id }],
    stz: [set('mot-ngay-tram-ho-mot-doi-doi-ta')],
  }, p1: { hand: [destroy.id] } });
  const target = uid(s, 0, 'mmz'), survivor = uid(s, 0, 'mmz', 1);
  s = pick(activate(s, 1, uid(s, 1, 'hand')), 1, target);
  s = passAll(pick(activate(s, 0, uid(s, 0, 'stz')), 0, target, survivor));
  expect(s.cards[target].zone).toBe('gy');
  expect(currentAtk(s, survivor)).toBe(2000);
  expect(hasStatic(s, survivor, 'cannotBeDestroyedByEffect')).toBe(true);
});

test('Video Mà triệu hồi Nghi lễ từ mộ bằng vật tế trên tay và Điểm đối thủ', () => {
  let s = scenario({ db, turn: 2, p0: { hand: ['video-ma-se-lang-phi-thoi-gian-cua-ban', material.id],
    gy: ['toi-danh-gia-kieu-luong-tam-cua-ban-32'],
  }, p1: { mmz: [{ id: material.id }] } });
  const host = uid(s, 0, 'gy'), offering = uid(s, 0, 'hand', 1), scored = uid(s, 1, 'mmz');
  s.cards[scored].namedCounters = { diem: 4 };
  s = passAll(activate(s, 0, uid(s, 0, 'hand')));
  expect(s.prompt).toMatchObject({ options: [host], kind: 'ritualMonster' });
  s = pick(s, 0, host);
  s = pick(s, 0, offering);
  if (s.prompt?.kind === 'zone') s = pick(s, 0, s.prompt.options[0]);
  s = passAll(s);
  expect(s.cards[host]).toMatchObject({ zone: 'mmz', properlySummoned: true });
  expect(s.cards[offering].zone).toBe('gy');
  expect(s.cards[scored].namedCounters?.diem).toBe(1);
  expect(s.players[0].skipBattleTurn).toBe(s.turn);
});

test('Định Luật Bảo Toàn chuyển đúng LP trả và hồi, mỗi lần chỉ chuyển một vế', () => {
  let s = scenario({ db, turn: 2, p0: { hand: ['dinh-luat-bao-toan-tui-tien', heal.id] } });
  s = passAll(activate(s, 0, uid(s, 0, 'hand')));
  s = passAll(activate(s, 0, uid(s, 0, 'hand')));
  expect(s.players.map(player => player.lp)).toEqual([8300, 7700]);
});

test('Đăng Art lấy quái đã có Điểm từ trước và khóa tư cách nguyên liệu', () => {
  let s = scenario({ db, turn: 2, p0: { mmz: [{ id: 'dang-art-len-kenh-cua-tao-xong-tu-ghi-la-tao' }] },
    p1: { mmz: [{ id: material.id }, { id: material.id }] } });
  const source = uid(s, 0, 'mmz'), old = uid(s, 1, 'mmz'), fresh = uid(s, 1, 'mmz', 1);
  s.cards[old].namedCounters = { diem: 7 };
  s.cards[fresh].namedCounters = { diem: 7 };
  s.cards[fresh].counterPlacements = { diem: { turn: s.turn, count: 7 } };
  expect(legalActions(s, 0)).toContainEqual({ type: 'activate', effectIndex: 0, uid: source });
  s = activate(s, 0, source);
  expect(s.prompt?.options).toEqual([old]);
  s = passAll(pick(s, 0, old));
  expect(s.cards[old]).toMatchObject({ owner: 1, controller: 0, zone: 'mmz' });
  expect(s.cards[old].namedCounters?.diem ?? 0).toBe(0);
  expect(canUseMaterial(s, old, 'tribute')).toBe(false);
  expect(canUseMaterial(s, old, 'synchro', source)).toBe(false);
});

test('trốn tìm đánh dấu đúng quái được úp và chỉ chấm khi chính nó được lật lại', () => {
  let s = scenario({ db, turn: 2, p0: { hand: ['toi-choi-tron-tim-bang-tranh-ve-voi-moi-hoa-si', flip.id],
    mmz: [{ id: 'anh-cong-nhan' }],
  }, p1: { mmz: [{ id: material.id }] } });
  const scout = uid(s, 0, 'mmz'), rated = uid(s, 1, 'mmz');
  s = passAll(pick(activate(s, 0, uid(s, 0, 'hand')), 0, scout));
  expect(s.cards[scout].faceUp).toBe(false);
  s = passAll(pick(activate(s, 0, uid(s, 0, 'hand')), 0, scout));
  expect(s.prompt).toMatchObject({ options: [rated], player: 0 });
  s = passAll(pick(s, 0, rated));
  expect(s.cards[rated].namedCounters?.diem).toBe(3);
});

test('Những Câu Chuyện chỉ đưa tên ba lá đầu cho người xếp xem', () => {
  let s = scenario({ db, turn: 2, p0: { hand: ['nhung-cau-chuyen-duoc-ke-boi-chuot'] },
    p1: { deck: [material.id, heal.id, flip.id] } });
  const cards = [...s.players[1].deck];
  s = passAll(act(s, 0, { type: 'normalSummon', uid: uid(s, 0, 'hand'), tributes: [] }));
  expect(s.prompt).toMatchObject({ kind: 'target', player: 0, context: { deckOrder: true } });
  expect(viewFor(s, 0).choiceCards?.[cards[1]]).toBe(heal.id);
  expect(viewFor(s, 1).prompt?.options).toEqual([]);
  s = passAll(pick(s, 0, ...cards.slice().reverse()));
  expect(s.players[1].deck).toEqual(cards.slice().reverse());
});


test('Hóng Drama tính số Drama thực đặt được, áp trần 2 trong cùng lượt', () => {
  let s = scenario({ db, turn: 2, p0: { hand: [heal.id, heal.id, heal.id] },
    p1: { field: 'hong-drama-4', mmz: [{ id: 'hong-drama' }] } });
  const drama = uid(s, 1, 'field');
  for (let i = 0; i < 3; i++) s = passAll(activate(s, 0, uid(s, 0, 'hand')));
  expect(s.cards[drama].namedCounters?.drama).toBe(2);
  expect(s.players[0].lp).toBe(8700);
});

test('Hóng Drama cho chia 3 Điểm vào các lá khác nhau sau khi trả counter', () => {
  let s = scenario({ db, turn: 2, p0: { field: 'hong-drama-4' },
    p1: { mmz: [{ id: material.id }, { id: material.id }] } });
  const stage = uid(s, 0, 'field'), a = uid(s, 1, 'mmz'), b = uid(s, 1, 'mmz', 1);
  s.cards[stage].namedCounters = { drama: 3 };
  s = passAll(activate(s, 0, stage, 2));
  s = pick(s, 0, a);
  s = pick(s, 0, b);
  s = passAll(pick(s, 0, a));
  expect(s.cards[stage].namedCounters?.drama ?? 0).toBe(0);
  expect(s.cards[a].namedCounters?.diem).toBe(2);
  expect(s.cards[b].namedCounters?.diem).toBe(1);
});
