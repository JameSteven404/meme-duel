import { legalActions } from '../../src/engine/legal';
import { lockedMmz } from '../../src/engine/link';
import type { Action } from '../../src/engine/types';
import { CARD_DB } from '../../src/game/decks';
import { scenario, uid } from '../helpers/scenario';
import { act, next, passAll, pick } from '../rules/_util';

const db = Object.values(CARD_DB);
const lock = { id: 'khong-ai-hoi' };

test('ba Không Ai Hỏi ở vùng chính vẫn cho đối thủ triệu hồi thường', () => {
  const material = { id: 'toi-on' };
  let s = scenario({ db, turn: 2, p0: { emz: [{ id: 'rep-tin-nhan' }],
    mmz: [material, lock, material, lock, material], extra: [lock.id] },
  p1: { hand: ['meo-ha'], deck: ['vo-tri'] } });
  const third = uid(s, 0, 'extra');
  const materials = [0, 2, 4].map(index => uid(s, 0, 'mmz', index));
  s = act(s, 0, { type: 'extraSummon', uid: third, method: 'link' });
  s = pick(s, 0, ...materials);
  s = passAll(pick(s, 0, 2));
  expect(s.players[0].mmz[2]).toBe(third);
  expect(lockedMmz(s, 1)).toEqual([]);

  for (let step = 0; step < 8 && (s.turnPlayer !== 1 || s.phase !== 'main1'); step++) s = passAll(next(s));
  const summon: Action = { type: 'normalSummon', uid: uid(s, 1, 'hand'), tributes: [] };
  expect(legalActions(s, 1)).toContainEqual(summon);
  s = passAll(act(s, 1, summon));
  expect(s.players[1].mmz).toContain(summon.uid);
});

test('Không Ai Hỏi ở vùng phụ khoá đúng hai cột dù có thêm bản ở vùng chính', () => {
  const s = scenario({ db, p0: { emz: [lock], mmz: [null, null, lock, lock] } });
  expect(lockedMmz(s, 1)).toEqual([2, 4]);
});
