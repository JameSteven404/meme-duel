import legacy from '../../docs/balance/effects-expansion/legacy-v1.json';
import original from '../../docs/balance/effects-v1.json';
import { validateCard } from '../../src/cards/validate';
import type { CardDef } from '../../src/cards/schema';
import { applyAction } from '../../src/engine/apply';
import { hasStatic } from '../../src/engine/continuous';
import { legalActions } from '../../src/engine/legal';
import { CARD_DB } from '../../src/game/decks';
import { scenario, uid } from '../helpers/scenario';
import { act, activate, passAll, pick } from '../rules/_util';

test('Bơ đẹp vô hiệu lá Phép đang kích hoạt và phá lá đó', () => {
  let s = scenario({ db: Object.values(CARD_DB), turn: 2,
    p0: { hand: ['khau-nghiep'] }, p1: { stz: [{ id: 'bo-dep', set: true, setTurn: 1 }] } });
  const spell = uid(s, 0, 'hand'), trap = uid(s, 1, 'stz');
  s = activate(s, 0, spell);
  expect(legalActions(s, 1)).toContainEqual({ type: 'activate', uid: trap, effectIndex: 0 });
  s = passAll(activate(s, 1, trap));
  expect(s.players[1].lp).toBe(8000);
  expect(s.players[0].gy).toContain(spell);
});

test('Ý kiến hay đấy nhưng… phá quái Pendulum trước khi lần Triệu hồi Thường thành công', () => {
  const pendulum = { ...CARD_DB['con-cai-nit'], pendulum: true, pendulumScale: 2 };
  const db = Object.values({ ...CARD_DB, [pendulum.id]: pendulum });
  let s = scenario({ db, turn: 2,
    p0: { hand: ['con-cai-nit'] }, p1: { stz: [{ id: 'y-kien-hay-day-nhung', set: true, setTurn: 1 }] } });
  const monster = uid(s, 0, 'hand'), trap = uid(s, 1, 'stz');
  s = act(s, 0, { type: 'normalSummon', uid: monster, tributes: [] });
  expect(s.pendingSummon?.uid).toBe(monster);
  expect(legalActions(s, 1)).toContainEqual({ type: 'activate', uid: trap, effectIndex: 0 });
  s = activate(s, 1, trap);
  const events = applyAction(s, s.prompt!.player, { type: 'pass' });
  s = passAll(events.state);
  expect(events.events.some(e => e.type === 'normalSummoned' && e.card === monster)).toBe(false);
  expect(s.players[1].lp).toBe(7000);
  expect(s.players[0].gy).toContain(monster);
  expect(s.cards[monster].properlySummoned).toBe(false);
});

test('Còn cái nịt buộc đối thủ bỏ bài sau khi gây sát thương chiến đấu', () => {
  let s = scenario({ db: Object.values(CARD_DB), turn: 2, phase: 'battle',
    p0: { mmz: [{ id: 'con-cai-nit' }] }, p1: { hand: ['vo-tri'] } });
  const attacker = uid(s, 0, 'mmz'), discarded = uid(s, 1, 'hand');
  s.battleStep = 'start';
  s = passAll(act(s, 0, { type: 'attack', attacker, target: null }));
  expect(s.players[1].lp).toBe(6500);
  expect(s.players[1].gy).toContain(discarded);
});

test("Các định nghĩa V1 của đợt này thuộc kho gốc và được nạp vào game", () => {
  const ids = new Set(original.map(c => c.id));
  expect(new Set(legacy.map(c => c.id)).size).toBe(legacy.length);
  for (const entry of legacy) {
    expect(ids.has(entry.id), entry.id).toBe(true);
    const validated = validateCard(entry);
    if (!validated.ok) throw new Error(validated.errors.join(", "));
    expect(CARD_DB[entry.id]).toEqual(validated.card);
  }
});


test('Tắt thông báo chặn cả hiệu ứng chủ động và trigger của đối thủ trong mộ', () => {
  const grave: CardDef = {
    id: 'grave-test', name: 'Quái mộ', kind: 'monster', monsterType: 'effect', level: 2, atk: 300, def: 300, tags: [],
    effects: [
      { type: 'ignition', from: 'gy', actions: [{ type: 'heal', amount: 400 }] },
      { type: 'trigger', from: 'gy', when: { event: 'standby', by: 'self' }, actions: [{ type: 'heal', amount: 400 }] },
    ],
  };
  const db = [...Object.values(CARD_DB), grave];
  const base = { db, turn: 2, turnPlayer: 1 as const, p0: { stz: [{ id: 'tat-thong-bao' }] }, p1: { gy: [grave.id] } };
  let s = scenario(base);
  const card = uid(s, 1, 'gy'), trap = uid(s, 0, 'stz');
  const action = { type: 'activate', uid: card, effectIndex: 0 };
  expect(legalActions(s, 1)).not.toContainEqual(action);
  s.cards[trap].negatedUntilTurn = s.turn;
  expect(legalActions(s, 1)).toContainEqual(action);

  s = scenario({ ...base, phase: 'draw' });
  s = passAll(act(s, 1, { type: 'nextPhase' }));
  expect(s.phase).toBe('standby');
  expect(s.players[1].lp).toBe(8000);
});

test('Cà khịa đến cùng cộng đủ hai lần hồi LP trong một mắt xích', () => {
  const heal: CardDef = { id: 'heal-twice', name: 'Hồi hai lần', kind: 'spell', subtype: 'normal', tags: [],
    effects: [{ type: 'activate', actions: [{ type: 'heal', amount: 100 }, { type: 'heal', amount: 200 }] }] };
  let s = scenario({ db: [...Object.values(CARD_DB), heal], turn: 2, turnPlayer: 1,
    p0: { stz: [{ id: 'ca-khia-den-cung' }] }, p1: { lp: 5000, hand: [heal.id] } });
  s = passAll(activate(s, 1, uid(s, 1, 'hand')));
  expect(s.players[1].lp).toBe(5000);
});

test('Đi đâu cũng có nhau khóa tấn công đúng quái vừa được gọi từ mộ', () => {
  const member: CardDef = { id: 'member-test', name: 'Hội viên', kind: 'monster', monsterType: 'normal',
    level: 4, atk: 1500, def: 1200, tags: ['hoi-ae'], effects: [] };
  let s = scenario({ turn: 2, db: [...Object.values(CARD_DB), member],
    p0: { hand: ['di-dau-cung-co-nhau'], gy: [member.id], mmz: [{ id: member.id }] } });
  const card = uid(s, 0, 'gy'), spell = uid(s, 0, 'hand'), old = uid(s, 0, 'mmz');
  s = passAll(pick(activate(s, 0, spell), 0, card));
  expect(s.players[0].mmz).toContain(card);
  expect(hasStatic(s, card, 'cannotAttack')).toBe(true);
  expect(hasStatic(s, old, 'cannotAttack')).toBe(false);
});
