import type { CardDef } from '../../src/cards/schema';
import { candidates } from '../../src/engine/effects/filter';
import { scenario, uid } from '../helpers/scenario';
import { act, activate, passAll, pick } from '../rules/_util';

const monster: CardDef = {
  id: 'practice', name: 'Quái thử', kind: 'monster', monsterType: 'effect', level: 3, atk: 1200, def: 1000, tags: [], effects: [],
};

test('Bẫy chỉ được chọn quái thuộc nhóm vừa được triệu hồi, và người chơi chọn được quái thứ hai', () => {
  const trap: CardDef = { id: 'response', name: 'Phản ứng', kind: 'trap', subtype: 'normal', tags: [], effects: [{
    type: 'activate', when: { event: 'specialSummoned', by: 'opponent' },
    target: { select: 'chosen', fromEventCards: true, filter: { zone: 'mmz', kind: 'monster', faceUp: true, side: 'opponent' } },
    actions: [{ type: 'destroy' }],
  }] };
  const left = { ...monster, id: 'left-scale', pendulum: true, pendulumScale: 1 };
  const right = { ...left, id: 'right-scale', pendulumScale: 6 };
  let s = scenario({ db: [monster, trap, left, right], turn: 2, turnPlayer: 1,
    p0: { stz: [{ id: trap.id, set: true, setTurn: 1 }] },
    p1: { stz: [{ id: left.id }, null, null, null, { id: right.id }], hand: [monster.id, monster.id], mmz: [{ id: monster.id }] },
  });
  const [first, second] = s.players[1].hand;
  const old = uid(s, 1, 'mmz');
  s = act(s, 1, { type: 'pendulumSummon' });
  s = pick(pick(s, 1, first), 1, 1);
  s = pick(pick(s, 1, second), 1, 2);
  s = activate(s, 0, uid(s, 0, 'stz'));
  expect(s.prompt).toMatchObject({ kind: 'target', options: [first, second] });
  s = passAll(pick(s, 0, second));
  expect([first, second, old].map(u => s.cards[u].zone)).toEqual(['mmz', 'gy', 'mmz']);
});

test('bước hồi LP chỉ chạy khi quái mục tiêu đã được hồi sinh thành công', () => {
  const trap: CardDef = { id: 'revive', name: 'Hồi sinh', kind: 'trap', subtype: 'normal', tags: [], effects: [{
    type: 'activate', target: { select: 'chosen', filter: { side: 'self', zone: 'gy', kind: 'monster' } },
    actions: [{ type: 'specialSummon', position: 'def' }, { type: 'heal', amount: 400, requiresPreviousEvent: 'specialSummoned' }],
  }] };
  const banish: CardDef = { id: 'banish', name: 'Loại bỏ', kind: 'spell', subtype: 'quickplay', tags: [], effects: [{
    type: 'activate', target: { select: 'chosen', filter: { side: 'opponent', zone: 'gy' } }, actions: [{ type: 'banish' }],
  }] };
  let s = scenario({ db: [monster, trap, banish], turn: 2, p0: { gy: [monster.id], stz: [{ id: trap.id, set: true, setTurn: 1 }] },
    p1: { stz: [{ id: banish.id, set: true, setTurn: 1 }] } });
  const victim = uid(s, 0, 'gy');
  s = pick(activate(s, 0, uid(s, 0, 'stz')), 0, victim);
  s = pick(activate(s, 1, uid(s, 1, 'stz')), 1, victim);
  s = passAll(s);
  expect(s.cards[victim].zone).toBe('banished');
  expect(s.players[0].lp).toBe(8000);
});

test('lọc ATK tương đối dùng ATK hiện tại của lá nguồn', () => {
  const strong = { ...monster, id: 'strong', atk: 2000 };
  const s = scenario({ db: [monster, strong], p0: { mmz: [{ id: monster.id }] }, p1: { mmz: [{ id: strong.id }, { id: monster.id }] } });
  const source = uid(s, 0, 'mmz');
  expect(candidates(s, 0, { zone: 'mmz', atkAboveSource: true }, source)).toEqual([uid(s, 1, 'mmz')]);
  s.cards[source].mods.push({ stat: 'atk', value: 900, mode: 'add', untilTurn: null, source });
  expect(candidates(s, 0, { zone: 'mmz', atkAboveSource: true }, source)).toEqual([]);
});
