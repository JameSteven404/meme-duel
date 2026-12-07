import { countersOn } from '../../src/engine/effects/counters';
import { CARD_DB_ALL as CARD_DB } from '../../src/game/decks';
import { scenario, uid } from '../helpers/scenario';
import { act, passAll, pick } from '../rules/_util';

test('hai Scale Vocaloid gọi Miku, tìm bài hát và đặt Nhịp lên Scale Len', () => {
  let s = scenario({ db: Object.values(CARD_DB), p0: {
    hand: ['miku-xoay-hanh-la'], deck: ['senbonzakura'],
    stz: [{ id: 'miku-xoay-hanh-la' }, null, null, null, { id: 'kagamine-len' }],
  } });
  const [miku, song, len] = [uid(s, 0, 'hand'), uid(s, 0, 'deck'), uid(s, 0, 'stz', 4)];
  s = act(s, 0, { type: 'pendulumSummon' });
  s = pick(s, 0, miku);
  if (s.prompt?.kind === 'zone') s = pick(s, 0, s.prompt.options[0]);
  if (s.prompt?.kind === 'triggerOrder') s = pick(s, 0, ...s.prompt.options);
  s = passAll(s);
  expect(s.prompt?.options).toEqual([song]);
  s = passAll(pick(s, 0, song));
  expect(s.players[0].hand).toContain(song);
  expect(countersOn(s.cards[len], 'nhip')).toBe(1);
});
