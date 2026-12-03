import type { CardDef } from '../cards/schema';
import { nextRandom, shuffle } from '../engine/rng';
import { emptyGame, newCard } from '../engine/setup';
import type { CardInst, GameState, PlayerId, Zone } from '../engine/types';
import type { PlayerView } from '../engine/view';
import { isExtraDeckMonster } from '../engine/zones';

export type Catalogue = Readonly<Record<string, CardDef>>;
export const seats = [0, 1] as const;
export const other = (p: PlayerId): PlayerId => p === 0 ? 1 : 0;

const unknownMonster: CardDef = {
  id: '@bot-monster', name: 'Quái chưa lộ', kind: 'monster', monsterType: 'normal',
  level: 4, atk: 1450, def: 1600, tags: [], effects: [],
};
const unknownSpell: CardDef = { id: '@bot-spell', name: 'Phép/Bẫy chưa lộ', kind: 'spell', tags: [], effects: [] };
const unknownField: CardDef = { ...unknownSpell, id: '@bot-field', subtype: 'field' };
const unknownExtra: CardDef = {
  ...unknownMonster, id: '@bot-extra', monsterType: 'fusion', level: 12, fusionMaterials: [{ filter: { kind: 'monster' }, count: 12 }],
};
const template = emptyGame({}, 0);
const blank = template.cards[newCard(template, unknownMonster.id, 0, 'deck', false)];

type Guess = (owner: PlayerId, zone: Zone) => CardDef;

const fallback: Guess = (_owner, zone) => zone === 'stz' ? unknownSpell
  : zone === 'field' ? unknownField : zone === 'extra' ? unknownExtra : unknownMonster;

function visibleDef(view: PlayerView, db: Catalogue, uid: number): CardDef | undefined {
  const card = view.cards[uid];
  if (card && !('hidden' in card)) return card.tokenDef ?? db[card.defId];
  const choice = view.choiceCards?.[uid];
  return choice === undefined ? undefined : db[choice];
}

interface Pool { main: CardDef[]; monsters: CardDef[]; backrow: CardDef[]; field: CardDef[]; extra: CardDef[] }
const pools = new WeakMap<Catalogue, Pool>();

function sampleCandidates(view: PlayerView, db: Catalogue, random: () => number): Guess {
  let pool = pools.get(db);
  if (!pool) {
    const defs = Object.values(db).sort((a, b) => a.id.localeCompare(b.id, 'en'));
    pool = {
      main: defs.filter(d => !isExtraDeckMonster(d)),
      monsters: defs.filter(d => d.kind === 'monster' && !isExtraDeckMonster(d) && (d.level ?? 0) < 9),
      backrow: defs.filter(d => d.kind === 'trap' || d.subtype === 'quickplay'),
      field: defs.filter(d => d.subtype === 'field'), extra: defs.filter(isExtraDeckMonster),
    };
    pools.set(db, pool);
  }
  const counts = seats.map(() => new Map<string, number>());
  const tags = seats.map(() => new Map<string, number>());
  for (const card of Object.values(view.cards)) {
    if ('hidden' in card || card.token) continue;
    const count = counts[card.owner];
    count.set(card.defId, (count.get(card.defId) ?? 0) + 1);
    const seen = tags[card.owner];
    for (const tag of db[card.defId]?.tags ?? []) if (tag !== 'trung-lap') seen.set(tag, (seen.get(tag) ?? 0) + 1);
  }
  const weighted = tags.map(seen => {
    const weights = (d: CardDef) => 1 + Math.min(12, Math.max(0, ...d.tags.map(tag => seen.get(tag) ?? 0)) * 3);
    return Object.fromEntries(Object.entries(pool!).map(([zone, defs]) => [zone, defs.flatMap((d: CardDef) => Array<CardDef>(weights(d)).fill(d))])) as Pool;
  });
  return (p, zone) => {
    const kind = zone === 'mmz' || zone === 'emz' ? 'monsters' : zone === 'stz' ? 'backrow' : zone === 'field' || zone === 'extra' ? zone : 'main';
    const cards = weighted[p][kind];
    const count = counts[p];
    for (let tries = 0; tries < 8 && cards.length; tries++) {
      const d = cards[Math.floor(random() * cards.length)];
      const n = count.get(d.id) ?? 0;
      if (n >= (d.limit ?? 3)) continue;
      count.set(d.id, n + 1);
      return d;
    }
    return fallback(p, zone);
  };
}

/** Dựng một bàn giả từ thông tin đã thấy. Không nhận GameState, seed ván hay danh sách bộ của bất kỳ bên nào. */
export function model(view: PlayerView, p: PlayerId, catalogue: Catalogue, sampleSeed?: number): GameState {
  const { choiceCards: _choices, cards: _cards, ...visible } = view;
  let rng = sampleSeed ?? 0;
  const random = () => {
    const [value, next] = nextRandom(rng);
    rng = next;
    return value;
  };
  const guess = sampleSeed === undefined ? fallback : sampleCandidates(view, catalogue, random);
  const state: GameState = { ...visible, cards: {}, db: {}, log: [], rng: 0, seed: 0 };
  const put = (uid: number | null, owner: PlayerId, zone: Zone) => {
    if (uid === null || state.cards[uid]) return;
    const shown = view.cards[uid];
    const known = visibleDef(view, catalogue, uid);
    const def = known ?? guess(owner, zone);
    if (!shown || 'hidden' in shown) {
      const monster = zone === 'mmz' || zone === 'emz';
      state.cards[uid] = {
        ...blank, uid, owner, controller: owner, zone, defId: def.id, faceUp: zone === 'hand' || zone === 'gy' || zone === 'overlay',
        position: monster ? 'def' : 'atk', setTurn: monster || zone === 'stz' ? view.turn - 1 : null,
      };
    } else state.cards[uid] = shown;
    if (!state.cards[uid].token) state.db[def.id] = def;
  };
  for (const owner of seats) {
    const side = view.players[owner];
    for (const zone of ['mmz', 'stz', 'hand', 'extra', 'gy', 'banished', 'deck'] as const)
      for (const uid of side[zone]) put(uid, owner, zone);
    put(side.field, owner, 'field');
  }
  for (const uid of view.emz) put(uid, other(p), 'emz');
  for (const c of Object.values(state.cards)) for (const uid of c.overlay) put(uid, c.owner, 'overlay');
  for (const uid of Object.keys(view.cards).map(Number)) put(uid, other(p), 'overlay');

  // Cả hai bộ đều được tráo trong mỗi thế giả, kể cả khi uid của lá từng lộ đã biết.
  state.players = view.players.map(side => {
    const [deck, next] = shuffle(side.deck, rng);
    rng = next;
    return { ...side, deck };
  }) as GameState['players'];
  state.rng = rng;
  return state;
}

export function isHandTrap(def: CardDef): boolean {
  return def.kind === 'monster' && def.effects.some(effect => effect.type === 'quick' && (
    Array.isArray(effect.from) ? effect.from.includes('hand') : effect.from === 'hand'
  ));
}
