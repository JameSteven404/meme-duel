import { playDemo } from './demo.ts';
import { loadNodeCore, loadScripts } from './node-runtime.mjs';

const seed = Number(process.argv[2] ?? 27);
if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) throw new Error('Expected a uint32 seed');
const start = performance.now();
const [core, scripts] = await Promise.all([loadNodeCore(), loadScripts('c99010000.lua')]);
const loadMs = performance.now() - start;
console.log(JSON.stringify({ api: core.version, loadMs, ...playDemo(core, scripts, seed) }, null, 2));
