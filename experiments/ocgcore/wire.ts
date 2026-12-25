// Wire layouts are from playerop.cpp, ocgapi.cpp and card.cpp at the pinned core commit.
export type Player = 0 | 1;
export const location = { deck: 1, hand: 2, monster: 4, spell: 8, grave: 16, extra: 64 } as const;
export const position = { attack: 1, defense: 4, set: 8 } as const;

export interface Place { player: Player; location: number; slot: number }
interface Choice extends Place { code: number }
export type Prompt = { player: Player } & (
  | { kind: 'idle'; summon: Choice[]; special: Choice[]; setSpell: Choice[]; activate: Choice[]; battle: boolean; end: boolean }
  | { kind: 'battle'; attack: (Choice & { direct: boolean })[]; main2: boolean; end: boolean }
  | { kind: 'chain'; activate: Choice[]; forced: boolean }
  | { kind: 'card'; cards: Choice[]; min: number; max: number; cancelable: boolean }
  | { kind: 'one'; cards: Choice[]; done: boolean }
  | { kind: 'place'; places: Place[]; count: number }
  | { kind: 'position'; options: number }
  | { kind: 'yesNo'; code?: number }
  | { kind: 'sort' }
);

export interface CoreEvent { kind: number; data: Uint8Array }
export const message = {
  retry: 1, win: 5, battle: 10, idle: 11, effectYesNo: 12, yesNo: 13, card: 15, chain: 16, tribute: 20, sortChain: 21, oneByOne: 26,
  place: 18, position: 19, disableField: 24, turn: 40, phase: 41, summoned: 61, specialSummoned: 63,
  chaining: 70, draw: 90, damage: 91, attack: 110, attackDisabled: 112,
} as const;

export class Reader {
  private offset = 0;
  private view: DataView;
  private bytes: Uint8Array;

  constructor(bytes: Uint8Array) {
    this.bytes = bytes;
    this.view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  }

  get remaining(): number { return this.bytes.length - this.offset; }

  private advance(size: number): number {
    if (size < 0 || size > this.remaining) throw new Error('Truncated ocgcore message');
    const start = this.offset;
    this.offset += size;
    return start;
  }

  skip(size: number): void { this.advance(size); }
  u8(): number { return this.view.getUint8(this.advance(1)); }
  u16(): number { return this.view.getUint16(this.advance(2), true); }
  u32(): number { return this.view.getUint32(this.advance(4), true); }
  i32(): number { return this.view.getInt32(this.advance(4), true); }
  take(size: number): Uint8Array {
    const start = this.advance(size);
    return this.bytes.subarray(start, start + size);
  }
  player(): Player {
    const p = this.u8();
    if (p !== 0 && p !== 1) throw new Error('Invalid player ' + p);
    return p;
  }
  list<T>(minBytes: number, read: () => T): T[] {
    const count = this.u32();
    if (count > this.remaining / minBytes) throw new Error('Invalid ocgcore list length');
    return Array.from({ length: count }, read);
  }
}

export function decodeEvents(bytes: Uint8Array): CoreEvent[] {
  const reader = new Reader(bytes);
  const events: CoreEvent[] = [];
  while (reader.remaining) {
    const packet = new Reader(reader.take(reader.u32()));
    events.push({ kind: packet.u8(), data: packet.take(packet.remaining) });
  }
  return events;
}

