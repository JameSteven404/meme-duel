import cards from '../../docs/balance/effects-expansion/chain-responses.json';
import type { CardDef } from '../../src/cards/schema';
import { validateCard } from '../../src/cards/validate';
import { legalActions } from '../../src/engine/legal';
import { moveCard } from '../../src/engine/zones';
import { CARD_DB_ALL as CARD_DB } from '../../src/game/decks';
import { scenario, uid } from '../helpers/scenario';
import { act, activate, passAll, pick } from '../rules/_util';

const drawSpell: CardDef = { id: 'kiem-thu-phep-boc', name: 'Phép thử bốc', kind: 'spell', subtype: 'normal', tags: [],
  effects: [{ type: 'activate', actions: [{ type: 'draw', side: 'self', amount: 1 }] }] };
const searchSpell: CardDef = { ...drawSpell, id: 'kiem-thu-phep-tim', effects: [{ type: 'activate',
  actions: [{ type: 'search', chooseOnResolve: true, target: { select: 'chosen', filter: { zone: 'deck', side: 'self', kind: 'monster' } } }] }] };
const destruction: CardDef = { ...drawSpell, id: 'kiem-thu-phep-pha', effects: [{ type: 'activate',
  target: { select: 'chosen', filter: { zone: 'mmz', kind: 'monster', side: 'opponent' } },
  actions: [{ type: 'destroy', target: { select: 'chosen' } }] }] };
const studentSpell: CardDef = { ...drawSpell, id: 'kiem-thu-phep-chep', subtype: 'quickplay', tags: ['sinh-vien'] };
const library = [...Object.values(CARD_DB), drawSpell, searchSpell, destruction, studentSpell];
const set = (id: string) => ({ id, set: true, setTurn: 1 });

test('Ô Kê, Tôi Nghe Thêm Đi cho Phép bốc xong rồi mới hỏi đối thủ đặt bài xuống đáy', () => {
  let s = scenario({ db: library, turn: 2, p0: {
    hand: [drawSpell.id, 'vo-tri'], deck: ['kimera', 'vo-tri'],
  }, p1: { stz: [set('o-ke-toi-nghe-them-di')] } });
  const spell = uid(s, 0, 'hand'), drew = uid(s, 0, 'deck');
  s = activate(s, 0, spell);
  s = passAll(activate(s, 1, uid(s, 1, 'stz')));
  expect(s.prompt).toMatchObject({ kind: 'target', player: 0 });
  expect(s.prompt?.options).toContain(drew);
  s = passAll(pick(s, 0, drew));
  expect(s.players[0].deck.at(-1)).toBe(drew);
  expect(s.cards[spell].zone).toBe('gy');
});

test('Thôi Cho Bạn Tặng Xin lấy lá được tìm, giữ nguyên chủ và trả đúng mộ khi lá rời tay', () => {
  let s = scenario({ db: library, turn: 2, p0: { hand: [searchSpell.id], deck: ['vo-tri', 'kimera'] },
    p1: { stz: [set('thoi-cho-ban-tang-xin')], mmz: [{ id: 'vo-tri' }] } });
  const found = uid(s, 0, 'deck');
  s = activate(s, 0, uid(s, 0, 'hand'));
  s = passAll(activate(s, 1, uid(s, 1, 'stz')));
  s = passAll(pick(s, 0, found));
  expect(s.players[1].hand).toContain(found);
  expect(s.players[0].hand).toEqual([]);
  expect(s.cards[found]).toMatchObject({ owner: 0, controller: 1, zone: 'hand' });
  moveCard(s, found, 'gy');
  expect(s.players[1].hand).not.toContain(found);
  expect(s.players[0].gy).toContain(found);
});

test('Thơm Thật hỏi mục tiêu của Phép được chép từ mộ, rồi loại bỏ chính Phép đó', () => {
  let s = scenario({ db: library, turn: 2, p0: { hand: ['thom-that'] },
    p1: { gy: [destruction.id], mmz: [{ id: 'vo-tri' }] } });
  const original = uid(s, 1, 'gy'), target = uid(s, 1, 'mmz');
  s = passAll(pick(activate(s, 0, uid(s, 0, 'hand')), 0, original));
  expect(s.prompt).toMatchObject({ player: 0, kind: 'target', options: [target] });
  s = passAll(pick(s, 0, target));
  expect(s.cards[target].zone).toBe('gy');
  expect(s.cards[original].zone).toBe('banished');
});

test('Elite đổi mục tiêu của một Phép phá quái sang VTuber được chọn', () => {
  const vtuber = library.find(c => c.monsterType === 'effect' && !c.pendulum && c.tags.includes('vtuber') && c.id !== 'elite' && c.level)!;
  let s = scenario({ db: library, turn: 2, p0: { hand: [destruction.id] },
    p1: { mmz: [{ id: 'elite' }, { id: vtuber.id }] } });
  const elite = uid(s, 1, 'mmz'), ally = uid(s, 1, 'mmz', 1);
  s = pick(activate(s, 0, uid(s, 0, 'hand')), 0, elite);
  s = passAll(pick(activate(s, 1, elite, 1), 1, ally));
  expect(s.cards[elite].zone).toBe('mmz');
  expect(s.cards[ally].zone).toBe('gy');
});

