import type { CardDef } from '../../src/cards/schema';
import { validateCard } from '../../src/cards/validate';
import { currentAtk, hasStatic } from '../../src/engine/continuous';
import { legalActions } from '../../src/engine/legal';
import { runAction } from '../../src/engine/effects/actions';
import { scenario, uid } from '../helpers/scenario';
import { act, activate, passAll, pick } from '../rules/_util';

const low: CardDef = {
  id: 'scale-low', name: 'Thang thấp', kind: 'monster', monsterType: 'effect', level: 4, atk: 1000, def: 1000,
  pendulum: true, pendulumScale: 2, tags: ['team'], effects: [],
};
const high: CardDef = { ...low, id: 'scale-high', name: 'Thang cao', pendulumScale: 6 };
const singer: CardDef = {
  ...low, id: 'singer', name: 'Ca sĩ', effects: [{ type: 'trigger', when: { event: 'pendulumSummoned', card: 'self' },
    actions: [{ type: 'damage', amount: { per: 'eventCards', filter: { tag: 'team' }, value: 300 } }] }],
};

test('hiệu ứng Pendulum chỉ đếm quái đúng hệ trong cùng lần triệu hồi', () => {
  expect(validateCard(singer).ok).toBe(true);
  const guest = { ...low, id: 'guest', tags: [] };
  let s = scenario({ db: [low, high, singer, guest], p0: {
    mmz: [{ id: high.id }], stz: [{ id: low.id }, null, null, null, { id: high.id }], hand: [singer.id, low.id, guest.id],
  } });
  const group = [...s.players[0].hand];
  s = act(s, 0, { type: 'pendulumSummon' });
  for (const [i, card] of group.entries()) s = pick(pick(s, 0, card), 0, i + 1);
  s = passAll(s);
  expect(s.players[1].lp).toBe(7400);
});

test('kích hoạt lá Phép và kích hoạt hiệu ứng của Phép được phân biệt', () => {
  const listener: CardDef = { ...low, id: 'listener', name: 'Người nghe', effects: [{ type: 'trigger',
    when: { event: 'activateSpell', by: 'opponent', activation: 'card' }, actions: [{ type: 'heal', amount: 100 }] }] };
  const spell: CardDef = { id: 'spell', name: 'Phép', kind: 'spell', subtype: 'continuous', tags: [],
    effects: [{ type: 'activate' }, { type: 'ignition', actions: [{ type: 'heal', amount: 200 }] }] };
  expect(validateCard(listener).ok).toBe(true);
  let s = scenario({ db: [listener, spell], p0: { hand: [spell.id] }, p1: { mmz: [{ id: listener.id }] } });
  const card = uid(s, 0, 'hand');
  s = passAll(activate(s, 0, card));
  expect(s.players[1].lp).toBe(8100);
  s = passAll(activate(s, 0, card, 1));
  expect(s.players[1].lp).toBe(8100);
});

test('thay đổi ATK gốc được áp trước hiệu ứng đặt ATK hiện tại', () => {
  const s = scenario({ db: [low], p0: { mmz: [{ id: low.id }] } });
  const source = uid(s, 0, 'mmz');
  const ctx = { source, controller: 0 as const, targets: [], targetSeqs: [] };
  runAction(s, ctx, { type: 'changeStat', base: true, amount: 1000, target: { select: 'self' } });
  expect(currentAtk(s, source)).toBe(2000);
  runAction(s, ctx, { type: 'setStat', duration: 'turn', amount: 500, target: { select: 'self' } });
  expect(currentAtk(s, source)).toBe(500);
  s.turn++;
  expect(currentAtk(s, source)).toBe(2000);
});

test('Link giới hạn tên nguyên liệu, bảo vệ đúng ô trỏ tới; Xyz cho phép chọn quá số tối thiểu', () => {
  const link: CardDef = { id: 'link-team', name: 'Link thử', kind: 'monster', monsterType: 'link', atk: 1500, tags: ['team'],
    linkRating: 2, linkArrows: ['left', 'right'], linkMaterials: { min: 2, distinctNames: true },
    effects: [{ type: 'continuous', static: ['cannotBeDestroyedByEffect'],
      target: { select: 'all', filter: { side: 'self', pointedToBySource: true } } }] };
  const xyz: CardDef = { id: 'xyz-team', name: 'Xyz thử', kind: 'monster', monsterType: 'xyz', rank: 4, atk: 2000, def: 2000, tags: [],
    xyzMaterials: { count: 2, max: 3 }, effects: [] };
  let s = scenario({ db: [low, high, link, xyz], p0: { mmz: [{ id: low.id }, { id: low.id }, { id: low.id }], extra: [link.id, xyz.id] } });
  const linkUid = uid(s, 0, 'extra'), xyzUid = uid(s, 0, 'extra', 1);
  expect(legalActions(s, 0)).not.toContainEqual({ type: 'extraSummon', method: 'link', uid: linkUid });
  const materials = s.players[0].mmz.slice(0, 3) as number[];
  s = act(s, 0, { type: 'extraSummon', method: 'xyz', uid: xyzUid });
  s = passAll(pick(pick(s, 0, ...materials), 0, 0));
  expect(s.cards[xyzUid].overlay).toEqual(materials);

  const linked = scenario({ db: [link, low], p0: { mmz: [{ id: low.id }, { id: link.id }, { id: low.id }, { id: low.id }] } });
  const protectedAt = (i: number) => hasStatic(linked, uid(linked, 0, 'mmz', i), 'cannotBeDestroyedByEffect');
  expect([protectedAt(0), protectedAt(2), protectedAt(3)]).toEqual([true, true, false]);
});
