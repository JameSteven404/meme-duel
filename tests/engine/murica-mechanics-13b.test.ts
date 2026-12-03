import type { CardDef } from '../../src/cards/schema';
import { synchroOptions } from '../../src/engine/synchro';
import { scenario, uid } from '../helpers/scenario';

test('sao thay thế chỉ dùng trong Synchro hợp bộ lọc và không lặp tổ hợp nguyên liệu', () => {
  const tuner: CardDef = { id: 'tuner', name: 'Tuner thử', kind: 'monster', monsterType: 'effect', tuner: true,
    tags: [], level: 1, atk: 100, def: 100, effects: [], synchroLevels: { values: [1, 2, 3, 4], filter: { tag: 'eligible' } } };
  const material: CardDef = { ...tuner, id: 'material', level: 4, tuner: false, synchroLevels: undefined };
  const boss: CardDef = { ...material, id: 'boss', level: 7, monsterType: 'synchro', tags: ['eligible'], synchroMaterials: {} };
  const outsider: CardDef = { ...boss, id: 'outsider', tags: [] };
  const s = scenario({ db: [tuner, material, boss, outsider], p0: { extra: [boss.id, outsider.id],
    mmz: [{ id: tuner.id }, { id: material.id }] } });
  expect(synchroOptions(s, 0)).toEqual([{ monster: uid(s, 0, 'extra'), materialSets: [[uid(s, 0, 'mmz'), uid(s, 0, 'mmz', 1)]] }]);
});
