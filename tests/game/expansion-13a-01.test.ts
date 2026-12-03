import { CARD_DB, DECKS } from '../../src/game/decks';
import { legalActions } from '../../src/engine/legal';
import type { GameState } from '../../src/engine/types';
import { scenario, uid } from '../helpers/scenario';
import { act, pass, pick } from '../rules/_util';

/** Bỏ qua phản hồi, hoặc chọn cả thứ tự trigger bắt buộc đã được xếp. */
function finish(s: GameState): GameState {
  for (let i = 0; i < 24 && s.prompt; i++) {
    const pr = s.prompt;
    s = pr.kind === 'priority' ? pass(s, pr.player) : pick(s, pr.player, ...pr.options.slice(0, pr.min));
  }
  expect(s.prompt).toBeNull();
  return s;
}

test('Brainrot xáo hai nguyên liệu, rồi bốc bài và gây sát thương từ chuỗi trigger', () => {
  const sample = DECKS.find(d => d.id === 'brainrot')!;
  expect(sample.list.extra).toContain('khi-chuoi-sieu-cap');
  expect(sample.list.main).toContain('chimpanzini-bananini');
  let s = scenario({ db: Object.values(CARD_DB), p0: {
    mmz: [{ id: 'chimpanzini-bananini' }], gy: ['banh-mi-ten-lua'], extra: ['khi-chuoi-sieu-cap'],
    deck: ['vo-tri', 'vo-tri', 'vo-tri'],
  } });
  const [chimp, bread, fusion] = [uid(s, 0, 'mmz'), uid(s, 0, 'gy'), uid(s, 0, 'extra')];
  const summon = { type: 'extraSummon', method: 'contactFusion', uid: fusion } as const;
  expect(legalActions(s, 0)).toContainEqual(summon);
  s = act(s, 0, summon);
  s = pick(s, 0, chimp, bread);
  s = finish(pick(s, 0, 0));
  expect(s.players[0].mmz[0]).toBe(fusion);
  expect(s.cards[fusion].properlySummoned).toBe(true);
  expect(s.players[0].hand).toHaveLength(3);
  expect(s.players[1].lp).toBe(7500);
  expect([s.cards[chimp].zone, s.cards[bread].zone].every(zone => zone === 'deck' || zone === 'hand')).toBe(true);
});

test('Hộp Các-tông giữ mèo đến End Phase, rồi lượt sau vẫn dùng được mèo làm Tuner', () => {
  let s = scenario({ db: Object.values(CARD_DB), turn: 2, p0: {
    hand: ['hop-cac-tong'], mmz: [{ id: 'meo-ha', pos: 'def' }, { id: 'meo-lich-su' }],
    extra: ['meo-xoay-vo-cuc'], deck: ['vo-tri'],
  }, p1: { deck: ['vo-tri'] } });
  const [box, cat] = [uid(s, 0, 'hand'), uid(s, 0, 'mmz')];
  s = finish(pick(act(s, 0, { type: 'activate', uid: box, effectIndex: 0 }), 0, cat));
  expect(s.cards[cat].zone).toBe('banished');
  s = finish(act(s, 0, { type: 'nextPhase', to: 'end' }));
  expect(s.cards[cat]).toMatchObject({ zone: 'mmz', position: 'def' });
  expect(s.cards[cat].summonedTurn).toBe(2);
  for (let step = 0; step < 9 && (s.turn !== 4 || s.phase !== 'main1'); step++) {
    const move = { type: 'nextPhase', ...(s.phase === 'main1' && { to: 'end' as const }) } as const;
    s = finish(act(s, s.turnPlayer, move));
  }
  const synchro = uid(s, 0, 'extra');
  const summon = { type: 'extraSummon', method: 'synchro', uid: synchro } as const;
  expect(legalActions(s, 0)).toContainEqual(summon);
  s = finish(act(s, 0, summon));
  expect(s.cards[synchro].properlySummoned).toBe(true);
  expect(s.cards[synchro].summonMaterials).toContain(cat);
});
