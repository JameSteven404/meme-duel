import { currentAtk, hasStatic } from '../../src/engine/continuous';
import { legalActions } from '../../src/engine/legal';
import { CARD_DB_ALL as CARD_DB } from '../../src/game/decks';
import { scenario, uid } from '../helpers/scenario';
import { act, activate, passAll, pick } from '../rules/_util';

const db = Object.values(CARD_DB).filter(c => c.tags.includes('khoi'));
const spider = 'phantom-vi-khong-chiu-ngu';

test('Ngày và đêm: Mạch Redstone Đào khi kích hoạt Ban Ngày rồi tự xuống mộ để phá lá', () => {
  let s = scenario({ db, turn: 2, p0: { field: 'ban-che-tao', stz: [{ id: 'mach-redstone' }], hand: ['ban-ngay'] },
    p1: { mmz: [{ id: spider }] } });
  const table = uid(s, 0, 'field'), circuit = uid(s, 0, 'stz'), target = uid(s, 1, 'mmz');
  s.cards[table].namedCounters = { khoang: 2 };
  s = passAll(activate(s, 0, uid(s, 0, 'hand')));
  expect(s.cards[table].namedCounters?.khoang).toBe(3);
  s = passAll(pick(activate(s, 0, circuit, 2), 0, target));
  expect(s.cards[circuit].zone).toBe('gy');
  expect(s.cards[target].zone).toBe('gy');
  expect(s.cards[table].namedCounters?.khoang ?? 0).toBe(0);
});

test('Ngày và đêm: Alex tìm Ban Ngày, tới End Phase đổi sang Ban Đêm mà không kích hoạt Phép', () => {
  let s = scenario({ db, turn: 2, p0: { hand: ['alex', 'ban-dem'], deck: ['ban-ngay'], mmz: [{ id: spider }] } });
  const [alex, night] = s.players[0].hand, day = uid(s, 0, 'deck'), ghost = uid(s, 0, 'mmz');
  s = passAll(act(s, 0, { type: 'normalSummon', uid: alex, tributes: [] }));
  s = passAll(pick(s, 0, day));
  s = passAll(activate(s, 0, day));
  expect(hasStatic(s, ghost, 'canAttackDirectly')).toBe(false);
  expect(legalActions(s, 0)).not.toContainEqual({ type: 'activate', uid: night, effectIndex: 0 });
  const activations = s.players[0].activationsThisTurn;
  s = passAll(act(s, 0, { type: 'nextPhase', to: 'end' }));
  s = passAll(pick(s, 0, night));
  expect(s.cards[day].zone).toBe('deck');
  expect(s.cards[night]).toMatchObject({ zone: 'stz', faceUp: true });
  expect(s.players[0].activationsThisTurn).toBe(activations + 1);
  expect(hasStatic(s, ghost, 'canAttackDirectly')).toBe(true);
});

test('Ban Đêm: Phantom có thể tấn công trực tiếp khi đối thủ còn quái', () => {
  let s = scenario({ db, turn: 2, phase: 'battle', p0: { mmz: [{ id: spider }], stz: [{ id: 'ban-dem' }] },
    p1: { mmz: [{ id: 'alex' }] } });
  s.battleStep = 'start';
  const attacker = uid(s, 0, 'mmz'), attack = currentAtk(s, attacker);
  const direct = { type: 'attack', attacker, target: null } as const;
  expect(legalActions(s, 0)).toContainEqual(direct);
  s = passAll(act(s, 0, direct));
  expect(s.players[1].lp).toBe(8000 - attack);
  expect(s.players[1].mmz[0]).not.toBeNull();
});

test.each([[3, false], [4, true]])('Warden với %i quái Khối thật có thể Dung hợp: %s', (count, allowed) => {
  const monsters = ['alex', 'ga-dung-nham', 'sniffer-danh-hoi', 'skeleton-ban-nhu-aimbot'];
  const s = scenario({ db, turn: 2, p0: { hand: monsters.slice(0, count), field: 'ban-che-tao', extra: ['warden'] } });
  const table = uid(s, 0, 'field');
  s.cards[table].namedCounters = { khoang: 10 };
  expect(legalActions(s, 0).some(action => action.type === 'activate' && action.uid === table && action.effectIndex === 1)).toBe(allowed);
});