test('Chép Kịp mở đúng một Phép Nhanh Sinh Viên từ tay trong chuỗi đối thủ', () => {
  let s = scenario({ db: library, turn: 3, turnPlayer: 1, p0: {
    stz: [set('co-oi-cho-em-chep-kip')], hand: [studentSpell.id, studentSpell.id], deck: ['kimera'],
  }, p1: { hand: [drawSpell.id], deck: ['kimera'] } });
  s = activate(s, 1, uid(s, 1, 'hand'));
  expect(legalActions(s, 0)).not.toContainEqual({ type: 'activate', uid: uid(s, 0, 'hand'), effectIndex: 0 });
  s = activate(s, 0, uid(s, 0, 'stz'));
  s = act(s, 1, { type: 'pass' });
  const first = uid(s, 0, 'hand'), second = uid(s, 0, 'hand', 1);
  expect(legalActions(s, 0)).toContainEqual({ type: 'activate', uid: first, effectIndex: 0 });
  s = activate(s, 0, first);
  s = passAll(s);
  expect(s.cards[first].zone).toBe('gy');
  expect(s.cards[second].zone).toBe('hand');
  expect(s.players[0].hand).toHaveLength(2);
});


test('Bót Biến Chế Nhạo đọc sát thương thực của mắt xích đối thủ và áp trần 1000', () => {
  const burn: CardDef = { ...drawSpell, id: 'kiem-thu-phep-dot', effects: [{ type: 'activate',
    actions: [{ type: 'damage', amount: 1700 }] }] };
  let s = scenario({ db: [...library, burn], turn: 2, p0: { hand: [burn.id] },
    p1: { stz: [set('bot-bien-che-nhao')] } });
  s = activate(s, 0, uid(s, 0, 'hand'));
  s = act(s, 1, { type: 'pass' });
  expect(s.players[1].lp).toBe(6300);
  s = passAll(activate(s, 1, uid(s, 1, 'stz')));
  expect(s.players[0].lp).toBe(7000);
});

test('Vài Tiếng Sau vận hành đúng hai nhánh counter và vế đã hẹn', () => {
  let s = scenario({ db: library, turn: 2, p0: {
    hand: ['vai-tieng-sau', 'vai-tieng-sau'], mmz: [{ id: 'vo-tri' }],
  } });
  const monster = uid(s, 0, 'mmz');
  s.cards[monster].namedCounters = { x: 1 };
  s.cards[monster].mods.push({ stat: 'atk', mode: 'add', value: 200, untilTurn: s.turn + 2, source: monster });
  s.delayedActions = [{ turn: s.turn + 1, phase: 'end', ctx: { source: monster, controller: 0, targets: [monster], targetSeqs: [0] },
    action: { type: 'changePosition', target: { select: 'chosen' }, position: 'def' } }];
  s = passAll(pick(pick(activate(s, 0, uid(s, 0, 'hand')), 0, 0), 0, monster));
  expect(s.cards[monster].namedCounters?.x).toBe(3);
  s = passAll(pick(pick(activate(s, 0, uid(s, 0, 'hand')), 0, 1), 0, monster));
  expect(s.cards[monster].position).toBe('def');
  expect(s.cards[monster].mods).toEqual([]);
  expect(s.delayedActions).toEqual([]);
});

test('Thần Thiếp áp lại phần gửi bài lên người kích hoạt mà vẫn giải quyết phần gốc', () => {
  const mill: CardDef = { ...drawSpell, id: 'kiem-thu-phep-mill', effects: [{ type: 'activate',
    actions: [{ type: 'mill', side: 'opponent', count: 1 }] }] };
  let s = scenario({ db: [...library, mill], turn: 2, p0: { hand: [mill.id], deck: ['vo-tri'] },
    p1: { stz: [set('than-thiep-lam-khong-duoc-a')], deck: ['kimera'] } });
  const [own, their] = [uid(s, 0, 'deck'), uid(s, 1, 'deck')];
  s = activate(s, 0, uid(s, 0, 'hand'));
  s = passAll(activate(s, 1, uid(s, 1, 'stz')));
  expect(s.players[0].gy).toContain(own);
  expect(s.players[1].gy).toContain(their);
});

test('Reels thay phá huỷ bằng đặt đỉnh, rồi mở cửa sổ Lướt lá vừa đặt', () => {
  const reel: CardDef = { ...library.find(c => c.id === 'vo-tri')!, id: 'kiem-thu-reels', monsterType: 'effect', tags: ['reels'],
    effects: [{ type: 'trigger', from: 'deck', when: { event: 'scrolledTo', card: 'self' }, actions: [{ type: 'heal', amount: 300 }] }] };
  let s = scenario({ db: [...library, reel], turn: 2, p0: { hand: [destruction.id] },
    p1: { lp: 7000, mmz: [{ id: reel.id }], stz: [set('toi-da-hoi-han-khi-dung-instagram')], deck: ['vo-tri'] } });
  const target = uid(s, 1, 'mmz'), trap = uid(s, 1, 'stz');
  s = passAll(pick(activate(s, 0, uid(s, 0, 'hand')), 0, target));
  expect(s.prompt?.options).toEqual([trap]);
  s = passAll(pick(s, 1, trap));
  expect(s.cards[target].zone).toBe('deck');
  expect(s.players[1].deck[0]).toBe(target);
  expect(s.prompt?.options).toEqual([target]);
  s = passAll(pick(s, 1, target));
  expect(s.players[1].lp).toBe(7300);
});

test('cả nhóm phản ứng trong chuỗi nạp đúng mã và định nghĩa', () => {
  for (const card of cards) {
    const valid = validateCard(card);
    expect(valid.ok, valid.ok ? card.id : card.id + ' ' + valid.errors.join(', ')).toBe(true);
    if (valid.ok) expect(CARD_DB[card.id]).toEqual(valid.card);
  }
});
