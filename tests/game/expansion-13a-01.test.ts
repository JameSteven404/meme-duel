import { CARD_DB, DECKS } from '../../src/game/decks';
import { legalActions } from '../../src/engine/legal';
import { currentAtk, hasStatic } from '../../src/engine/continuous';
import type { GameState } from '../../src/engine/types';
import { scenario, uid } from '../helpers/scenario';
import { act, pass, passAll, pick } from '../rules/_util';

/** Bỏ qua phản hồi, hoặc chọn cả thứ tự trigger bắt buộc đã được xếp. */
function finish(s: GameState): GameState {
  for (let i = 0; i < 24 && s.prompt; i++) {
    const pr = s.prompt;
    s = pr.kind === 'priority' ? pass(s, pr.player) : pick(s, pr.player, ...pr.options.slice(0, pr.min));
  }
  expect(s.prompt).toBeNull();
  return s;
}

test('Tôi ổn chọn tên khác và chỉ hồi sinh một lần mỗi lượt dù có hai bản', () => {
  let s = scenario({ db: Object.values(CARD_DB), turn: 2, phase: 'battle',
    p0: { mmz: [{ id: 'toi-on' }, { id: 'toi-on' }], gy: ['toi-on', 'cham-zn', 'thu-hai'] },
    p1: { mmz: [{ id: 'vo-tri' }] } });
  s.battleStep = 'start';
  const [first, second, target] = [uid(s, 0, 'mmz'), uid(s, 0, 'mmz', 1), uid(s, 1, 'mmz')];
  const tuner = uid(s, 0, 'gy', 1), other = uid(s, 0, 'gy', 2);
  s = passAll(act(s, 0, { type: 'attack', attacker: first, target }));
  expect(s.prompt).toMatchObject({ kind: 'target', options: [tuner, other] });
  s = finish(pick(s, 0, tuner));
  expect(s.cards[tuner].zone).toBe('mmz');
  s = passAll(act(s, 0, { type: 'attack', attacker: second, target }));
  expect(s.prompt).toBeNull();
  expect(s.cards[first].zone).toBe('gy');
  expect(s.cards[second].zone).toBe('gy');
  expect(s.cards[other].zone).toBe('gy');
});

test('Brainrot xáo hai nguyên liệu, rồi bốc bài và gây sát thương từ chuỗi trigger', () => {
  const sample = DECKS.find(d => d.id === 'brainrot')!;
  expect(sample.list.extra).toContain('khi-chuoi-sieu-cap');
  expect(sample.list.main).toContain('chimpanzini-bananini');
  let s = scenario({ db: Object.values(CARD_DB), p0: {
    mmz: [{ id: 'chimpanzini-bananini' }, { id: 'banh-mi-ten-lua' }], extra: ['khi-chuoi-sieu-cap'],
    deck: ['vo-tri', 'vo-tri', 'vo-tri'],
  } });
  const [chimp, bread, fusion] = [uid(s, 0, 'mmz'), uid(s, 0, 'mmz', 1), uid(s, 0, 'extra')];
  const summon = { type: 'extraSummon', method: 'contactFusion', uid: fusion } as const;
  expect(legalActions(s, 0)).toContainEqual(summon);
  s = act(s, 0, summon);
  s = pick(s, 0, chimp, bread);
  s = finish(pick(s, 0, 0));
  expect(s.players[0].mmz[0]).toBe(fusion);
  expect(s.cards[fusion].properlySummoned).toBe(true);
  expect(s.players[0].hand).toHaveLength(2);
  expect(s.players[1].lp).toBe(7500);
  expect([s.cards[chimp].zone, s.cards[bread].zone].every(zone => zone === 'deck' || zone === 'hand')).toBe(true);
});

test('Cá Mập và Khỉ Chuối cần hai nguyên liệu đang ở sân khi Dung hợp tiếp xúc theo thủ tục', () => {
  const s = scenario({ db: Object.values(CARD_DB), p0: {
    mmz: [{ id: 'chimpanzini-bananini' }], gy: ['banh-mi-ten-lua'],
    extra: ['khi-chuoi-sieu-cap', 'ca-map-sau-bom-giay'],
  } });
  expect(legalActions(s, 0).filter(action => action.type === 'extraSummon')).toEqual([]);
});

