import { OcgCore } from './core.ts';
import type { CoreFactory } from './core.ts';
import { playDemo } from './demo.ts';
import type { DuelResult } from './demo.ts';
import factoryUrl from './generated/ocgcore.mjs?url';
import wasmUrl from './generated/ocgcore.wasm?url';
import spell from './lua/c99010000.lua?raw';

export interface BrowserResult extends DuelResult {
  api: string;
  loadMs: number;
  medianMs: number;
  p95Ms: number;
}

const worker = self as unknown as DedicatedWorkerGlobalScope;

try {
  const started = performance.now();
  const { default: instantiate } = await import(/* @vite-ignore */ factoryUrl) as { default: CoreFactory };
  const core = new OcgCore(await instantiate({ locateFile: () => wasmUrl }));
  const loadMs = performance.now() - started;
  const scripts = { 'c99010000.lua': spell };
  const sample = playDemo(core, scripts);
  const timings = Array.from({ length: 60 }, (_, i) => playDemo(core, scripts, sample.seed + 1 + i).elapsedMs)
    .sort((a, b) => a - b);
  const result: BrowserResult = {
    ...sample, api: core.version, loadMs,
    medianMs: (timings[29] + timings[30]) / 2, p95Ms: timings[56],
  };
  worker.postMessage(result);
} catch (error) {
  worker.postMessage({ error: error instanceof Error ? error.message : String(error) });
}
