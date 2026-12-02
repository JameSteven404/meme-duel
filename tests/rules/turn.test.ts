// AUDIT §1 Lượt và pha; §11 giới hạn tay.
// Import createGame từ setup.ts, không qua src/engine/index.ts: nạp index trước apply.ts thì legal.ts gặp vòng import
// (`own is not a function`), xem BUGS.md B-12.
import { legalActions } from '../../src/engine/legal';
import { createGame } from '../../src/engine/setup';
import { scenario, uid } from '../helpers/scenario';
import { act, DB, FILLERS, fillerDeck, next, pass, pick } from './_util';

const db = Object.fromEntries([...DB, ...FILLERS].map(c => [c.id, c]));

// [PR] "Draw Phase … The player who goes first does not draw on their first turn"; [YP] Turn – lượt đầu vẫn có Draw Phase và Standby Phase.
test('§1.1 người đi trước không bốc ở lượt 1, người đi sau bốc ở lượt 2', () => {
  let s = createGame({ decks: [fillerDeck(), fillerDeck()], seed: 7, db });
  expect(s.players[0].hand.length).toBe(5);
  while (s.turn === 1) s = next(s);
  expect([s.turn, s.turnPlayer, s.players[1].hand.length]).toEqual([2, 1, 6]);
});

// [PR]: lượt nào cũng có Draw Phase → Standby Phase → Main Phase 1; lượt 1 chỉ bỏ việc bốc. [MD] lượt 1 vẫn qua "Standby Phase".
it.fails('§1.2 lượt 1 vẫn có Standby Phase (hiệu ứng "trong Standby Phase" dùng được ở lượt 1)', () => {
  const s = createGame({ decks: [fillerDeck(), fillerDeck()], seed: 7, db });
  expect(s.phase === 'draw' || s.phase === 'standby' || s.log.some(l => l.includes('Chuẩn bị'))).toBe(true);
});

// [PR] "Battle Phase … the player who goes first cannot conduct their Battle Phase on their first turn";
// [PR] Main Phase 2 "If you do not conduct your Battle Phase, you skip Main Phase 2"; [MD] lượt 1: Main 1 → End.
it.fails('§1.3 lượt 1 không có Battle Phase nên cũng không có Main Phase 2: Main 1 → End', () => {
  const s = next(scenario({ db: DB, turn: 1, phase: 'main1' }));
  expect(s.phase).toBe('end');
});

// [PR]; [MD] nút "End Phase" ngay từ Main Phase 1 (bỏ qua Battle Phase và Main Phase 2).
test('§1.4 từ Main Phase 1 (lượt ≥ 2) có cách đi thẳng tới End Phase, không phải vào Battle Phase', () => {
  const s = scenario({
    db: DB, turn: 3, phase: 'main1', p0: { mmz: [{ id: 'vo-tri' }] },
    p1: { stz: [{ id: 'r-destroy-trap', set: true, setTurn: 1 }] },
  });
  const end = { type: 'nextPhase', to: 'end' } as const;
  expect(legalActions(s, 0)).toContainEqual(end);
  const response = act(s, 0, end);
  expect(response.prompt).toMatchObject({ kind: 'priority', player: 1 });
  expect(pass(response, 1).phase).toBe('end');
});

// [PR] Battle Phase gồm Start Step → Battle Step → Damage Step → End Step; [YP] End Step.
it.fails('§1.5 Battle Phase có End Step trước khi sang Main Phase 2', () => {
  let s = scenario({ db: DB, turn: 3, phase: 'battle' });
  s.battleStep = 'battle';
  s = next(s);
  expect([s.phase, s.battleStep]).toEqual(['battle', 'end']);
});

test('§1.6 thứ tự pha lượt ≥ 2: Draw → Standby → Main 1 → Battle → Main 2 → End → lượt sau', () => {
  let s = scenario({ db: DB, turn: 2, turnPlayer: 1, phase: 'draw', p1: { deck: ['vo-tri', 'vo-tri'] }, p0: { deck: ['vo-tri'] } });
  const seen: string[] = [s.phase];
  while (s.turn === 2) { s = next(s); seen.push(s.turn === 2 ? s.phase : `turn${s.turn}`); }
  expect(seen.filter((x, i) => x !== seen[i - 1])).toEqual(['draw', 'standby', 'main1', 'battle', 'main2', 'end', 'turn3']);
});

// [PR] End Phase: "if you have more than 6 cards in your hand, discard until you have 6".
test('§11.1 cuối End Phase tay 8 lá → bỏ 2 lá do mình chọn; tay 6 lá thì không bỏ', () => {
  const hand = ['vo-tri', 'vo-tri', 'vo-tri', 'thi', 'thi', 'thi', 'bao-thu', 'bao-thu'];
  let s = next(scenario({ db: DB, turn: 3, phase: 'end', p0: { hand }, p1: { deck: ['vo-tri'] } }));
  expect(s.prompt).toMatchObject({ kind: 'discard', player: 0, min: 2, max: 2 });
  const [a, b] = [uid(s, 0, 'hand', 0), uid(s, 0, 'hand', 7)];
  s = pick(s, 0, a, b);
  expect([s.players[0].hand.length, s.cards[a].zone, s.turn]).toEqual([6, 'gy', 4]);
  const t = next(scenario({ db: DB, turn: 3, phase: 'end', p0: { hand: hand.slice(0, 6) }, p1: { deck: ['vo-tri'] } }));
  expect([t.prompt, t.turn]).toEqual([null, 4]);
});

// [PR]: giới hạn tay chỉ xét ở End Phase của chính mình; lượt đối thủ không bỏ.
test('§11.2 tay > 6 trong lượt đối thủ thì không phải bỏ', () => {
  const hand = Array(8).fill('vo-tri');
  const s = next(scenario({ db: DB, turn: 3, phase: 'end', p1: { hand }, p0: { deck: ['vo-tri'] } }));
  expect([s.prompt, s.players[1].hand.length]).toEqual([null, 8]);
});
