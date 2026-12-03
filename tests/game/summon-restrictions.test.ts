import cards from '../../docs/balance/effects-expansion/summon-restrictions.json';
import { validateCard } from '../../src/cards/validate';
import type { CardDef } from '../../src/cards/schema';
import { applyAction } from '../../src/engine/apply';
import { legalActions } from '../../src/engine/legal';
import type { GameState } from '../../src/engine/types';
import { CARD_DB } from '../../src/game/decks';
import { scenario, uid } from '../helpers/scenario';
import { act, activate, passAll, pick } from '../rules/_util';

const ordinary = (id: string, level: number): CardDef => ({
  id, name: id, kind: 'monster', monsterType: 'normal', level, atk: 800, def: 800, tags: ['hoi-ae'], effects: [],
});
const xyz: CardDef = { ...ordinary('quai-xyz-test', 0), monsterType: 'xyz', rank: 2, xyzMaterials: { count: 2 } };
const synchro: CardDef = { ...ordinary('quai-synchro-test', 4), monsterType: 'synchro' };

function finishSummon(s: GameState): GameState {
  for (let i = 0; i < 8 && s.prompt; i++) {
    const player = s.prompt.player;
    s = applyAction(s, player, legalActions(s, player)[0]).state;
  }
  expect(s.prompt).toBeNull();
  return s;
}

test('Gọi Sen kiểm tra cả trước và sau khi kích hoạt giới hạn Extra Deck', () => {
  const small = ordinary('quai-hai-sao-test', 2), large = ordinary('quai-ba-sao-test', 3);
  const s = scenario({ db: [...Object.values(CARD_DB), small, large, xyz, synchro], turn: 2,
    p0: { hand: ['goi-sen'], mmz: [{ id: small.id }, { id: small.id }, { id: large.id }], extra: [xyz.id, synchro.id] } });
  const spell = uid(s, 0, 'hand');
  const xyzAction = { type: 'extraSummon' as const, uid: uid(s, 0, 'extra'), method: 'xyz' as const };
  expect(legalActions(s, 0)).toContainEqual(xyzAction);

  const afterSpell = passAll(activate(s, 0, spell));
  expect(afterSpell.players[0].mmz.filter(u => u !== null)).toHaveLength(5);
  expect(legalActions(afterSpell, 0)).not.toContainEqual(xyzAction);
  expect(legalActions(afterSpell, 0)).toContainEqual({ type: 'extraSummon', uid: uid(s, 0, 'extra', 1), method: 'synchro' });

  const afterXyz = finishSummon(act(s, 0, xyzAction));
  expect(afterXyz.players[0].extra).not.toContain(xyzAction.uid);
  expect(legalActions(afterXyz, 0)).not.toContainEqual({ type: 'activate', uid: spell, effectIndex: 0 });
});

test('Tập hợp anh em chỉ chấp nhận cặp cùng Level', () => {
  const small = ordinary('quai-hai-sao-test', 2), large = ordinary('quai-ba-sao-test', 3);
  let s = scenario({ db: [...Object.values(CARD_DB), small, large], turn: 2,
    p0: { hand: ['tap-hop-anh-em', small.id, small.id, large.id] } });
  const [spell, a, b, c] = s.players[0].hand;
  s = passAll(activate(s, 0, spell));
  expect(s.prompt?.kind).toBe('target');
  expect(legalActions(s, 0).map(action => action.type === 'respond' ? action.choice : [])).toContainEqual([a, b]);
  expect(legalActions(s, 0).map(action => action.type === 'respond' ? action.choice : [])).not.toContainEqual([a, c]);
  expect(() => applyAction(s, 0, { type: 'respond', promptId: s.prompt!.id, choice: [a, c] })).toThrow();
  s = passAll(act(s, 0, { type: 'respond', promptId: s.prompt!.id, choice: [a, b] }));
  expect(s.players[0].mmz).toContain(a);
  expect(s.players[0].mmz).toContain(b);
  expect(s.players[0].hand).toContain(c);
});

test('Ai hỏi? chặn Bẫy úp đúng lá được chọn', () => {
  let s = scenario({ db: Object.values(CARD_DB), turn: 2,
    p0: { hand: ['ai-hoi', 'khau-nghiep'] },
    p1: { stz: [{ id: 'bo-dep', set: true, setTurn: 1 }, { id: 'bo-dep', set: true, setTurn: 1 }] } });
  const monster = uid(s, 0, 'hand'), firstTrap = uid(s, 1, 'stz'), secondTrap = uid(s, 1, 'stz', 1);
  s = passAll(act(s, 0, { type: 'normalSummon', uid: monster, tributes: [] }));
  expect(s.prompt?.kind).toBe('target');
  s = passAll(pick(s, 0, firstTrap));
  s = activate(s, 0, uid(s, 0, 'hand'));
  expect(legalActions(s, 1)).not.toContainEqual({ type: 'activate', uid: firstTrap, effectIndex: 0 });
  expect(legalActions(s, 1)).toContainEqual({ type: 'activate', uid: secondTrap, effectIndex: 0 });
});

test('Bộ nạp nhận các lá dùng giới hạn Triệu hồi và hiệu ứng V1 bổ sung', () => {
  for (const entry of cards) {
    const validated = validateCard(entry);
    if (!validated.ok) throw new Error(entry.id + ' ' + validated.errors.join(', '));
    expect(CARD_DB[entry.id]).toEqual(validated.card);
  }
});
