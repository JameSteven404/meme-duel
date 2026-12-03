import { beforeAll, expect, test } from 'vitest';
import raw from '../../docs/balance/effects-v1.json';
import type { CardDef } from '../../src/cards/schema';
import { validateCard } from '../../src/cards/validate';
import { applyAction, canActivate, currentAtk, emptyGame, legalActions, newCard } from '../../src/engine/index';
import type { Action, GameState } from '../../src/engine/types';
import { cardType } from './core.ts';
import type { CardData, OcgCore, OcgDuel, Placement, Scripts } from './core.ts';
import { basicAnswer, deckPlacements } from './demo.ts';
import { loadNodeCore, loadScripts } from './node-runtime.mjs';
import { command, integers, location, message, position, selectCards } from './wire.ts';
import type { Player, Prompt } from './wire.ts';

const burn = 'oi-doi-oi';
const search = 'hong-bien';
const trap = 'et-o-et';
const xyz = 'dong-nhu-kien';
const link = 'rep-tin-nhan';
const normal = 'vo-tri';
const tagged = 'hoi-gi-noi-nay';
const codes = {
  [burn]: 99010101, [search]: 99010102, [trap]: 99010103, [xyz]: 99010104, [link]: 99010105,
  [normal]: 99010106, [tagged]: 99010107,
};

type Id = keyof typeof codes;
const db = Object.fromEntries(Object.keys(codes).map(id => {
  const result = validateCard(raw.find(card => card.id === id));
  if (!result.ok) throw new Error('Invalid published card definition ' + id + ': ' + result.errors.join(', '));
  return [id, result.card];
})) as Record<Id, CardDef>;
const cards: CardData[] = Object.entries(db).map(([key, card]) => {
  const id = key as Id;
  const type = card.kind === 'monster' ? cardType[card.monsterType as 'normal' | 'effect' | 'xyz' | 'link'] : cardType[card.kind];
  if (!type) throw new Error('Unsupported fixture card ' + id);
  const arrowBits = { bottomLeft: 0x1, bottomRight: 0x4 };
  const markers = (card.linkArrows ?? []).reduce((mask, arrow) => {
    if (arrow !== 'bottomLeft' && arrow !== 'bottomRight') throw new Error('Unmapped fixture arrow ' + arrow);
    return mask | arrowBits[arrow];
  }, 0);
  return {
    code: codes[id], type, level: card.level ?? card.rank ?? card.linkRating,
    atk: card.atk, def: card.def, markers, setcode: card.tags.includes('ai-hoi') ? 0x1a01 : undefined,
  };
});

const scripts = ([burn, search, trap, xyz, link] as const).map(id => 'c' + codes[id] + '.lua');
let core: OcgCore;
let cardScripts: Scripts;
let rules: Scripts;
beforeAll(async () => {
  [core, cardScripts, rules] = await Promise.all([loadNodeCore(), loadScripts(...scripts), loadScripts('rules.lua')]);
});

const places = { hand: location.hand, mmz: location.monster, stz: location.spell, extra: location.extra } as const;
type Spot = { id: Id; zone: keyof typeof places; player: Player; slot?: number };
interface Scenario {
  spots: Spot[];
  lp?: [number, number];
  decks?: [Id[], Id[]];
}

function pair({ spots, lp = [8000, 8000], decks = [[normal, tagged, normal], [normal, tagged, normal]] }: Scenario,
  check: (duel: OcgDuel, state: GameState) => void): void {
  const state = emptyGame(db, 27);
  state.phase = 'main1';
  const placements: Placement[] = [];
  for (const p of [0, 1] as const) {
    state.players[p].lp = lp[p];
    state.players[p].deck = decks[p].map(id => newCard(state, id, p, 'deck', false));
    placements.push(...deckPlacements(p, decks[p].map(id => codes[id])));
  }
  for (const { id, zone, player, slot = 0 } of spots) {
    const faceUp = zone !== 'stz' && zone !== 'extra';
    const uid = newCard(state, id, player, zone, faceUp);
    if (zone === 'mmz' || zone === 'stz') state.players[player][zone][slot] = uid;
    else state.players[player][zone].push(uid);
    if (zone === 'stz') state.cards[uid].setTurn = 0;
    placements.push({ code: codes[id], player, location: places[zone], slot, position: faceUp ? position.attack : position.set });
  }
  const duel = core.duel({ seed: 27, cards, placements, lp, opening: 0, preload: rules, scripts: cardScripts });
  try { check(duel, state); } finally { duel.close(); }
}

type Decide = (prompt: Prompt) => Uint8Array;
function until<K extends Prompt['kind']>(
  duel: OcgDuel, kind: K, decide: Decide = basicAnswer, accept: (prompt: Extract<Prompt, { kind: K }>) => boolean = () => true,
  seen: number[] = [],
): Extract<Prompt, { kind: K }> {
  for (let i = 0; i < 300; i++) {
    const step = duel.step();
    for (const event of step.events) seen.push(event.kind);
    if (step.status === 'ended') throw new Error('Fixture ended before prompt ' + kind);
    if (!step.prompt) continue;
    const prompt = step.prompt;
    if (prompt.kind === kind && accept(prompt as Extract<Prompt, { kind: K }>)) {
      return prompt as Extract<Prompt, { kind: K }>;
    }
    duel.respond(decide(prompt));
  }
  throw new Error('Fixture exceeded 300 steps while looking for ' + kind);
}

