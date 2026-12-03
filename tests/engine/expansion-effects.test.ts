import type { CardDef } from '../../src/cards/schema';
import { applyAction } from '../../src/engine/apply';
import { damageCalc } from '../../src/engine/battle';
import { runAction, type EffectCtx } from '../../src/engine/effects/actions';
import { matches } from '../../src/engine/effects/filter';
import { legalActions } from '../../src/engine/legal';
import { nextRandom } from '../../src/engine/rng';
import { scenario, uid } from '../helpers/scenario';
import { passAll, pick } from '../rules/_util';

test('tung ba đồng xu lấy số mặt ngửa và tiêu thụ đúng ba giá trị RNG', () => {
  const s = scenario({});
  const ctx: EffectCtx = { source: 0, controller: 0, targets: [], targetSeqs: [] };
  const [a, seedA] = nextRandom(s.rng);
  const [b, seedB] = nextRandom(seedA);
  const [c, seedC] = nextRandom(seedB);
  runAction(s, ctx, { type: 'coinFlip', count: 3 });
  expect(ctx.roll).toBe([a, b, c].filter(v => v < 0.5).length);
  expect(s.rng).toBe(seedC);
});

const animal: CardDef = { id: 'vat', name: 'Vật', kind: 'monster', monsterType: 'normal', level: 4, atk: 1000, def: 1000,
  tags: ['vat'], effects: [] };
const object: CardDef = { ...animal, id: 'do', name: 'Đồ', tags: ['do'] };

test('sát thương chiến đấu ghi quái gây sát thương để chỉ quái đó có trigger', () => {
  const s = scenario({ db: [animal], p0: { mmz: [{ id: 'vat' }] } });
  const vat = uid(s, 0, 'mmz');
  s.attack = { attacker: vat, target: null, defenders: 0 };
  expect(damageCalc(s)).toEqual([{ type: 'battleDamage', player: 1, card: vat, amount: 1000 }]);
});

const maker: CardDef = { id: 'lo', name: 'Lò', kind: 'spell', subtype: 'field', tags: [],
  effects: [{ type: 'activate' }, { type: 'ignition', oncePerTurn: true, actions: [{
    type: 'search', chooseOnResolve: true, target: {
      select: 'chosen', count: 2, asManyAsPossible: true,
      filter: { side: 'self', zone: 'deck', anyOf: [{ tag: 'vat' }, { tag: 'do' }] },
    },
  }] }] };

test('hiệu ứng khởi động của Phép Sân chọn đủ số lá còn khớp bộ lọc HOẶC', () => {
  let s = scenario({ db: [animal, object, maker], p0: { field: 'lo', deck: ['vat', 'lo'] }, p1: { deck: ['do'] } });
  const [lo, vat, otherLo] = [uid(s, 0, 'field'), uid(s, 0, 'deck'), uid(s, 0, 'deck', 1)];
  expect(matches(s, 0, otherLo, { anyOf: [{ tag: 'vat' }, { tag: 'do' }] })).toBe(false);
  const action = { type: 'activate', uid: lo, effectIndex: 1 } as const;
  expect(legalActions(s, 0)).toContainEqual(action);
  s = passAll(applyAction(s, 0, action).state);
  expect(s.prompt).toMatchObject({ options: [vat], min: 1, max: 1 });
  s = pick(s, 0, vat);
  expect(s.players[0].hand).toEqual([vat]);
  expect(legalActions(s, 0)).not.toContainEqual(action);
});
