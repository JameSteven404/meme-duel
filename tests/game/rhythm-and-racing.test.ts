import cards from '../../docs/balance/effects-expansion/rhythm-and-racing.json';
import type { CardDef } from '../../src/cards/schema';
import { validateCard } from '../../src/cards/validate';
import { applyAction } from '../../src/engine/apply';
import { currentAtk } from '../../src/engine/continuous';
import { legalActions } from '../../src/engine/legal';
import { CARD_DB_ALL as CARD_DB } from '../../src/game/decks';
import { scenario, uid } from '../helpers/scenario';
import { act, activate, next, passAll, pick } from '../rules/_util';

const burn: CardDef = { id: 'kiem-thu-pha-rin', name: 'Phá thử', tags: [], kind: 'spell', subtype: 'normal',
  effects: [{ type: 'activate', target: { select: 'chosen', filter: { side: 'opponent', zone: 'mmz' } },
    actions: [{ type: 'destroy', target: { select: 'chosen' } }] }] };
const library = [...Object.values(CARD_DB), burn];

test('Servant of Evil cho chọn Len để giữ Rin, Len Pendulum trên sân vào Extra Deck ngửa', () => {
  let s = scenario({ db: library, turn: 2, turnPlayer: 1,
    p0: { mmz: [{ id: 'kagamine-rin' }, { id: 'kagamine-len' }],
      stz: [{ id: 'servant-of-evil', set: true, setTurn: 1 }], deck: ['vo-tri'] },
    p1: { hand: [burn.id] },
  });
  const rin = uid(s, 0, 'mmz'), len = uid(s, 0, 'mmz', 1), trap = uid(s, 0, 'stz');
  s = passAll(pick(activate(s, 1, uid(s, 1, 'hand')), 1, rin));
  expect(s.prompt).toMatchObject({ kind: 'target', player: 0, min: 0, options: [len] });
  const saved = passAll(pick(s, 0, len));
  expect(saved.cards[rin].zone).toBe('mmz');
  expect(saved.cards[len]).toMatchObject({ zone: 'extra', faceUp: true });
  expect(saved.cards[trap].zone).toBe('gy');
  expect(saved.players[0].hand).toHaveLength(1);
  expect(passAll(pick(s, 0)).cards[rin].zone).toBe('extra');
});

test('Luka chỉ thêm một quái từ mộ sau khi chọn quái Pendulum thông thường', () => {
  let s = scenario({ db: library, turn: 2,
    p0: { stz: [{ id: 'luka-vac-ca-ngu' }, null, null, null, { id: 'kagamine-rin' }],
      hand: ['vo-tri'], gy: ['kagamine-len', 'kagamine-len'] },
  });
  const hand = uid(s, 0, 'hand'), gy = uid(s, 0, 'gy');
  expect(legalActions(s, 0).some(action => action.type === 'pendulumSummon')).toBe(true);
  s = act(s, 0, { type: 'pendulumSummon' });
  expect(s.prompt?.options).toEqual([hand]);
  s = pick(s, 0, hand);
  if (s.prompt?.kind === 'zone') s = pick(s, 0, s.prompt.options[0]);
  expect(s.prompt?.options).toContain(gy);
  s = pick(s, 0, gy);
  if (s.prompt?.kind === 'zone') s = pick(s, 0, s.prompt.options[0]);
  s = passAll(s);
  expect(s.players[0].gy).toHaveLength(1);
  expect(s.cards[gy].zone).toBe('mmz');
});

test('Mesmerizer có thể bắt quái đánh sang một quái cùng phe', () => {
  const stage = 'mesmerizer';
  let s = scenario({ db: library, turn: 3, turnPlayer: 1,
    p0: { mmz: [{ id: 'kagamine-rin' }], stz: [{ id: stage, set: true, setTurn: 1 }] },
    p1: { mmz: [{ id: 'thang-ban-than' }, { id: 'vo-tri', pos: 'def' }] },
  });
  const attacker = uid(s, 1, 'mmz'), ally = uid(s, 1, 'mmz', 1), enemy = uid(s, 0, 'mmz');
  s = next(s);
  s = passAll(pick(activate(s, 0, uid(s, 0, 'stz')), 0, attacker));
  s = passAll(next(s));
  expect(s.phase).toBe('battle');
  s = act(s, 1, { type: 'attack', attacker, target: enemy });
  expect(s.prompt).toMatchObject({ kind: 'replay', player: 0, options: [enemy, ally] });
  expect(s.attack?.choosingInitialTarget).toBe(true);
  const declared = applyAction(s, 0, { type: 'respond', promptId: s.prompt!.id, choice: [ally] });
  expect(declared.events.filter(event => event.type === 'attackDeclared')).toHaveLength(1);
  s = passAll(declared.state);
  expect(s.cards[enemy].zone).toBe('mmz');
  expect(s.cards[ally].zone).toBe('gy');
});

test('Love Is War nhớ số Nhịp đã trả qua vế tăng ATK để bốc đúng lúc', () => {
  let s = scenario({ db: library, turn: 2,
    p0: { hand: ['love-is-war'], mmz: [{ id: 'kagamine-len' }], stz: [{ id: 'senbonzakura' }], deck: ['vo-tri'] },
  });
  const stage = uid(s, 0, 'stz'), monster = uid(s, 0, 'mmz');
  s.cards[stage].namedCounters = { nhip: 4 };
  const pending = passAll(pick(activate(s, 0, uid(s, 0, 'hand')), 0, monster));
  expect(pending.prompt).toMatchObject({ kind: 'mode', options: [1, 2, 3, 4] });
  s = passAll(pick(pending, 0, 4));
  expect(currentAtk(s, monster)).toBe(3000);
  expect(s.players[0].hand).toHaveLength(1);
});

test('mọi lá đợt Nhịp và F1 đều nạp đúng định nghĩa', () => {
  for (const card of cards) {
    const result = validateCard(card);
    expect(result.ok, result.ok ? card.id : card.id + ': ' + result.errors.join(', ')).toBe(true);
    if (result.ok) expect(CARD_DB[card.id]).toEqual(result.card);
  }
});
