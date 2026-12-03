import type { CardDef } from '../../src/cards/schema';
import { currentAtk } from '../../src/engine/continuous';
import { runAction } from '../../src/engine/effects/actions';
import { evalCondition } from '../../src/engine/effects/condition';
import { legalActions } from '../../src/engine/legal';
import { synchroOptions } from '../../src/engine/synchro';
import { scenario, uid } from '../helpers/scenario';
import { activate, passAll } from '../rules/_util';

const member: CardDef = {
  id: 'member', name: 'Thành viên thử', kind: 'monster', monsterType: 'effect', level: 3, atk: 1600, def: 1000, tags: [], effects: [],
};
const station: CardDef = {
  id: 'station', name: 'Trạm thử', kind: 'spell', subtype: 'field', tags: [], effects: [{ type: 'activate' }],
};

test('một quái chỉ được tính là Tuner khi quái Synchro khớp bộ lọc của nó', () => {
  const performer = { ...member, id: 'performer', level: 4, tunerFor: { tag: 'hoyo' } };
  const lead: CardDef = { ...member, id: 'lead', monsterType: 'synchro', level: 7, tags: ['hoyo'], synchroMaterials: {} };
  const other = { ...lead, id: 'other', tags: [] };
  const s = scenario({ db: [member, performer, lead, other], p0: {
    mmz: [{ id: performer.id }, { id: member.id }], extra: [lead.id, other.id],
  } });
  expect(synchroOptions(s, 0).map(o => o.monster)).toEqual([uid(s, 0, 'extra')]);
});

test('chi phí có điều kiện và số counter đã dùng được áp dụng riêng', () => {
  const card: CardDef = { ...member, effects: [{
    type: 'ignition', cost: [
      { type: 'payLP', amount: 1000, condition: { lpAtLeastOpponent: true } },
      { type: 'removeCounter', counter: 'resin', count: 2, target: { select: 'all', filter: { id: station.id } } },
    ], actions: [{ type: 'heal', amount: 600 }],
  }] };
  let s = scenario({ db: [card, station], p0: { field: station.id, mmz: [{ id: card.id }], lp: 500 } });
  const source = uid(s, 0, 'mmz');
  s.cards[uid(s, 0, 'field')].namedCounters = { resin: 2 };
  expect(legalActions(s, 0)).toContainEqual({ type: 'activate', uid: source, effectIndex: 0 });
  s = passAll(activate(s, 0, source));
  expect(s.players[0].lp).toBe(1100);
  expect(evalCondition(s, 0, { countersSpent: { name: 'resin', min: 2 } }, source)).toBe(true);
  expect(evalCondition(s, 0, { countersSpent: { name: 'goal', min: 2 } }, source)).toBe(false);
});

test('đặt ATK gốc vẫn để các phần tăng ATK hiện tại có hiệu lực', () => {
  const s = scenario({ db: [member], p0: { mmz: [{ id: member.id }] } });
  const source = uid(s, 0, 'mmz');
  const ctx = { source, controller: 0 as const, targets: [], targetSeqs: [] };
  runAction(s, ctx, { type: 'changeStat', amount: 300, target: { select: 'self' } });
  runAction(s, ctx, { type: 'setStat', base: true, duration: 'turn', amount: 1000, target: { select: 'self' } });
  expect(currentAtk(s, source)).toBe(1300);
  s.turn++;
  expect(currentAtk(s, source)).toBe(1900);
});
