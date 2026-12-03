import type { CardDef } from '../../src/cards/schema';
import { applyAction } from '../../src/engine/apply';
import { legalActions } from '../../src/engine/legal';
import { scenario, uid } from '../helpers/scenario';
import { passAll, pick } from '../rules/_util';

const animal: CardDef = { id: 'vat', name: 'Vật', kind: 'monster', monsterType: 'normal', level: 4, atk: 1000, def: 1000,
  tags: ['vat'], effects: [] };
const object: CardDef = { ...animal, id: 'do', name: 'Đồ', tags: ['do'] };
const fusion: CardDef = { ...animal, id: 'lai', name: 'Lai', monsterType: 'fusion', level: 6, tags: [],
  fusionMaterials: [{ filter: { tag: 'vat' } }, { filter: { tag: 'do' } }],
  contactFusion: { materialZones: ['mmz', 'gy'], oncePerTurn: 'brainrot' } };
const spell: CardDef = { id: 'prompt', name: 'Prompt', kind: 'spell', subtype: 'normal', tags: [],
  effects: [{ type: 'activate', actions: [{ type: 'fusionSummon', fusion: { contact: true, materialZones: ['hand', 'mmz', 'gy'] } }] }] };

test('Dung hợp tiếp xúc bằng thủ tục gốc xáo nguyên liệu trên sân và trong mộ rồi mở cửa sổ triệu hồi', () => {
  let s = scenario({ db: [animal, object, fusion], p0: {
    mmz: [{ id: 'vat' }], gy: ['do', 'do'], hand: ['vat'], extra: ['lai', 'lai'],
  } });
  const [vat, doVat, lai] = [uid(s, 0, 'mmz'), uid(s, 0, 'gy'), uid(s, 0, 'extra')];
  const action = { type: 'extraSummon', method: 'contactFusion', uid: lai } as const;
  expect(legalActions(s, 0)).toContainEqual(action);
  s = applyAction(s, 0, action).state;
  expect(s.chain).toHaveLength(0);
  s = pick(s, 0, vat, doVat);
  const result = applyAction(s, 0, { type: 'respond', promptId: s.prompt!.id, choice: [0] });
  s = result.state;
  expect(result.events).toContainEqual(expect.objectContaining({ type: 'contactFusionSummoned', card: lai }));
  expect(result.events).toContainEqual(expect.objectContaining({ type: 'usedAsContactMaterial', card: doVat, host: lai }));
  expect(s.players[0].deck).toEqual(expect.arrayContaining([vat, doVat]));
  expect(s.cards[lai].properlySummoned).toBe(true);
  s = applyAction(s, 0, { type: 'normalSummon', uid: uid(s, 0, 'hand'), tributes: [] }).state;
  expect(legalActions(s, 0).some(a => a.type === 'extraSummon' && a.method === 'contactFusion')).toBe(false);
});

test('phép Dung hợp tiếp xúc được dùng nguyên liệu trên tay và bỏ qua giới hạn của thủ tục gốc', () => {
  let s = scenario({ db: [animal, object, fusion, spell], p0: { hand: ['prompt', 'vat'], gy: ['do'], extra: ['lai'] } });
  const [prompt, vat, doVat, lai] = [uid(s, 0, 'hand'), uid(s, 0, 'hand', 1), uid(s, 0, 'gy'), uid(s, 0, 'extra')];
  s.players[0].usedOnce.push('contactFusion:brainrot');
  s = passAll(applyAction(s, 0, { type: 'activate', uid: prompt, effectIndex: 0 }).state);
  s = pick(s, 0, lai);
  s = pick(s, 0, vat, doVat);
  s = pick(s, 0, 0);
  expect(s.players[0].mmz[0]).toBe(lai);
  expect(s.players[0].deck).toEqual(expect.arrayContaining([vat, doVat]));
});
