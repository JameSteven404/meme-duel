import { attackLimit } from '../../src/engine/battle';
import { currentAtk } from '../../src/engine/continuous';
import { countersOn } from '../../src/engine/effects/counters';
import { kindOf } from '../../src/engine/effects/filter';
import { legalActions } from '../../src/engine/legal';
import type { GameState, Phase } from '../../src/engine/types';
import { CARD_DB_ALL as CARD_DB } from '../../src/game/decks';
import { scenario, uid } from '../helpers/scenario';
import { act, activate, next, passAll, pick, RULE_CARDS } from '../rules/_util';

const db = [...Object.values(CARD_DB).filter(card => card.tags.includes('lol')), ...RULE_CARDS];
const rift = 'khe-nut-trieu-hoi';
const riftMinions = (s: GameState) => s.players[0].mmz.filter((u): u is number => u !== null && !!s.cards[u].token);

function advance(s: GameState, turn: number, phase: Phase): GameState {
  for (let i = 0; i < 18 && (s.turn !== turn || s.phase !== phase); i++) s = passAll(next(s));
  expect([s.turn, s.phase]).toEqual([turn, phase]);
  return s;
}

test('LoL: Khe Nứt sinh Lính, tế hai Lính gọi Darius và nối ba đòn đánh', () => {
  let s = scenario({ db, turn: 2, phase: 'draw',
    p0: { field: rift, hand: ['darius-up-ro', 'r-l7'], deck: ['ezreal-mains', 'demacia'] },
    p1: { deck: ['r-zero'], mmz: Array.from({length: 3}, () => ({ id: 'r-zero', pos: 'def' })) } });
  const [darius, outsider] = s.players[0].hand;
  s = advance(s, 2, 'standby');
  expect(riftMinions(s)).toHaveLength(1);
  s = advance(s, 4, 'main1');
  const tributes = riftMinions(s);
  expect(tributes).toHaveLength(2);
  expect(legalActions(s, 0)).not.toContainEqual({ type: 'normalSummon', uid: outsider, tributes });
  expect(legalActions(s, 0)).toContainEqual({ type: 'normalSummon', uid: darius, tributes });
  s = passAll(act(s, 0, { type: 'normalSummon', uid: darius, tributes }));
  expect(riftMinions(s)).toHaveLength(0);
  s = advance(s, 4, 'battle');
  const defenders = s.players[1].mmz.filter(u => u !== null);
  for (const target of defenders) s = passAll(act(s, 0, { type: 'attack', attacker: darius, target }));
  expect(s.players[1].mmz.every(u => u === null)).toBe(true);
  expect(s.players[0].battleKills?.lol).toBe(3);
  expect(attackLimit(s, darius)).toBe(3);
  expect(legalActions(s, 0).find(a => a.type === 'attack')).toBeUndefined();
});

test('LoL: Gank chỉ dùng một lần, Rengar đánh với +800 rồi lặn lại vào bụi', () => {
  let s = scenario({ db, turn: 2,
    p0: { mmz: [{ id: 'rengar-nhay-tu-bui', faceDown: true }, { id: 'lee-sin-da-nguoc', faceDown: true }] },
    p1: { mmz: [{ id: 'r-l5' }] } });
  const [rengar, lee] = [uid(s, 0, 'mmz'), uid(s, 0, 'mmz', 1)];
  s = advance(s, 2, 'battle');
  expect(legalActions(s, 0)).toContainEqual({ type: 'activate', uid: rengar, effectIndex: 0 });
  s = passAll(activate(s, 0, rengar));
  expect(s.cards[rengar]).toMatchObject({ faceUp: true, position: 'atk', gankedTurn: 2, summonedTurn: null });
  expect(legalActions(s, 0)).not.toContainEqual({ type: 'activate', uid: lee, effectIndex: 0 });
  s = passAll(act(s, 0, { type: 'attack', attacker: rengar, target: uid(s, 1, 'mmz') }));
  expect(s.players[1].lp).toBe(7500);
  expect(s.cards[rengar]).toMatchObject({ faceUp: false, position: 'def' });
});

test('LoL: Yuumi trang bị từ tay rồi về tay khi đồng đội rời sân', () => {
  let s = scenario({ db, turn: 2, p0: { hand: ['yuumi-bam-dong-doi'], mmz: [{ id: 'ezreal-mains' }] },
    p1: { stz: [{ id: 'r-destroy-trap', set: true, setTurn: 0 }] } });
  const cat = uid(s, 0, 'hand'), ezreal = uid(s, 0, 'mmz'), trap = uid(s, 1, 'stz');
  s = activate(s, 0, cat);
  s = pick(s, 0, ezreal);
  s = passAll(s);
  expect(s.cards[cat]).toMatchObject({ zone: 'stz', equippedTo: ezreal });
  expect(kindOf(s, cat)).toBe('spell');
  expect(currentAtk(s, ezreal)).toBe(2100);
  s = advance(s, 2, 'battle');
  s = act(s, 0, { type: 'attack', attacker: ezreal, target: null });
  if (s.prompt?.player === 0) s = act(s, 0, { type: 'pass' });
  s = passAll(pick(activate(s, 1, trap), 1, ezreal));
  expect(s.cards[ezreal].zone).toBe('gy');
  expect(s.cards[cat]).toMatchObject({ zone: 'hand', equippedTo: null });
});

test('LoL: tự farm dùng đúng Token Lính để tích Vàng trên Khe Nứt', () => {
  let s = scenario({ db, turn: 2, phase: 'draw', p0: { field: rift } });
  s = advance(s, 2, 'main1');
  const field = uid(s, 0, 'field');
  const minion = uid(s, 0, 'mmz');
  s = passAll(pick(activate(s, 0, field, 2), 0, minion));
  expect(countersOn(s.cards[field], 'vang')).toBe(1);
  expect(s.cards[minion]).toBeUndefined();
});
