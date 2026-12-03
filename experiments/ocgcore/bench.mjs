import { availableParallelism, constants, setPriority } from 'node:os';
import { setTimeout } from 'node:timers/promises';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { loadNodeCore, loadScripts } from './node-runtime.mjs';
import { playDemo } from './demo.ts';

if (isMainThread) {
  const cores = availableParallelism();
  const gamesPerWorker = Number(process.argv[2] ?? 100);
  if (!Number.isSafeInteger(gamesPerWorker) || gamesPerWorker < 1 || gamesPerWorker > 10000) {
    throw new Error('Give a game count per worker between 1 and 10,000');
  }
  try { setPriority(0, constants.priority.PRIORITY_BELOW_NORMAL); } catch { /* yield in each worker regardless */ }
  const started = performance.now();
  const firstSeed = 270001;
  const workers = Array.from({ length: cores }, (_, index) => new Worker(new URL(import.meta.url), {
    workerData: { start: firstSeed + index * gamesPerWorker, count: gamesPerWorker },
  }));
  try {
    const batches = await Promise.all(workers.map(worker => new Promise((resolve, reject) => {
      worker.once('message', resolve);
      worker.once('error', reject);
      worker.once('exit', code => reject(new Error('Worker exited before reporting, exit code ' + code)));
    })));
    const games = batches.flat();
    const elapsedMs = performance.now() - started;
    const times = games.map(game => game.elapsedMs).sort((a, b) => a - b);
    const reasons = {};
    for (const { winReason } of games) reasons[winReason] = (reasons[winReason] ?? 0) + 1;
    console.log(JSON.stringify({
      cores, games: games.length, seeds: [firstSeed, firstSeed + games.length - 1],
      wallMs: elapsedMs, gamesPerSecond: 1000 * games.length / elapsedMs,
      medianMs: (times[Math.floor((times.length - 1) / 2)] + times[Math.floor(times.length / 2)]) / 2,
      p95Ms: times[Math.ceil(times.length * 0.95) - 1],
      longestTurns: Math.max(...batches.map(batch => batch.reduce((max, game) => Math.max(max, game.turns), 0))),
      totalPrompts: games.reduce((sum, game) => sum + game.prompts, 0),
      wins: [games.filter(game => game.winner === 0).length, games.filter(game => game.winner === 1).length],
      winReasons: reasons,
    }, null, 2));
  } finally {
    await Promise.all(workers.map(worker => worker.terminate()));
  }
} else {
  const [core, scripts] = await Promise.all([loadNodeCore(), loadScripts('c99010000.lua')]);
  const { start, count } = workerData;
  const games = [];
  for (let offset = 0; offset < count; offset++) {
    games.push(playDemo(core, scripts, start + offset));
    if (offset % 8 === 7) await setTimeout(10);
  }
  parentPort.postMessage(games);
}
