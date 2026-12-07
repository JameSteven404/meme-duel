import { countersOn } from '../../src/engine/effects/counters';
import { CARD_DB_ALL as CARD_DB } from '../../src/game/decks';
import { scenario, uid } from '../helpers/scenario';
import { act, passAll, pick } from '../rules/_util';

test('Alo Vũ gọi đồng đội và Bộ Tộc MixiGaming nhận hai Donate khi Link', () => {
  let s = scenario({ db: Object.values(CARD_DB), p0: {
    hand: ['alo-vu-ha-vu', 'ngheo-nhung-khong-hen'], extra: ['bo-toc-mixigaming'],
  } });
  const [caller, teammate] = s.players[0].hand;
  const link = uid(s, 0, 'extra');
  s = passAll(act(s, 0, { type: 'normalSummon', uid: caller, tributes: [] }));
  expect(s.prompt?.options).toEqual([teammate]);
  s = pick(s, 0, teammate);
  s = act(s, 0, { type: 'extraSummon', uid: link, method: 'link' });
  s = pick(s, 0, caller, teammate);
  s = passAll(pick(s, 0, 5));
  expect(s.emz).toContain(link);
  expect(countersOn(s.cards[link], 'donate')).toBe(2);
});