export function decodePrompt({ kind, data }: CoreEvent): Prompt {
  const reader = new Reader(data);
  const player = reader.player();
  const choice = (short = false): Choice => ({
    code: reader.u32(), player: reader.player(), location: reader.u8(), slot: short ? reader.u8() : reader.u32(),
  });
  const activation = (chain: boolean): Choice => {
    const c = choice();
    if (chain) reader.skip(4); // position from loc_info
    reader.skip(9); // 64-bit description and client mode
    return c;
  };
  switch (kind) {
    case message.idle: {
      const summon = reader.list(10, () => choice());
      const special = reader.list(10, () => choice());
      reader.list(7, () => choice(true)); // change battle position
      reader.list(10, () => choice()); // set a monster
      const setSpell = reader.list(10, () => choice());
      const activate = reader.list(19, () => activation(false));
      const battle = !!reader.u8();
      const end = !!reader.u8();
      reader.skip(1); // shuffle hand
      return { kind: 'idle', player, summon, special, setSpell, activate, battle, end };
    }
    case message.battle: {
      reader.list(19, () => activation(false));
      const attack = reader.list(8, () => ({ ...choice(true), direct: !!reader.u8() }));
      return { kind: 'battle', player, attack, main2: !!reader.u8(), end: !!reader.u8() };
    }
    case message.chain: {
      reader.skip(1); // special count
      const forced = !!reader.u8();
      reader.skip(8); // timing hints
      return { kind: 'chain', player, forced, activate: reader.list(23, () => activation(true)) };
    }
    case message.card: {
      const cancelable = !!reader.u8();
      const min = reader.u32();
      const max = reader.u32();
      const cards = reader.list(14, () => {
        const c = choice();
        reader.skip(4); // position from loc_info
        return c;
      });
      return { kind: 'card', player, cards, min, max, cancelable };
    }
    case message.tribute: {
      const cancelable = !!reader.u8();
      const min = reader.u32();
      const max = reader.u32();
      const cards = reader.list(11, () => { const c = choice(); reader.skip(1); return c; });
      return { kind: 'card', player, cards, min, max, cancelable };
    }
    // Chọn từng lá một, ví dụ hiến tế khi sân đã đầy.
    case message.oneByOne: {
      const done = !!reader.u8();
      reader.skip(9); // cancelable, min, max
      const cards = reader.list(14, () => { const c = choice(); reader.skip(4); return c; });
      return { kind: 'one', player, cards, done };
    }
    case message.sortChain: return { kind: 'sort', player };
    case message.place:
    case message.disableField: {
      const count = reader.u8();
      const blocked = reader.u32();
      const places: Place[] = [];
      for (const side of [player, (1 - player) as Player]) {
        const offset = side === player ? 0 : 16;
        for (let slot = 0; slot < 7; slot++) {
          if (!(blocked & (1 << (offset + slot)))) places.push({ player: side, location: location.monster, slot });
        }
        for (let slot = 0; slot < 8; slot++) {
          if (!(blocked & (1 << (offset + 8 + slot)))) places.push({ player: side, location: location.spell, slot });
        }
      }
      return { kind: 'place', player, count, places };
    }
    case message.position:
      reader.skip(4); // card code
      return { kind: 'position', player, options: reader.u8() };
    case message.effectYesNo: return { kind: 'yesNo', player, code: reader.u32() };
    case message.yesNo:
      return { kind: 'yesNo', player };
    default:
      throw new Error('Unhandled ocgcore prompt ' + kind);
  }
}

export function integers(...values: number[]): Uint8Array {
  const bytes = new Uint8Array(values.length * 4);
  const view = new DataView(bytes.buffer);
  values.forEach((value, index) => view.setInt32(index * 4, value, true));
  return bytes;
}

export const command = (type: number, index = 0): Uint8Array => integers(type | (index << 16));
export const selectCards = (...indices: number[]): Uint8Array => integers(0, indices.length, ...indices);
export const selectPlaces = (...places: Place[]): Uint8Array => Uint8Array.from(places.flatMap(p => [p.player, p.location, p.slot]));

function readZones(reader: Reader, slots: number) {
  return Array.from({ length: slots }, () => reader.u8() ? { position: reader.u8(), overlay: reader.u32() } : null);
}

function readSide(reader: Reader) {
  const lp = reader.i32(); // the core can go below zero on the lethal hit
  const monsters = readZones(reader, 7);
  const spells = readZones(reader, 8);
  const deck = reader.u32();
  const hand = reader.u32();
  const grave = reader.u32();
  const banished = reader.u32();
  const extra = reader.u32();
  reader.skip(4); // face-up Pendulum cards in the Extra Deck
  return { lp, monsters, spells, deck, hand, grave, banished, extra };
}

export function decodeField(bytes: Uint8Array) {
  const reader = new Reader(bytes);
  reader.skip(4); // low 32 bits of duel flags
  return [readSide(reader), readSide(reader)] as const;
}

export function decodeCard(bytes: Uint8Array) {
  if (!bytes.length) return null;
  const card = { code: 0, position: 0, attack: 0, overlay: [] as number[] };
  const reader = new Reader(bytes);
  while (reader.remaining) {
    const field = new Reader(reader.take(reader.u16()));
    switch (field.u32()) {
      case 0x1: card.code = field.u32(); break;
      case 0x2: card.position = field.u32(); break;
      case 0x100: card.attack = field.i32(); break;
      case 0x10000: card.overlay = field.list(4, () => field.u32()); break;
      case 0x100000: field.skip(1); break; // QUERY_IS_PUBLIC is always sent in API 11.0
      case 0x80000000: return card;
      default: throw new Error('Unexpected card query field');
    }
  }
  throw new Error('Card query is missing its end marker');
}