function move(state: GameState, player: Player, action: Action): GameState {
  return applyAction(state, player, action).state;
}

function settle(state: GameState): GameState {
  for (let i = 0; state.prompt?.kind === 'priority'; i++) {
    if (i === 20) throw new Error('Meme Duel did not settle priority');
    state = move(state, state.prompt.player, { type: 'pass' });
  }
  return state;
}

function choose(state: GameState, ...choice: number[]): GameState {
  if (!state.prompt) throw new Error('Meme Duel has no prompt');
  return move(state, state.prompt.player, { type: 'respond', promptId: state.prompt.id, choice });
}

const hand = (id: Id, player: Player = 0): Spot => ({ id, zone: 'hand', player });
const extra = (id: Id): Spot => ({ id, zone: 'extra', player: 0 });
const monster = (id: Id, slot = 0, player: Player = 0): Spot => ({ id, zone: 'mmz', player, slot });
const lpOf = (state: GameState) => state.players.map(player => player.lp);

test('Ối dồi ôi: triệu hồi thường gây đúng 500 LP, lá đặt sẵn không kích hoạt', () => {
  pair({ spots: [hand(burn)] }, (duel, initial) => {
    const idle = until(duel, 'idle');
    expect(duel.field().map(side => side.lp)).toEqual([8000, 8000]);
    expect(idle.summon.map(c => c.code)).toEqual([codes[burn]]);
    duel.respond(command(0));
    const events: number[] = [];
    until(duel, 'idle', basicAnswer, () => true, events);
    const state = settle(move(initial, 0, { type: 'normalSummon', uid: initial.players[0].hand[0], tributes: [] }));
    expect(events).toContain(message.damage);
    expect(duel.field().map(side => side.lp)).toEqual(lpOf(state));
    expect(lpOf(state)).toEqual([8000, 7500]);
    expect(duel.card(0, location.monster, 0)?.code).toBe(codes[burn]);
  });
  pair({ spots: [monster(burn)] }, (duel, initial) => {
    until(duel, 'idle');
    expect(duel.field().map(side => side.lp)).toEqual(lpOf(initial));
    expect(lpOf(initial)).toEqual([8000, 8000]);
  });
});

test('Hóng biến: chọn đúng quái Ai Hỏi trong bộ và đưa lên tay', () => {
  pair({ spots: [hand(search)], decks: [[normal, tagged, normal], [normal]] }, (duel, initial) => {
    const idle = until(duel, 'idle');
    expect(idle.activate.map(c => c.code)).toEqual([codes[search]]);
    duel.respond(command(5));
    const selection = until(duel, 'card');
    expect(selection.cards.map(c => c.code)).toEqual([codes[tagged]]);
    duel.respond(selectCards(0));
    until(duel, 'idle');
    const taggedUid = initial.players[0].deck[1];
    let state = settle(move(initial, 0, { type: 'activate', uid: initial.players[0].hand[0], effectIndex: 0 }));
    expect(state.prompt).toMatchObject({ kind: 'target', options: [taggedUid] });
    state = settle(choose(state, taggedUid));
    expect(duel.field()[0]).toMatchObject({ hand: state.players[0].hand.length, deck: state.players[0].deck.length, grave: state.players[0].gy.length });
    expect(duel.field()[0]).toMatchObject({ hand: 1, deck: 2, grave: 1 });
    expect(duel.card(0, location.hand, 0)?.code).toBe(codes[tagged]);
    expect(state.players[0].hand).toEqual([taggedUid]);
  });
});

test('Hóng biến không có quái Ai Hỏi trong bộ', () => {
  pair({ decks: [[normal, normal], [normal]], spots: [hand(search)] }, (duel, state) => {
    expect(until(duel, 'idle').activate).toEqual([]);
    const uid = state.players[0].hand[0];
    expect(canActivate(state, 0, uid, 0)).toBe(false);
    expect(legalActions(state, 0)).not.toContainEqual({ type: 'activate', uid, effectIndex: 0 });
  });
});

