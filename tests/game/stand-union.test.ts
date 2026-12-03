import cards from '../../docs/balance/effects-expansion/stand-union.json';
import type { CardDef } from '../../src/cards/schema';
import { validateCard } from '../../src/cards/validate';
import { legalAttackChoices } from '../../src/engine/battle';
import { resolveDamage } from '../../src/engine/damage';
import { currentAtk } from '../../src/engine/continuous';
import { legalActions } from '../../src/engine/legal';
import { CARD_DB } from '../../src/game/decks';
import { scenario, uid } from '../helpers/scenario';
import { act, activate, passAll, pick } from '../rules/_util';

const destroy: CardDef = {
  id: 'kiem-thu-pha-stand', name: 'Thử phá Người dùng', kind: 'spell', subtype: 'normal', tags: [],
  effects: [{ type: 'activate', target: { select: 'chosen', filter: { side: 'opponent', zone: 'mmz' } },
    actions: [{ type: 'destroy', target: { select: 'chosen' } }] }],
};
const stand = 'ora-ora-ora';
const wielder = 'yare-yare-daze';
const star = 'yare-yare-star-platinum';
const library = [...Object.values(CARD_DB), destroy];
const option = (s: ReturnType<typeof scenario>, player: 0 | 1, u: number) => {
  const action = legalActions(s, player).find(a => a.type === 'activate' && a.uid === u);
  if (!action || action.type !== 'activate') throw new Error('Không có hiệu ứng Union hợp lệ.');
  return activate(s, player, action.uid, action.effectIndex);
};

test('Stand tới từ tay một lần mỗi lượt và bị phá thay người dùng', () => {
  let s = scenario({ db: library, turn: 2, p0: {
    hand: [stand, 'muda-muda-muda'], mmz: [{ id: wielder }, { id: wielder }],
  }, p1: { hand: [destroy.id], deck: ['vo-tri'] } });
  const u = uid(s, 0, 'hand'), second = uid(s, 0, 'hand', 1), host = uid(s, 0, 'mmz');
  const base = currentAtk(s, host);
  s = passAll(pick(option(s, 0, u), 0, host));
  expect(s.cards[u]).toMatchObject({ zone: 'stz', equippedTo: host });
  expect(currentAtk(s, host)).toBe(base + 500);
  expect(legalActions(s, 0).some(a => a.type === 'activate' && [u, second].includes(a.uid))).toBe(false);
  s = passAll(act(s, 0, { type: 'nextPhase', to: 'end' }));
  for (let step = 0; step < 3; step++) s = passAll(act(s, s.turnPlayer, { type: 'nextPhase' }));
  s = passAll(pick(activate(s, 1, uid(s, 1, 'hand')), 1, host));
  expect(s.cards[host].zone).toBe('mmz');
  expect(s.cards[u].zone).toBe('gy');
  expect(currentAtk(s, host)).toBe(base);
});

test('Link Stand dùng đúng cặp gắn với nhau và gửi từng nguyên liệu một lần', () => {
  let s = scenario({ db: library, turn: 2, p0: {
    hand: [stand], mmz: [{ id: wielder }, { id: wielder }], extra: [star],
  } });
  const u = uid(s, 0, 'hand'), host = uid(s, 0, 'mmz'), other = uid(s, 0, 'mmz', 1), summon = uid(s, 0, 'extra');
  s = passAll(pick(option(s, 0, u), 0, host));
  s = act(s, 0, { type: 'extraSummon', method: 'link', uid: summon });
  expect(s.prompt).toMatchObject({ kind: 'materials', options: [host, u].sort((a, b) => a - b), min: 2, max: 2 });
  expect(s.prompt?.options).not.toContain(other);
  s = pick(s, 0, host, u);
  if (s.prompt?.kind === 'zone') s = pick(s, 0, s.prompt.options[0]);
  s = passAll(s);
  expect(s.players[0].gy.filter(card => card === host || card === u)).toEqual([u, host]);
  expect(s.cards[summon].summonMaterials).toEqual([host, u]);
  expect(s.eventsThisStep.filter(event => event.type === 'usedAsMaterial').map(event => event.card)).toEqual([u, host]);
});

test('Star Platinum phải chỉ vào Người dùng mới được đánh', () => {
  const left = scenario({ db: library, turn: 2, phase: 'battle',
    p0: { emz: [{ id: star }], mmz: [null, null, { id: wielder }] }, p1: { mmz: [{ id: 'vo-tri' }] },
  });
  const attacker = uid(left, 0, 'emz');
  expect(legalAttackChoices(left, 0, attacker)).toEqual([uid(left, 1, 'mmz')]);
  const right = scenario({ db: library, turn: 2, phase: 'battle',
    p0: { emz: [{ id: star }], mmz: [null, { id: wielder }] }, p1: { mmz: [{ id: 'vo-tri' }] },
  });
  expect(legalAttackChoices(right, 0, uid(right, 0, 'emz'))).toEqual([]);
});

test('Dojyaaa~n có thể giữ Trang bị và thay người dùng bằng quái cùng tên', () => {
  const equip = 'dojyaaa-n';
  let s = scenario({ db: library, turn: 2,
    p0: { hand: [equip], mmz: [{ id: wielder }], deck: [wielder] }, p1: { hand: [destroy.id], deck: ['vo-tri'] },
  });
  const u = uid(s, 0, 'hand'), host = uid(s, 0, 'mmz'), other = uid(s, 0, 'deck');
  s = passAll(pick(option(s, 0, u), 0, host));
  s = passAll(act(s, 0, { type: 'nextPhase', to: 'end' }));
  for (let step = 0; step < 3; step++) s = passAll(act(s, s.turnPlayer, { type: 'nextPhase' }));
  s = passAll(pick(activate(s, 1, uid(s, 1, 'hand')), 1, host));
  expect(s.prompt).toMatchObject({ kind: 'target', player: 0, min: 0, options: [other] });
  const replace = passAll(pick(s, 0, other));
  expect(replace.cards[host].zone).toBe('gy');
  expect(replace.cards[other].zone).toBe('mmz');
  expect(replace.cards[u].equippedTo).toBe(other);
  const decline = passAll(pick(s, 0));
  expect(decline.cards[host].zone).toBe('mmz');
  expect(decline.cards[u].zone).toBe('gy');
});

test('Toki wo Tomare giữ trần sát thương chiến đấu trên toàn lượt', () => {
  let s = scenario({ db: library, turn: 2, p0: {
    hand: ['toki-wo-tomare'], emz: [{ id: 'za-warudo' }],
  } });
  s = passAll(activate(s, 0, uid(s, 0, 'hand')));
  for (const amount of [3200, 1900, 2000]) resolveDamage(s, 1, amount, 'battle', 0);
  expect(s.players[1].lp).toBe(4000);
  expect(s.players[0].skippedBattleTurns).toEqual([4]);
  expect(s.players[1].battleActivationLocks).toEqual(['monster', 'spell', 'trap']);
});

test('mọi lá từ đợt Stand nạp đúng định nghĩa', () => {
  expect(cards.length).toBeGreaterThan(0);
  for (const card of cards) {
    const result = validateCard(card);
    expect(result.ok, result.ok ? card.id : card.id + ': ' + result.errors.join(', ')).toBe(true);
    if (result.ok) expect(CARD_DB[card.id]).toEqual(result.card);
  }
});
