import { CARD_DB_ALL as CARD_DB } from '../../src/game/decks';
import { scenario, uid } from '../helpers/scenario';
import { act, activate, passAll, pick } from '../rules/_util';

test('Album Gieo và Thắng gọi hai Kẹo Con để Feat. Dung hợp Fandom', () => {
  let s = scenario({ db: Object.values(CARD_DB), p0: {
    hand: ['album-gieo-2022', 'thang-ngot', 'feat'], mmz: [{ id: 'keo-con' }], extra: ['fandom-keo'],
  } });
  const [album, singer, spell] = s.players[0].hand;
  const fandom = uid(s, 0, 'extra');
  s = passAll(activate(s, 0, album));
  s = passAll(act(s, 0, { type: 'normalSummon', uid: singer, tributes: [] }));
  const tokens = s.players[0].mmz.filter((u): u is number => u !== null && s.cards[u].tokenDef?.id === 'token-keo-con');
  expect(tokens).toHaveLength(2);
  const fan = uid(s, 0, 'mmz');
  s = passAll(activate(s, 0, spell));
  s = pick(s, 0, fandom);
  s = pick(s, 0, fan, ...tokens);
  s = passAll(pick(s, 0, s.prompt!.options[0]));
  expect(s.players[0].mmz).toContain(fandom);
  expect(s.players[0].mmz).toContain(singer);
});