test('Ét ô ét: chờ đòn đối thủ, chặn sát thương chiến đấu và trả 500 sát thương', () => {
  pair({ spots: [{ id: trap, player: 0, zone: 'stz' }, monster(normal, 0, 1)] }, (duel, initial) => {
    const idle = until(duel, 'idle');
    expect(idle.activate).toEqual([]);
    const trapUid = initial.players[0].stz[0]!;
    expect(canActivate(initial, 0, trapUid, 0)).toBe(false);
    duel.respond(command(7));
    const battle = until(duel, 'battle');
    expect(battle).toMatchObject({ player: 1, attack: [{ code: codes[normal], direct: true }] });
    duel.respond(command(1));
    const response = until(duel, 'chain', basicAnswer, prompt => prompt.activate.some(card => card.code === codes[trap]));
    expect(response.player).toBe(0);
    duel.respond(integers(response.activate.findIndex(card => card.code === codes[trap])));
    const events: number[] = [];
    until(duel, 'battle', basicAnswer, () => true, events);

    initial.turn = 2;
    initial.turnPlayer = 1;
    initial.phase = 'battle';
    initial.battleStep = 'battle';
    let state = move(initial, 1, { type: 'attack', attacker: initial.players[1].mmz[0]!, target: null });
    expect(state.prompt).toMatchObject({ kind: 'priority', player: 0 });
    state = settle(move(state, 0, { type: 'activate', uid: trapUid, effectIndex: 0 }));
    expect(events).toContain(message.attackDisabled);
    expect(duel.field().map(side => side.lp)).toEqual(lpOf(state));
    expect(lpOf(state)).toEqual([8000, 7500]);
    expect(duel.field()[0].grave).toBe(state.players[0].gy.length);
    expect(state.cards[trapUid].zone).toBe('gy');
  });
});

function summonExtra(state: GameState, method: 'xyz' | 'link', slot: number): GameState {
  const uid = state.players[0].extra[0];
  const mats = state.players[0].mmz.filter((card): card is number => card !== null);
  state = move(state, 0, { type: 'extraSummon', uid, method });
  expect(state.prompt?.kind).toBe('materials');
  state = choose(state, ...mats);
  expect(state.prompt?.kind).toBe('zone');
  state = settle(choose(state, slot));
  expect(state.cards[uid].properlySummoned).toBe(true);
  return state;
}

test('Đông như kiến: Xyz hai nguyên liệu, tháo một để phá mục tiêu và cập nhật ATK', () => {
  pair({ spots: [monster(normal), monster(normal, 1), extra(xyz), monster(tagged, 0, 1)] }, (duel, initial) => {
    expect(until(duel, 'idle').special.map(c => c.code)).toEqual([codes[xyz]]);
    duel.respond(command(1));
    const shell = until(duel, 'idle');
    let state = summonExtra(initial, 'xyz', 0);
    const boss = state.players[0].mmz[0]!;
    const target = state.players[1].mmz[0]!;
    expect(duel.card(0, location.monster, 0)).toMatchObject({
      code: codes[xyz], attack: currentAtk(state, boss), overlay: [codes[normal], codes[normal]],
    });
    expect(state.cards[boss].overlay).toHaveLength(2);
    expect(currentAtk(state, boss)).toBe(2800);
    expect(shell.activate.map(c => c.code)).toEqual([codes[xyz]]);
    duel.respond(command(5));
    const next = until(duel, 'idle');
    const ignition = db[xyz].effects.findIndex(effect => effect.type === 'ignition');
    state = move(state, 0, { type: 'activate', uid: boss, effectIndex: ignition });
    if (state.prompt?.kind === 'cost') state = choose(state, state.prompt.options[0]);
    expect(state.prompt?.kind).toBe('target');
    state = settle(choose(state, target));
    expect(duel.card(0, location.monster, 0)).toMatchObject({
      code: codes[xyz], attack: currentAtk(state, boss), overlay: [codes[normal]],
    });
    expect(state.cards[boss].overlay).toHaveLength(1);
    expect(currentAtk(state, boss)).toBe(2500);
    expect(duel.field().map(side => side.grave)).toEqual(state.players.map(side => side.gy.length));
    expect(duel.field().map(side => side.grave)).toEqual([1, 1]);
    expect(state.cards[target].zone).toBe('gy');
    expect(next.activate).toEqual([]);
    expect(canActivate(state, 0, boss, ignition)).toBe(false);
  });
  pair({ spots: [monster(normal), monster(burn, 1), extra(xyz)] }, (duel, state) => {
    expect(until(duel, 'idle').special).toEqual([]);
    expect(legalActions(state, 0).some(action => action.type === 'extraSummon')).toBe(false);
  });
});

test.each([tagged, normal] as const)('Rep tin nhắn: Link vào Extra Monster Zone với nguyên liệu %s', (material) => {
  pair({ spots: [monster(normal), monster(material, 1), extra(link)] }, (duel, initial) => {
    expect(until(duel, 'idle').special.map(c => c.code)).toEqual([codes[link]]);
    duel.respond(command(1));
    until(duel, 'idle');
    const state = summonExtra(initial, 'link', 5);
    expect(duel.card(0, location.monster, 5)).toMatchObject({ code: codes[link], attack: 1700 });
    expect(state.cards[state.emz[0]!].defId).toBe(link);
    expect(duel.field()[0]).toMatchObject({ hand: state.players[0].hand.length, grave: state.players[0].gy.length, extra: 0 });
    expect(duel.field()[0]).toMatchObject({ hand: material === tagged ? 1 : 0, grave: 2 });
    if (material === tagged) {
      expect(duel.card(0, location.hand, 0)?.code).toBe(codes[normal]);
      expect(state.cards[state.players[0].hand[0]].defId).toBe(normal);
    }
  });
});
