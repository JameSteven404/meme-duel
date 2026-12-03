import cards from '../../docs/balance/effects-expansion/activation-rules.json';
import type { CardDef } from '../../src/cards/schema';
import { validateCard } from '../../src/cards/validate';
import { CARD_DB } from '../../src/game/decks';
import { scenario, uid } from '../helpers/scenario';
import { act, activate, passAll, pick } from '../rules/_util';

const spell: CardDef = {
  id: 'kiem-thu-combo-phat', name: 'Phép thử', tags: [], kind: 'spell', subtype: 'normal',
  effects: [{ type: 'activate', actions: [{ type: 'damage', amount: 200, side: 'opponent' }] }],
};
const monster: CardDef = {
  id: 'kiem-thu-combo-quai', name: 'Quái thử', tags: [], kind: 'monster', monsterType: 'effect', level: 4, atk: 0, def: 0,
  effects: [{ type: 'ignition', actions: [{ type: 'draw', amount: 1, side: 'self' },
    { type: 'destroy', chooseOnResolve: true, target: { select: 'chosen', filter: { zone: 'mmz', side: 'opponent' } } }] }],
};
const library = [...Object.values(CARD_DB), spell, monster];
const end = (s: ReturnType<typeof scenario>) => passAll(act(s, s.turnPlayer, { type: 'nextPhase', to: 'end' }));

test('Pitwall đếm lần kích hoạt của đối thủ trong chính lượt đó', () => {
  let s = scenario({ db: library, turn: 2, turnPlayer: 1,
    p0: { stz: [{ id: 'ferrari-clown-pitwall' }] }, p1: { hand: [spell.id, spell.id, spell.id] },
  });
  for (const expected of [7800, 7800, 7600]) {
    s = passAll(activate(s, 1, uid(s, 1, 'hand')));
    expect(s.players[0].lp).toBe(expected);
  }
});

test('Evil Neuro nâng số hiệu ứng gây sát thương được Filtered lên hai', () => {
  for (const boosted of [false, true]) {
    let s = scenario({ db: library, turn: 2,
      p0: { hand: [spell.id, spell.id, spell.id] },
      p1: { mmz: [{ id: 'neuro-sama' }], emz: boosted ? [{ id: 'evil-neuro' }] : [] },
    });
    for (let i = 0; i < 3; i++) s = passAll(activate(s, 0, uid(s, 0, 'hand')));
    expect(s.players[1].lp).toBe(boosted ? 7800 : 7600);
  }
});

test('We Are Checking hoãn cả hai vế và hỏi lựa chọn thật vào End Phase', () => {
  let s = scenario({ db: library, turn: 2,
    p0: { mmz: [{ id: monster.id }], deck: ['vo-tri'] },
    p1: { mmz: [{ id: 'vo-tri' }], stz: [{ id: 'we-are-checking', set: true, setTurn: 1 }] },
  });
  const victim = uid(s, 1, 'mmz');
  s = passAll(activate(activate(s, 0, uid(s, 0, 'mmz')), 1, uid(s, 1, 'stz')));
  expect(s.players[0].hand).toHaveLength(0);
  expect(s.cards[victim].zone).toBe('mmz');
  s = end(s);
  expect(s.phase).toBe('end');
  expect(s.players[0].hand).toHaveLength(1);
  expect(s.prompt).toMatchObject({ kind: 'target', player: 0, options: [victim] });
  s = passAll(pick(s, 0, victim));
  expect(s.players[0].hand).toHaveLength(1);
  expect(s.cards[victim].zone).toBe('gy');
  expect(s.eventsThisStep.filter(event => event.type === 'endPhase')).toHaveLength(1);
});

test('tip do người sử dụng Phép trả và có thể từ chối', () => {
  const s = scenario({ db: library, turn: 2,
    p0: { hand: [spell.id] }, p1: { stz: [{ id: 'ban-muon-tip-bao-nhieu' }] },
  });
  const ask = passAll(activate(s, 0, uid(s, 0, 'hand')));
  expect(ask.prompt).toMatchObject({ kind: 'mode', player: 0, options: [0, 1] });
  const pay = passAll(pick(ask, 0, 0));
  expect(pay.players.map(player => player.lp)).toEqual([7500, 7800]);
  const decline = passAll(pick(ask, 0, 1));
  expect(decline.players.map(player => player.lp)).toEqual([8000, 8000]);
});

test('Kermit chặn vế sát thương hai bên và bốc tối đa hai lần khi đối thủ tự mất LP', () => {
  const burn: CardDef = {
    ...spell, id: 'kiem-thu-ca-hai', effects: [{ type: 'activate', actions: [{ type: 'damage', amount: 200, side: 'both' }] }],
  };
  let s = scenario({ db: [...library, burn], turn: 2,
    p0: { hand: [burn.id, burn.id, burn.id] },
    p1: { stz: [{ id: 'nhung-do-khong-phai-viec-cua-toi' }], deck: ['vo-tri', 'vo-tri', 'vo-tri'] },
  });
  for (let i = 0; i < 3; i++) s = passAll(activate(s, 0, uid(s, 0, 'hand')));
  expect(s.players.map(player => player.lp)).toEqual([7400, 8000]);
  expect(s.players[1].hand).toHaveLength(2);
});

test('thiệt hại của hiệu ứng hoãn bị bỏ qua nếu quái đã rời sân', () => {
  const destroy: CardDef = {
    ...spell, id: 'kiem-thu-hoan-roi-san', effects: [{ type: 'activate', target: { select: 'chosen', filter: { side: 'self', zone: 'mmz' } },
      actions: [{ type: 'sendToGrave', target: { select: 'chosen' } }] }],
  };
  let s = scenario({ db: [...library, destroy], turn: 2,
    p0: { mmz: [{ id: monster.id }], hand: [destroy.id], deck: ['vo-tri'] },
    p1: { mmz: [{ id: 'vo-tri' }], stz: [{ id: 'we-are-checking', set: true, setTurn: 1 }] },
  });
  const source = uid(s, 0, 'mmz');
  s = passAll(activate(activate(s, 0, source), 1, uid(s, 1, 'stz')));
  s = passAll(pick(activate(s, 0, uid(s, 0, 'hand')), 0, source));
  s = end(s);
  expect(s.players[0].hand).toHaveLength(0);
  expect(s.prompt).toBeNull();
  expect(s.cards[uid(s, 1, 'mmz')].zone).toBe('mmz');
});

test('mọi lá từ đợt luật kích hoạt nạp đúng định nghĩa', () => {
  expect(cards.length).toBeGreaterThan(0);
  for (const card of cards) {
    const result = validateCard(card);
    expect(result.ok, result.ok ? card.id : card.id + ': ' + result.errors.join(', ')).toBe(true);
    if (result.ok) expect(CARD_DB[card.id]).toEqual(result.card);
  }
});
