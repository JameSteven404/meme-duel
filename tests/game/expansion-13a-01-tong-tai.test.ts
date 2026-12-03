import raw from '../../docs/balance/effects-expansion/01.json';
import { validateCard } from '../../src/cards/validate';
import { legalActions } from '../../src/engine';
import { CARD_DB } from '../../src/game/decks';
import { scenario, uid } from '../helpers/scenario';
import { act, passAll, pick } from '../rules/_util';

const db = [...Object.values(CARD_DB), ...raw.flatMap(row => {
  const result = validateCard(row);
  if (!result.ok) throw new Error(result.errors.join(', '));
  return result.card.tags.includes('tong-tai') ? [result.card] : [];
})];
const boss = 'troi-lanh-roi-cho-nha-ho-vuong-pha-san-di';

test('Tài Xế thay hai vật tế để triệu hồi Tổng Tài 8 sao', () => {
  let s = scenario({ db, p0: { hand: [boss], mmz: [{ id: 'tai-xe-rieng' }] } });
  const [summoned, driver] = [uid(s, 0, 'hand'), uid(s, 0, 'mmz')];
  const summon = { type: 'normalSummon' as const, uid: summoned, tributes: [driver] };
  expect(legalActions(s, 0)).toContainEqual(summon);
  s = passAll(act(s, 0, summon));
  expect(s.players[0].gy).toContain(driver);
  expect(s.cards[summoned].summonMaterials).toEqual([driver]);
});

test('Quản Gia đã làm vật tế thì bốc bài, Nhà Họ Vương xử lý hiệu ứng của mình', () => {
  let s = scenario({ db, p0: {
    hand: [boss], deck: ['vo-tri'], mmz: [{ id: 'quan-gia-lau-roi-thieu-gia-khong-cuoi' }, { id: 'vo-tri' }],
  }, p1: { hand: ['vo-tri'] } });
  const [summoned, reward, foeCard] = [uid(s, 0, 'hand'), uid(s, 0, 'deck'), uid(s, 1, 'hand')];
  s = act(s, 0, { type: 'normalSummon', uid: summoned, tributes: [uid(s, 0, 'mmz'), uid(s, 0, 'mmz', 1)] });
  expect(s.prompt?.kind).toBe('triggerOrder');
  s = passAll(pick(s, 0, ...s.prompt!.options));
  expect(s.prompt?.kind).toBe('discard');
  s = pick(s, 1, foeCard);
  expect(s.players[0].hand).toEqual([reward]);
  expect(s.players[1].gy).toContain(foeCard);
});
