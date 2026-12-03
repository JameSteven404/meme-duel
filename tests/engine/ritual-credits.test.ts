import type { CardDef } from '../../src/cards/schema';
import { legalActions } from '../../src/engine/legal';
import { scenario, uid } from '../helpers/scenario';
import { activate, passAll, pick } from '../rules/_util';

const creditSpec = { name: 'tin-chi' };
const campus: CardDef = { id: 'campus', name: 'Giảng đường', kind: 'spell', subtype: 'field', tags: ['student'], effects: [{ type: 'activate' }] };
const lesson: CardDef = { id: 'lesson', name: 'Nghi lễ', kind: 'spell', subtype: 'ritual', tags: ['student'],
  effects: [{ type: 'activate', actions: [{ type: 'ritualSummon', ritual: { levelMode: 'atLeast', credits: creditSpec } }] }] };
const due: CardDef = { ...lesson, id: 'due', name: 'Nộp bài', subtype: 'quickplay',
  effects: [{ type: 'activate', actions: [{ type: 'ritualSummon', ritual: { levelMode: 'atLeast', creditOnly: true, credits: creditSpec } }] }] };
const student: CardDef = { id: 'assistant', name: 'Đi học hộ', kind: 'monster', monsterType: 'effect', level: 1, atk: 0, def: 0,
  tags: ['student'], effects: [], ritualTributeValue: { level: 4, filter: { tag: 'student' } } };
const graduate: CardDef = { ...student, id: 'graduate', name: 'Tốt nghiệp', monsterType: 'ritual', level: 6, atk: 2400,
  ritualSpell: 'lesson', ritualAlternativeSpells: ['due'], ritualTributeValue: undefined };

test('Nghi lễ trộn vật tế thay sao và Tín chỉ, chỉ tiêu đúng số sao còn thiếu', () => {
  let s = scenario({ db: [campus, lesson, due, graduate, student],
    p0: { field: campus.id, hand: [lesson.id, graduate.id, student.id] },
    p1: { field: campus.id } });
  const [ritualSpell, monster, tribute] = s.players[0].hand;
  const holder = uid(s, 0, 'field');
  s.cards[holder].namedCounters = { 'tin-chi': 2, 'donate': 3 };
  s.cards[uid(s, 1, 'field')].namedCounters = { 'tin-chi': 9 };
  s = passAll(activate(s, 0, ritualSpell));
  s = pick(s, 0, monster);
  s = pick(s, 0, tribute);
  s = pick(s, 0, 0);
  expect(s.cards[holder].namedCounters).toEqual({ 'tin-chi': 0, 'donate': 3 });
  expect(s.players[0].mmz[0]).toBe(monster);
  expect(s.cards[monster].summonMaterials).toEqual([tribute]);
});

test('Phép chỉ dùng Tín chỉ đưa tổ hợp rỗng vào prompt và không lấy vật tế từ tay', () => {
  let s = scenario({ db: [campus, lesson, due, graduate, student], p0: { field: campus.id, hand: [due.id, graduate.id, student.id] } });
  const [ritualSpell, monster, tribute] = s.players[0].hand;
  s.cards[uid(s, 0, 'field')].namedCounters = { 'tin-chi': 6 };
  s = pick(passAll(activate(s, 0, ritualSpell)), 0, monster);
  expect(legalActions(s, 0)).toEqual([{ type: 'respond', promptId: s.prompt!.id, choice: [] }]);
  s = pick(pick(s, 0), 0, 0);
  expect(s.players[0].mmz[0]).toBe(monster);
  expect(s.players[0].hand).toEqual([tribute]);
});
