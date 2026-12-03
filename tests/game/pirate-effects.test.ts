import cards from '../../docs/balance/effects-expansion/pirate-effects.json';
import type { CardDef } from '../../src/cards/schema';
import { validateCard } from '../../src/cards/validate';
import { currentAtk } from '../../src/engine/continuous';
import { CARD_DB } from '../../src/game/decks';
import { scenario, uid } from '../helpers/scenario';
import { act, activate, passAll, pick } from '../rules/_util';

const fruit = 'an-trai-ac-quy-la-mat-kha-nang-boi';
const luffy = 'toi-se-tro-thanh-vua-hai-tac';
const nika = 'gear-5-nika-cuoi-ha-ha-ha';
const zoro = 'kiem-si-lac-duong';
const water: CardDef = {
  id: 'kiem-thu-qua-nuoc', name: 'Quái Nước thử', kind: 'monster', monsterType: 'normal', tags: [],
  level: 4, atk: 1000, def: 1000, attribute: 'water', effects: [],
};
const boundman: CardDef = {
  id: 'gear-fourth-boundman', name: 'Gear Fourth: Boundman', kind: 'monster', monsterType: 'link',
  tags: ['one-piece', 'mu-rom', 'luffy'], atk: 2600, linkRating: 3, linkArrows: ['bottomLeft', 'bottom', 'bottomRight'],
  linkMaterials: { min: 3 }, effects: [],
};
const library = [...Object.values(CARD_DB), water, boundman];

test('Trái Ác Quỷ mất cộng lực khi đấu quái Nước và lá thứ hai phá người mang', () => {
  let s = scenario({ db: library, turn: 2,
    p0: { mmz: [{ id: luffy }], hand: [fruit, fruit] }, p1: { mmz: [{ id: water.id }] },
  });
  const host = uid(s, 0, 'mmz'), other = uid(s, 1, 'mmz');
  s = passAll(pick(activate(s, 0, uid(s, 0, 'hand')), 0, host));
  expect(currentAtk(s, host)).toBe(2000);
  const battle = { ...s, phase: 'battle' as const, damageStep: 'calc' as const,
    attack: { attacker: host, target: other, defenders: 1 } };
  expect(currentAtk(battle, host)).toBe(1200);
  s = passAll(pick(activate(s, 0, uid(s, 0, 'hand')), 0, host));
  expect(s.cards[host].zone).toBe('gy');
  expect(s.players[0].stz.every(card => card === null)).toBe(true);
});

test('Nika chuyển Truy nã của đúng một Gear Fourth và đổi thế khi nâng cấp', () => {
  let s = scenario({ db: library, turn: 2,
    p0: { emz: [{ id: boundman.id }], extra: [nika] }, p1: { mmz: [{ id: water.id }] },
  });
  const base = uid(s, 0, 'emz'), gear = uid(s, 0, 'extra'), foe = uid(s, 1, 'mmz');
  s.cards[base].namedCounters = { 'truy-na': 5 };
  s = act(s, 0, { type: 'extraSummon', method: 'link', uid: gear });
  expect(s.prompt).toMatchObject({ kind: 'materials', options: [base], min: 1, max: 1 });
  s = pick(s, 0, base);
  if (s.prompt?.kind === 'zone') s = pick(s, 0, s.prompt.options[0]);
  s = passAll(s);
  expect(s.cards[base].zone).toBe('gy');
  expect(s.cards[gear].namedCounters?.['truy-na']).toBe(5);
  expect(currentAtk(s, gear)).toBe(3500);
  expect(s.cards[foe].position).toBe('def');
});

test('Kiếm Sĩ Lạc Đường trao lựa chọn đích tấn công cho đối thủ', () => {
  let s = scenario({ db: library, turn: 2, phase: 'battle',
    p0: { mmz: [{ id: zoro }] }, p1: { mmz: [{ id: 'vo-tri' }, { id: water.id }] },
  });
  s.battleStep = 'start';
  const attacker = uid(s, 0, 'mmz'), first = uid(s, 1, 'mmz'), second = uid(s, 1, 'mmz', 1);
  s = act(s, 0, { type: 'attack', attacker, target: first });
  expect(s.prompt).toMatchObject({ kind: 'replay', player: 1, options: [first, second] });
  s = passAll(pick(s, 1, second));
  expect(s.cards[first].zone).toBe('mmz');
  expect(s.cards[second].zone).toBe('gy');
  expect(s.cards[attacker].attacksThisTurn).toBe(1);
});

test('Nika chọn được chính xác từng chữ số trong khoảng ATK của mục tiêu', () => {
  let s = scenario({ db: library, turn: 2,
    p0: { emz: [{ id: nika }] }, p1: { mmz: [{ id: water.id }] },
  });
  const a = uid(s, 0, 'emz'), foe = uid(s, 1, 'mmz');
  const ignition = CARD_DB[nika].effects.findIndex(effect => effect.type === 'ignition');
  s = passAll(pick(activate(s, 0, a, ignition), 0, foe));
  expect(s.prompt).toMatchObject({ kind: 'mode', options: [0, 1, 2] });
  for (const digit of [1, 3, 5, 7]) s = passAll(pick(s, 0, digit));
  expect(currentAtk(s, foe)).toBe(1357);
});

test('Franky tăng ATK của chính mình và Chopper rồi mỗi lần đều có thể hồi LP', () => {
  let s = scenario({ db: library, turn: 2, p0: {
    lp: 5000, mmz: [{ id: 'super' }, { id: 'chopper-khen-toi-cung-chang-vui-dau-do-ngoc' }],
  } });
  const f = uid(s, 0, 'mmz');
  const ignition = CARD_DB.super.effects.findIndex(effect => effect.type === 'ignition');
  s = passAll(activate(s, 0, f, ignition));
  if (s.prompt?.kind === 'triggerOrder') s = passAll(pick(s, 0, ...s.prompt.options));
  expect(s.players[0].lp).toBe(5600);
  expect(currentAtk(s, f)).toBe(1900);
});

test('mọi lá từ đợt One Piece nạp đúng định nghĩa', () => {
  expect(cards.length).toBeGreaterThan(0);
  for (const card of cards) {
    const result = validateCard(card);
    expect(result.ok, result.ok ? card.id : card.id + ': ' + result.errors.join(', ')).toBe(true);
    if (result.ok) expect(CARD_DB[card.id]).toEqual(result.card);
  }
});
