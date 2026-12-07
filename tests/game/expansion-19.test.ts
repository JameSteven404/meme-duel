import { CARD_DB_ALL as CARD_DB } from '../../src/game/decks';
import { scenario, uid } from '../helpers/scenario';
import { act, activate, next, passAll, pick } from '../rules/_util';

const db = Object.values(CARD_DB).filter(c => c.tags.includes('hoyo'));

test('HoYoverse: Pom-Pom tích Sức Bền cho Herta, Robin và hoàn thành Nhiệm Vụ Hằng Ngày', () => {
  let s = scenario({ db, turn: 2, phase: 'draw', p0: {
    field: 'doan-tau-astral-express', stz: [{ id: 'nhiem-vu-hang-ngay' }],
    mmz: [{ id: 'blade' }, { id: 'robin-hat' }], hand: ['pom-pom-truong-tau'],
    extra: ['herta-that-khong-phai-con-roi'], deck: ['bangboo-en-nah-ah'],
  }, p1: { mmz: [{ id: 'kiana-vung-gay-bong-chay' }] } });
  const pitch = uid(s, 0, 'field'), blade = uid(s, 0, 'mmz'), robin = uid(s, 0, 'mmz', 1);
  const pom = uid(s, 0, 'hand'), herta = uid(s, 0, 'extra'), target = uid(s, 1, 'mmz');
  s = passAll(next(s));
  expect(s.cards[pitch].namedCounters?.['suc-ben']).toBe(1);
  s = next(s);
  s = passAll(act(s, 0, { type: 'normalSummon', uid: pom, tributes: [] }));
  expect(s.cards[pitch].namedCounters?.['suc-ben']).toBe(2);
  s = act(s, 0, { type: 'extraSummon', uid: herta, method: 'synchro' });
  s = passAll(pick(pick(s, 0, pom, blade), 0, 0));
  expect(s.cards[pitch].namedCounters?.['suc-ben']).toBe(3);
  s = passAll(activate(s, 0, herta));
  expect(s.cards[target].position).toBe('def');
  s = passAll(activate(s, 0, robin));
  expect(s.cards[pitch].namedCounters?.['suc-ben']).toBe(1);
  s = passAll(act(s, 0, { type: 'nextPhase', to: 'end' }));
  expect(s.players[0].lp).toBe(8000);
  expect(s.players[0].hand.map(u => s.cards[u].defId)).toEqual(['bangboo-en-nah-ah']);
});

test('HoYoverse: Nhiệm Vụ Hằng Ngày gây mất 500 LP khi chưa dùng đủ Sức Bền', () => {
  let s = scenario({ db, p0: { stz: [{ id: 'nhiem-vu-hang-ngay' }] } });
  s = passAll(next(s));
  expect(s.players[0].lp).toBe(7500);
});
