import { readFile } from 'node:fs/promises';
import { OcgCore } from './core.ts';

const generated = new URL('./generated/', import.meta.url);

export async function loadNodeCore() {
  const [{ default: instantiate }, bytes] = await Promise.all([
    import(new URL('ocgcore.mjs', generated).href),
    readFile(new URL('ocgcore.wasm', generated)),
  ]);
  return new OcgCore(await instantiate({ wasmBinary: bytes }));
}

export async function loadScripts(...names) {
  return Object.fromEntries(await Promise.all(names.map(async name =>
    [name, await readFile(new URL('./lua/' + name, import.meta.url), 'utf8')],
  )));
}