test('Cá Mập Sấu Bom Giày chỉ có một lần tung xu và phá tối đa một quái', () => {
  let s = scenario({ db: Object.values(CARD_DB), p0: {
    mmz: [{ id: 'chimpanzini-bananini' }, { id: 'banh-mi-ten-lua' }], extra: ['ca-map-sau-bom-giay'],
  }, p1: { mmz: [{ id: 'vo-tri' }, { id: 'vo-tri' }] } });
  // Sau khi xáo hai nguyên liệu, hai kết quả RNG kế tiếp đều là mặt ngửa.
  s.rng = 0;
  const materials = [uid(s, 0, 'mmz'), uid(s, 0, 'mmz', 1)];
  const shark = uid(s, 0, 'extra');
  s = act(s, 0, { type: 'extraSummon', uid: shark, method: 'contactFusion' });
  s = finish(pick(s, 0, ...materials));
  expect(s.cards[shark].properlySummoned).toBe(true);
  expect(s.players[1].mmz.filter(uid => uid !== null)).toHaveLength(1);
});

test('Brainrot Hợp Thể cần hai nguyên liệu ngoài mộ và hiệu ứng của nó có trần 2800 ATK', () => {
  const db = Object.values(CARD_DB);
  const s = scenario({ db, p0: {
    mmz: [{ id: 'tric-trac-baraboom' }], gy: ['orangutini-ananassini', 'chimpanzini-bananini'],
    extra: ['brainrot-hop-the'],
  } });
  expect(legalActions(s, 0)).not.toContainEqual({ type: 'extraSummon', uid: uid(s, 0, 'extra'), method: 'contactFusion' });

  const field = scenario({ db, p0: { mmz: [{ id: 'brainrot-hop-the' }],
    deck: ['tric-trac-baraboom', 'orangutini-ananassini', 'chimpanzini-bananini', 'cappuccino-assassino', 'banh-mi-ten-lua'],
  } });
  expect(currentAtk(field, uid(field, 0, 'mmz'))).toBe(2800);
});

test('Bảy Câu Prompt cần vật liệu của mình trên sân, trả 700 LP và dùng một bản mỗi lượt', () => {
  const db = Object.values(CARD_DB);
  const extra = ['khi-chuoi-sieu-cap', 'khi-chuoi-sieu-cap'];
  const hand = ['bay-cau-prompt', 'bay-cau-prompt', 'banh-mi-ten-lua', 'banh-mi-ten-lua'];
  const empty = scenario({ db, p0: { extra, hand: [...hand, 'chimpanzini-bananini'] } });
  expect(legalActions(empty, 0)).not.toContainEqual({ type: 'activate', uid: uid(empty, 0, 'hand'), effectIndex: 0 });

  let s = scenario({ db, p0: { hand, extra, deck: ['vo-tri'],
    mmz: [{ id: 'chimpanzini-bananini' }, { id: 'chimpanzini-bananini' }],
  } });
  const spell = uid(s, 0, 'hand');
  const other = uid(s, 0, 'hand', 1);
  const bread = uid(s, 0, 'hand', 2);
  const chimp = uid(s, 0, 'mmz');
  const fusion = uid(s, 0, 'extra');
  s = passAll(act(s, 0, { type: 'activate', uid: spell, effectIndex: 0 }));
  s = pick(s, 0, fusion);
  s = finish(pick(s, 0, bread, chimp));
  expect(s.players[0].lp).toBe(7300);
  expect(s.players[0].extra).toHaveLength(1);
  expect(s.players[0].hand).toContain(other);
  expect(legalActions(s, 0)).not.toContainEqual({ type: 'activate', uid: other, effectIndex: 0 });
});

test('Hộp Các-tông giữ mèo đến End Phase, rồi lượt sau vẫn dùng được mèo làm Tuner', () => {
  let s = scenario({ db: Object.values(CARD_DB), turn: 2, p0: {
    hand: ['hop-cac-tong'], mmz: [{ id: 'meo-ha', pos: 'def' }, { id: 'meo-lich-su' }],
    extra: ['meo-xoay-vo-cuc'], deck: ['vo-tri'],
  }, p1: { deck: ['vo-tri'] } });
  const [box, cat] = [uid(s, 0, 'hand'), uid(s, 0, 'mmz')];
  s = finish(pick(act(s, 0, { type: 'activate', uid: box, effectIndex: 0 }), 0, cat));
  expect(s.cards[cat].zone).toBe('banished');
  s = finish(act(s, 0, { type: 'nextPhase', to: 'end' }));
  expect(s.cards[cat]).toMatchObject({ zone: 'mmz', position: 'def' });
  expect(s.cards[cat].summonedTurn).toBe(2);
  for (let step = 0; step < 9 && (s.turn !== 4 || s.phase !== 'main1'); step++) {
    const move = { type: 'nextPhase', ...(s.phase === 'main1' && { to: 'end' as const }) } as const;
    s = finish(act(s, s.turnPlayer, move));
  }
  const synchro = uid(s, 0, 'extra');
  const summon = { type: 'extraSummon', method: 'synchro', uid: synchro } as const;
  expect(legalActions(s, 0)).toContainEqual(summon);
  s = finish(act(s, 0, summon));
  expect(s.cards[synchro].properlySummoned).toBe(true);
  expect(s.cards[synchro].summonMaterials).toContain(cat);
});

