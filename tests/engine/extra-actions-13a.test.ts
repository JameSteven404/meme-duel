import type { CardDef } from '../../src/cards/schema';
import { validateCard } from '../../src/cards/validate';
import { legalActions } from '../../src/engine';
import { CARD_DB } from '../../src/game/decks';
import { scenario, uid } from '../helpers/scenario';
import { act, activate, passAll, pick } from '../rules/_util';

const spell = (id: string, effect: CardDef['effects'][number]): CardDef => ({
  id, name: id, kind: 'spell', subtype: 'normal', tags: [], effects: [effect],
});
const flip: CardDef = {
  id: 'test-flip-for-effect', name: 'Lá thử Lật', kind: 'monster', monsterType: 'effect', level: 4,
  atk: 500, def: 500, tags: [], effects: [{ type: 'flip', actions: [{ type: 'heal', amount: 100 }] }],
};
const reveal = spell('test-reveal-then-draw', { type: 'activate', actions: [
  { type: 'putOnTop', chooseOnResolve: true, revealAndShuffle: true, target: { select: 'chosen', filter: { zone: 'deck', side: 'self', kind: 'monster' } } },
  { type: 'draw' },
] });
const place = spell('test-place-in-extra', { type: 'activate', actions: [
  { type: 'placeFaceUpExtra', chooseOnResolve: true, target: { select: 'chosen', filter: { zone: 'deck', side: 'self', pendulum: true } } },
  { type: 'draw', requiresPreviousEvent: 'movedToExtraFaceUp' },
] });
const turnUp = spell('test-flip-face-up', { type: 'activate', actions: [
  { type: 'flipUp', target: { select: 'all', filter: { zone: 'mmz', side: 'self', faceUp: false } } },
] });
const guard: CardDef = {
  id: 'test-only-direct', name: 'Lá thử đánh trực tiếp', kind: 'trap', subtype: 'normal', tags: [],
  effects: [{ type: 'activate', when: { event: 'attackDeclared', by: 'opponent', direct: true }, actions: [{ type: 'negateAttack' }] }],
};
const db = [...Object.values(CARD_DB), flip, reveal, place, turnUp, guard];

test('lật ngửa ở thế thủ chạy hiệu ứng Lật và không tính là Triệu hồi lật', () => {
  let s = scenario({ db, p0: { hand: [turnUp.id], mmz: [{ id: flip.id, faceDown: true }] } });
  const [monster, source] = [uid(s, 0, 'mmz'), uid(s, 0, 'hand')];
  s = passAll(activate(s, 0, source));
  expect(s.cards[monster]).toMatchObject({ faceUp: true, position: 'def', summonedTurn: null });
  expect(s.players[0].lp).toBe(8100);
});

test('đưa đúng Pendulum từ bộ vào Extra Deck ngửa trước khi bốc', () => {
  let s = scenario({ db, p0: { hand: [place.id], deck: ['vo-tri', 'miku-xoay-hanh-la'] } });
  const [source, monster] = [uid(s, 0, 'hand'), uid(s, 0, 'deck', 1)];
  expect(s.db[s.cards[monster].defId].pendulum).toBe(true);
  s = passAll(activate(s, 0, source));
  expect(s.prompt?.options).toEqual([monster]);
  s = pick(s, 0, monster);
  expect(s.players[0].extra).toEqual([monster]);
  expect(s.cards[monster].faceUp).toBe(true);
  expect(s.players[0].hand).toHaveLength(1);
});

test('sau khi công khai và xáo, vẫn bốc đúng lá đã chọn đặt lên đỉnh', () => {
  let s = scenario({ db, p0: { hand: [reveal.id], deck: ['vo-tri', 'ban-nhau-thieu-mot-nguoi', 'vo-tri'] } });
  const [source, monster] = [uid(s, 0, 'hand'), uid(s, 0, 'deck', 1)];
  const rng = s.rng;
  s = passAll(activate(s, 0, source));
  s = pick(s, 0, monster);
  expect(s.players[0].hand).toEqual([monster]);
  expect(s.rng).not.toBe(rng);
  expect(s.log.some(l => l.includes('cho xem') && l.includes(s.db[s.cards[monster].defId].name))).toBe(true);
});

test('bẫy đánh trực tiếp chỉ mở cửa sổ nếu đối thủ đánh vào LP', () => {
  expect(validateCard(guard).ok).toBe(true);
  for (const direct of [false, true]) {
    let s = scenario({ db, turn: 2, phase: 'battle', turnPlayer: 1,
      p0: { stz: [{ id: guard.id, set: true, setTurn: 1 }], mmz: direct ? [] : [{ id: 'vo-tri' }] },
      p1: { mmz: [{ id: 'ban-nhau-thieu-mot-nguoi' }] } });
    s.battleStep = 'battle';
    const source = uid(s, 0, 'stz');
    s = act(s, 1, { type: 'attack', attacker: uid(s, 1, 'mmz'), target: s.players[0].mmz[0] });
    expect(legalActions(s, 0).some(a => a.type === 'activate' && a.uid === source)).toBe(direct);
  }
});
