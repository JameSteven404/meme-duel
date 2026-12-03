import type { CardDef } from '../../src/cards/schema';
import { validateCard } from '../../src/cards/validate';
import { applyAction, legalActions } from '../../src/engine';
import { scenario, uid } from '../helpers/scenario';

const normal = (id: string, level: number, extra: Partial<CardDef> = {}): CardDef => ({
  id, name: id, kind: 'monster', monsterType: 'effect', level, atk: 1500, def: 1300, tags: [], effects: [], ...extra,
});
const driver = normal('test-double-tribute', 2, { doubleTributeFor: { tag: 'tycoon' } });
const boss = normal('test-tribute-boss', 8, { tags: ['tycoon'] });
const rando = normal('test-tribute-other', 8);
const stealth = normal('test-tribute-stealth', 5, { normalSetWithoutTribute: true });
const db = [driver, boss, rando, stealth];

test('vật tế đôi khớp hệ đích, báo đúng vật tế thật và quái vừa triệu hồi', () => {
  const s = scenario({ db, p0: { hand: [boss.id, rando.id], mmz: [{ id: driver.id }] } });
  const [spawn, wrong] = s.players[0].hand;
  const material = uid(s, 0, 'mmz');
  expect(validateCard(driver).ok).toBe(true);
  const summon = { type: 'normalSummon' as const, uid: spawn, tributes: [material] };
  expect(legalActions(s, 0)).toContainEqual(summon);
  expect(legalActions(s, 0)).not.toContainEqual({ ...summon, uid: wrong });
  const result = applyAction(s, 0, summon);
  expect(result.events).toContainEqual(expect.objectContaining({ type: 'usedAsTribute', card: material, host: spawn }));
  expect(result.events).toContainEqual(expect.objectContaining({ type: 'tributeSummoned', card: spawn, amount: 1 }));
  expect(result.state.cards[spawn].summonMaterials).toEqual([material]);
});

test('quái năm sao có ngoại lệ được úp không tế, vẫn dùng lượt triệu hồi thường', () => {
  const s = scenario({ db, p0: { hand: [stealth.id] } });
  const id = uid(s, 0, 'hand');
  expect(legalActions(s, 0)).not.toContainEqual({ type: 'normalSummon', uid: id, tributes: [] });
  const result = applyAction(s, 0, { type: 'set', uid: id, tributes: [] });
  expect(result.state.cards[id]).toMatchObject({ zone: 'mmz', faceUp: false, position: 'def' });
  expect(result.state.players[0].normalSummonUsed).toBe(true);
});
