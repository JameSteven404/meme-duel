import { matchDatabase } from '../../src/bot/seat';
import { applyAction, createGame, DeckError, IllegalActionError, isLegal, resolveLegalAction, type Action } from '../../src/engine';
import { CARDS } from '../fixtures/cards';
import { scenario } from '../helpers/scenario';

test('chỉ nhận hành động đầy đủ từ worker và từ chối trước khi xử lý', () => {
  const s = scenario({ p0: { hand: ['vo-tri', 'ai-muon'] } });
  const [monster, spell] = s.players[0].hand;
  for (const raw of [
    null, { type: 'setSpellTrap' }, { type: 'setSpellTrap', uid: String(spell) },
    Object.assign(Object.create({ uid: spell }), { type: 'setSpellTrap' }),
    { type: 'normalSummon', uid: monster }, { type: 'set', uid: monster, tributes: null },
    { type: 'activate', uid: spell }, { type: 'nextPhase', to: 'draw' },
  ]) {
    expect(isLegal(s, 0, raw as Action)).toBe(false);
    expect(() => applyAction(s, 0, raw as Action)).toThrow(IllegalActionError);
  }
  expect(s.players[0].hand).toEqual([monster, spell]);
});

test('không tra lá kế thừa khi lập bộ, kể cả kho rút gọn của bot', () => {
  const db = Object.fromEntries(CARDS.map(c => [c.id, c]));
  const main = CARDS.filter(c => !c.limit).slice(0, 14).flatMap(c => [c.id, c.id, c.id]).slice(0, 40);
  const deck = { main, extra: [] };
  const bad = { main: ['toString', ...main.slice(1)], extra: [] };
  const reduced = matchDatabase([bad, deck], db);
  expect(Object.hasOwn(reduced, 'toString')).toBe(false);
  for (const catalogue of [db, reduced]) {
    expect(() => createGame({ decks: [bad, deck], seed: 1, db: catalogue })).toThrow(DeckError);
  }
});

test('bảng lá chỉ có khóa riêng khi tạo ván và sau khi sao chép trạng thái cũ', () => {
  const s = scenario({ p0: { hand: ['ai-muon'] } });
  expect(Object.getPrototypeOf(s.cards)).toBeNull();
  const legacy = JSON.parse(JSON.stringify(s));
  const uid = s.players[0].hand[0];
  const a = { type: 'setSpellTrap', uid } as const;
  const next = applyAction(legacy, 0, a).state;
  expect(Object.getPrototypeOf(next.cards)).toBeNull();
  expect(next.cards[uid].zone).toBe('stz');
  expect(legacy.cards[uid].zone).toBe('hand');
  expect(JSON.stringify(next)).toBe(JSON.stringify(applyAction(s, 0, a).state));
});

test('vật tế phải khác nhau, giữ thứ tự người chơi chọn khi chuyển vùng', () => {
  const boss = { ...CARDS[0], id: 'boss', level: 8 };
  const s = scenario({ db: [...CARDS, boss], p0: { hand: ['boss'], mmz: [{ id: 'vo-tri' }, { id: 'vo-tri' }] } });
  const [x, y] = s.players[0].mmz as number[];
  const uid = s.players[0].hand[0];
  const a: Action = { type: 'normalSummon', uid, tributes: [y, x] };
  expect(isLegal(s, 0, { ...a, tributes: [x, x] })).toBe(false);
  const next = applyAction(s, 0, a).state;
  expect(next.cards[uid].summonMaterials).toEqual([y, x]);
  expect(next.players[0].gy).toEqual([y, x]);
});

test('đối chiếu trực tiếp prompt, kể cả phép chọn ngoài 50 tổ hợp, thứ tự và mã âm', () => {
  const s = scenario({ p0: { hand: Array(10).fill('vo-tri') } });
  const options = s.players[0].hand;
  s.prompt = { id: 80, player: 0, kind: 'discard', options, min: 3, max: 3 };
  const respond = (choice: number[]): Action => ({ type: 'respond', promptId: 80, choice });
  const last = options.slice(-3).reverse();
  const choice = [...last];
  const resolved = resolveLegalAction(s, 0, respond(choice));
  choice.reverse();
  expect(resolved).toEqual(respond(last));
  for (const bad of [null, '123', [1, 1, 2], [1, 2, '3'], [1, 2, 99], Array(3)]) {
    expect(isLegal(s, 0, respond(bad as number[]))).toBe(false);
  }
  s.prompt = { ...s.prompt, kind: 'replay', options: [-1, 0], min: 1, max: 1 };
  expect(isLegal(s, 0, respond([-1]))).toBe(true);
  expect(isLegal(s, 0, respond([0]))).toBe(true);
  s.winner = 1;
  expect(isLegal(s, 0, respond([0]))).toBe(false);
});

test('giữ cả hai lựa chọn chuyển pha ở lượt 2', () => {
  const s = scenario({ turn: 2 });
  const next = applyAction(s, 0, { type: 'nextPhase', to: undefined }).state;
  expect(next.phase).toBe('battle');
  expect(applyAction(s, 0, { type: 'nextPhase', to: 'end' }).state.phase).toBe('end');
});
