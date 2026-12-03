import type { CardDef } from '../../src/cards/schema';
import { fusionOptions } from '../../src/engine/fusion';
import { scenario, uid } from '../helpers/scenario';

test('Khoáng thay một nguyên liệu cho đúng Dung hợp, trừ công thức cấm thay', () => {
  const block: CardDef = { id: 'block', name: 'Khối thử', kind: 'monster', monsterType: 'normal',
    level: 4, atk: 1000, def: 1000, tags: [], effects: [] };
  const field: CardDef = { id: 'mine', name: 'Bàn thử', kind: 'spell', subtype: 'field',
    tags: [], effects: [], counterCaps: { khoang: 10 } };
  const fusion: CardDef = { ...block, id: 'fusion', monsterType: 'fusion',
    fusionMaterials: [{ filter: {}, count: 2 }] };
  const barred: CardDef = { ...fusion, id: 'barred', cannotUseFusionCounters: true };
  const s = scenario({ db: [block, field, fusion, barred], p0: {
    field: field.id, mmz: [{ id: block.id }], extra: [fusion.id, barred.id],
  } });
  const f = uid(s, 0, 'field'), m = uid(s, 0, 'mmz'), u = uid(s, 0, 'extra');
  const spec = { counterAsMaterial: { name: 'khoang', count: 3, filter: { side: 'self', zone: 'field' } } } as const;
  s.cards[f].namedCounters = { khoang: 2 };
  expect(fusionOptions(s, 0, spec)).toEqual([]);
  s.cards[f].namedCounters.khoang = 3;
  expect(fusionOptions(s, 0, spec)).toEqual([{ monster: u, materialSets: [[m]] }]);
});
