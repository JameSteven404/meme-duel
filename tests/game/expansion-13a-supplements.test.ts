import { currentAtk, legalActions } from '../../src/engine';
import { CARD_DB } from '../../src/game/decks';
import { scenario, uid } from '../helpers/scenario';
import { act, activate, passAll, pick } from '../rules/_util';

const db = Object.values(CARD_DB);

test('Huss Huss Huss cho người gọi hội thêm 300 ATK và tấn công hai lần', () => {
  let s = scenario({ db, turn: 3, phase: 'battle', p0: {
    hand: ['huss-huss-huss'], mmz: [{ id: 'o-thi-tran-nay-ai-cung-di-quay-tru-toi' }, { id: 'ban-nhau-thieu-mot-nguoi' }],
  } });
  s.battleStep = 'battle';
  const [caster, quacker, friend] = [uid(s, 0, 'hand'), uid(s, 0, 'mmz'), uid(s, 0, 'mmz', 1)];
  const friendAtk = currentAtk(s, friend);
  s = passAll(activate(s, 0, caster));
  expect(currentAtk(s, quacker)).toBe(1600);
  expect(currentAtk(s, friend)).toBe(friendAtk + 300);
  const direct = { type: 'attack', attacker: quacker, target: null } as const;
  s = passAll(act(s, 0, direct));
  expect(legalActions(s, 0)).toContainEqual(direct);
  s = passAll(act(s, 0, direct));
  expect(s.players[1].lp).toBe(4800);
  expect(legalActions(s, 0)).not.toContainEqual(direct);
});

test('Sơn Tùng công khai đúng quái đã chọn rồi bốc chính lá đó', () => {
  let s = scenario({ db, p0: {
    hand: ['son-tung-cung-phai-xuong-duong-marketing-nhac'], deck: ['vo-tri', 'ban-nhau-thieu-mot-nguoi', 'vo-tri'],
  } });
  const [spell, picked] = [uid(s, 0, 'hand'), uid(s, 0, 'deck', 1)];
  s = passAll(activate(s, 0, spell));
  s = pick(s, 0, picked);
  expect(s.players[0].hand).toEqual([picked]);
  expect(s.log).toContain(`Người chơi 1 cho xem ${s.db[s.cards[picked].defId].name}.`);
});

test('Ôi Không… phản đòn trực tiếp và chỉ tính sát thương sau khi phá', () => {
  let s = scenario({ db, turn: 2, phase: 'battle', turnPlayer: 1,
    p0: { stz: [{ id: 'oi-khong', set: true, setTurn: 1 }] },
    p1: { mmz: [{ id: 'vo-tri' }] } });
  s.battleStep = 'battle';
  const [trap, attacker] = [uid(s, 0, 'stz'), uid(s, 1, 'mmz')];
  s = act(s, 1, { type: 'attack', attacker, target: null });
  s = passAll(activate(s, 0, trap));
  expect(s.players[1].gy).toContain(attacker);
  expect(s.players[0].lp).toBe(7000);
});