test('Triều Đình có thể gọi Hoàng Thượng và dùng Tạ Ơn trong bộ mẫu', () => {
  const { list } = DECKS.find(deck => deck.id === 'trieu-dinh')!;
  expect(list.main).toEqual(expect.arrayContaining(['meo-thinh-kinh', 'meo-lich-su', 'ta-on-hoang-thuong']));
  expect(list.extra).toContain('hoang-thuong');
  let s = scenario({ db: Object.values(CARD_DB), turn: 2, p0: {
    lp: 6000, hand: ['ta-on-hoang-thuong'], mmz: [{ id: 'meo-thinh-kinh' }, { id: 'meo-lich-su' }],
    extra: ['hoang-thuong'], deck: ['sao-ke'],
  } });
  const spell = uid(s, 0, 'hand');
  const summon = { type: 'extraSummon', method: 'synchro', uid: uid(s, 0, 'extra') } as const;
  expect(legalActions(s, 0)).not.toContainEqual({ type: 'activate', uid: spell, effectIndex: 0 });
  s = finish(act(s, 0, summon));
  s = finish(act(s, 0, { type: 'activate', uid: spell, effectIndex: 0 }));
  expect(s.players[0].lp).toBe(7000);
  expect(s.players[0].hand.map(u => s.cards[u].defId)).toEqual(['sao-ke']);
});

test('Sinh Viên gọi Thủ Khoa bằng Đi Học Hộ và bốn Tín chỉ ở Giảng Đường', () => {
  const sample = DECKS.find(d => d.id === 'sinh-vien')!;
  expect(sample.list.main).toEqual(expect.arrayContaining(['bao-ve-do-an', 'thu-khoa', 'di-hoc-ho', 'giang-duong']));
  let s = scenario({ db: Object.values(CARD_DB), p0: {
    field: 'giang-duong', hand: ['bao-ve-do-an', 'thu-khoa', 'di-hoc-ho'],
  } });
  const [spell, student, helper] = s.players[0].hand;
  const campus = uid(s, 0, 'field');
  s.cards[campus].namedCounters = { 'tin-chi': 4 };
  s = passAll(act(s, 0, { type: 'activate', uid: spell, effectIndex: 0 }));
  expect(s.prompt?.kind).toBe('ritualMonster');
  s = pick(s, 0, student);
  s = pick(s, 0, helper);
  s = finish(pick(s, 0, 0));
  expect(s.cards[student].summonMaterials).toEqual([helper]);
  expect(s.cards[campus].namedCounters?.['tin-chi']).toBe(1);
  expect(hasStatic(s, student, 'unaffectedByOpponent')).toBe(true);
});

test('bài bổ sung Lật Kèo vừa bốc bài vừa tăng ATK khi đang thua LP', () => {
  let s = scenario({ db: Object.values(CARD_DB), p0: {
    lp: 3000, hand: ['boc-trung-sit-rit', 'plus-ultra'], mmz: [{ id: 'quay-xe' }],
    deck: ['vo-tri', 'vo-tri', 'vo-tri'],
  } });
  const [pack, boost, monster] = [uid(s, 0, 'hand'), uid(s, 0, 'hand', 1), uid(s, 0, 'mmz')];
  const atk = currentAtk(s, monster);
  s = finish(act(s, 0, { type: 'activate', uid: pack, effectIndex: 0 }));
  expect(s.players[0].hand).toHaveLength(2);
  s = finish(act(s, 0, { type: 'activate', uid: boost, effectIndex: 0 }));
  expect(currentAtk(s, monster)).toBe(atk + 1500);
});
