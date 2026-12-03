import { decodeCard, decodeEvents, decodeField, decodePrompt, message } from './wire.ts';
import type { CoreEvent, Player, Prompt } from './wire.ts';

export interface WasmModule {
  HEAPU8: Uint8Array;
  _malloc(bytes: number): number;
  _free(pointer: number): void;
  _md_version(): number;
  _md_create(seed: number, lp0: number, lp1: number, opening: number): number;
  _md_destroy(duel: number): void;
  _md_register_card(duel: number, code: number, type: number, level: number, atk: number, def: number, markers: number, setcode: number): void;
  _md_script(duel: number, name: number, source: number, size: number, preload: number): number;
  _md_add_card(duel: number, code: number, player: Player, location: number, slot: number, position: number): void;
  _md_start(duel: number): void;
  _md_process(duel: number): number;
  _md_message(duel: number, size: number): number;
  _md_respond(duel: number, response: number, size: number): void;
  _md_field(duel: number, size: number): number;
  _md_card(duel: number, player: Player, location: number, slot: number, size: number): number;
  _md_error(duel: number): number;
}

export type CoreFactory = (options: { locateFile?: (file: string) => string; wasmBinary?: Uint8Array }) => Promise<WasmModule>;

export const cardType = { normal: 0x11, effect: 0x21, spell: 0x2, trap: 0x4, xyz: 0x800021, link: 0x4000021 } as const;
export interface CardData {
  code: number;
  type: number;
  level?: number;
  atk?: number;
  def?: number;
  markers?: number;
  setcode?: number;
}

export interface Placement {
  code: number;
  player: Player;
  location: number;
  slot: number;
  position: number;
}

export type Scripts = Readonly<Record<string, string>>;

interface DuelSetup {
  seed: number;
  lp?: readonly [number, number];
  opening?: number;
  cards: readonly CardData[];
  placements: readonly Placement[];
  scripts?: Scripts;
  preload?: Scripts;
}

export interface Step {
  status: 'ended' | 'prompt' | 'running';
  events: CoreEvent[];
  prompt?: Prompt;
}

const encoder = new TextEncoder();
const decoder = new TextDecoder();
const version = 11 << 16;

function allocation(wasm: WasmModule, size: number): number {
  const pointer = wasm._malloc(size);
  if (!pointer) throw new Error('ocgcore WASM allocation failed');
  return pointer;
}

function withBytes<T>(wasm: WasmModule, bytes: Uint8Array, run: (pointer: number) => T, nul = false): T {
  const pointer = allocation(wasm, Math.max(1, bytes.length + Number(nul)));
  try {
    wasm.HEAPU8.set(bytes, pointer);
    if (nul) wasm.HEAPU8[pointer + bytes.length] = 0;
    return run(pointer);
  } finally {
    wasm._free(pointer);
  }
}

export class OcgCore {
  private wasm: WasmModule;
  readonly version = '11.0';

  constructor(wasm: WasmModule) {
    if (wasm._md_version() !== version) throw new Error('This wrapper expects ocgcore API 11.0');
    this.wasm = wasm;
  }

  duel(setup: DuelSetup): OcgDuel {
    return new OcgDuel(this.wasm, setup);
  }
}

export class OcgDuel {
  private wasm: WasmModule;
  private handle: number;
  private sizePointer = 0;
  private awaiting = false;
  private ended = false;

  constructor(wasm: WasmModule, setup: DuelSetup) {
    this.wasm = wasm;
    const { seed, lp = [8000, 8000], opening = 5 } = setup;
    this.handle = wasm._md_create(seed, lp[0], lp[1], opening);
    if (!this.handle) throw new Error('ocgcore could not create a duel');
    try {
      this.sizePointer = allocation(wasm, 4);
      const codes = new Set<number>();
      for (const { code, type, level = 0, atk = 0, def = 0, markers = 0, setcode = 0 } of setup.cards) {
        if (codes.has(code)) throw new Error('Duplicate ocgcore code ' + code);
        codes.add(code);
        wasm._md_register_card(this.handle, code, type, level, atk, def, markers, setcode);
      }
      for (const [name, script] of Object.entries(setup.preload ?? {})) this.loadScript(name, script, true);
      for (const [name, script] of Object.entries(setup.scripts ?? {})) this.loadScript(name, script, false);
      for (const { code, player, location, slot, position } of setup.placements) {
        if (!codes.has(code)) throw new Error('Unknown ocgcore code ' + code);
        wasm._md_add_card(this.handle, code, player, location, slot, position);
        this.checkError();
      }
      wasm._md_start(this.handle);
      this.checkError();
    } catch (error) {
      this.close();
      throw error;
    }
  }

  private loadScript(name: string, script: string, preload: boolean): void {
    const source = encoder.encode(script);
    const ok = withBytes(this.wasm, encoder.encode(name), namePtr =>
      withBytes(this.wasm, source, sourcePtr =>
        this.wasm._md_script(this.handle, namePtr, sourcePtr, source.length, Number(preload))), true);
    this.checkError();
    if (!ok) throw new Error('ocgcore could not load ' + name);
  }

  private checkError(): void {
    const pointer = this.wasm._md_error(this.handle);
    const heap = this.wasm.HEAPU8;
    if (heap[pointer]) {
      const end = heap.indexOf(0, pointer);
      throw new Error('ocgcore: ' + decoder.decode(heap.subarray(pointer, end)));
    }
  }

  private copyBuffer(query: (sizePointer: number) => number): Uint8Array {
    if (!this.handle) throw new Error('Duel is closed');
    const pointer = query(this.sizePointer);
    const heap = this.wasm.HEAPU8;
    const size = new DataView(heap.buffer).getUint32(this.sizePointer, true);
    if (!size) return new Uint8Array();
    if (!pointer || pointer + size > heap.length) throw new Error('Invalid ocgcore buffer');
    // The next call to the core can invalidate this buffer or grow WASM memory.
    return heap.slice(pointer, pointer + size);
  }

  field(): ReturnType<typeof decodeField> {
    return decodeField(this.copyBuffer(size => this.wasm._md_field(this.handle, size)));
  }

  card(player: Player, location: number, slot: number): ReturnType<typeof decodeCard> {
    return decodeCard(this.copyBuffer(size => this.wasm._md_card(this.handle, player, location, slot, size)));
  }

  step(): Step {
    if (!this.handle || this.ended || this.awaiting) throw new Error('Duel cannot process in its current state');
    const status = this.wasm._md_process(this.handle);
    this.checkError();
    const events = decodeEvents(this.copyBuffer(size => this.wasm._md_message(this.handle, size)));
    if (events.some(event => event.kind === message.retry)) throw new Error('ocgcore rejected a response (MSG_RETRY)');
    if (status === 0 || events.some(event => event.kind === message.win)) {
      this.ended = true;
      return { status: 'ended', events };
    }
    if (status === 2) return { status: 'running', events };
    const last = events.at(-1);
    if (status !== 1 || !last) throw new Error('Unexpected duel status ' + status);
    this.awaiting = true;
    return { status: 'prompt', events, prompt: decodePrompt(last) };
  }

  respond(bytes: Uint8Array): void {
    if (!this.handle || !this.awaiting || !bytes.length) throw new Error('Duel has no pending response');
    withBytes(this.wasm, bytes, pointer => this.wasm._md_respond(this.handle, pointer, bytes.length));
    this.awaiting = false;
  }

  close(): void {
    if (!this.handle) return;
    this.wasm._md_destroy(this.handle);
    this.wasm._free(this.sizePointer);
    this.handle = 0;
  }
}
