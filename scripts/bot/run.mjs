import { mkdtemp, unlink, rmdir } from 'node:fs/promises';
import { availableParallelism, tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { build } from 'vite';

const workers = Number(process.env.BOT_JOBS ?? Math.min(4, availableParallelism()));

if (isMainThread) {
  const [, , mode = 'ladder', value, count] = process.argv;
  if (!Number.isInteger(workers) || workers < 1) throw new Error('BOT_JOBS phải là số nguyên dương.');
  if (!['ladder', 'cross', 'train'].includes(mode)) throw new Error('Dùng: node scripts/bot/run.mjs ladder|cross [cấp cao 2–5] [số thế bài] | train [số thế bài]');
  const dir = await mkdtemp(join(tmpdir(), 'meme-duel-bot-'));
  const bundle = join(dir, 'duels.mjs');
  try {
    await build({
      configFile: false, logLevel: 'warn', publicDir: false,
      build: { ssr: fileURLToPath(new URL('duels.ts', import.meta.url)), outDir: dir, emptyOutDir: false,
        rollupOptions: { output: { entryFileNames: 'duels.mjs' } } },
    });
    const url = pathToFileURL(bundle).href;
    const { ladderDecks, initialWeights } = await import(url);
    const deckCount = ladderDecks.length;
    const run = (levels, weights, size, seed) => duelBatch(url, makeJobs(deckCount, levels, weights, size, seed, mode === 'cross'));
    if (mode === 'train') {
      const size = positive(value, 10);
      await train(run, size, initialWeights);
    } else {
      const levels = value ? [Number(value)] : [2, 3, 4, 5];
      if (levels.some(level => ![2, 3, 4, 5].includes(level))) throw new Error('Cấp cao phải từ 2 đến 5.');
      const size = positive(count, 50);
      for (const high of levels) {
        const results = await run([high, high - 1], undefined, size, mode === 'cross' ? 142_001 : 143_001);
        console.log('LADDER ' + JSON.stringify({ pairing: mode, levels: [high, high - 1], ...summarize(results) }));
      }
    }
  } finally {
    await unlink(bundle).catch(error => { if (error.code !== 'ENOENT') throw error; });
    await rmdir(dir);
  }
} else {
  const { simulate } = await import(workerData.url);
  parentPort.on('message', ({ id, job }) => parentPort.postMessage({ id, result: simulate(job) }));
}

function positive(arg, fallback) {
  const number = arg === undefined ? fallback : Number(arg);
  if (!Number.isSafeInteger(number) || number < 1) throw new Error('Số thế bài phải là số nguyên dương.');
  return number;
}

function makeJobs(deckCount, levels, weights, size, firstSeed, cross) {
  const jobs = [];
  for (let i = 0; i < size; i++) {
    const deck = i % deckCount;
    const decks = [deck, cross ? (i + Math.floor(i / deckCount)) % deckCount : deck];
    for (const firstPlayer of [0, 1]) for (const highSeat of [0, 1]) {
      jobs.push({ highSeat, firstPlayer, seed: firstSeed + i, decks,
        levels: highSeat ? [levels[1], levels[0]] : levels,
        weights: highSeat && weights ? [weights[1], weights[0]] : weights });
    }
  }
  return jobs;
}

async function duelBatch(url, jobs) {
  let next = 0;
  const results = new Array(jobs.length);
  const pool = Array.from({ length: Math.min(workers, jobs.length) }, () => new Worker(new URL(import.meta.url), { workerData: { url } }));
  try {
    await Promise.all(pool.map(worker => new Promise((resolve, reject) => {
      const send = () => {
        const id = next++;
        if (id < jobs.length) worker.postMessage({ id, job: jobs[id] });
        else resolve();
      };
      worker.on('error', reject);
      worker.on('exit', code => reject(new Error(`Tiến trình mô phỏng thoát sớm (${code}).`)));
      worker.on('message', ({ id, result }) => {
        results[id] = { ...result, job: jobs[id] };
        send();
      });
      send();
    })));
  } finally { await Promise.all(pool.map(worker => worker.terminate())); }
  return results;
}

function summarize(results) {
  const counters = () => ({ moves: 0, decisions: 0, totalMs: 0, maxMs: 0 });
  const times = [counters(), counters()];
  let wins = 0;
  let winsGoingFirst = 0;
  let draws = 0;
  let stuck = 0;
  for (const { job, winner, stats } of results) {
    if (winner === null) stuck++;
    else if (winner === 'draw') draws++;
    else if (winner === job.highSeat) {
      wins++;
      if (winner === job.firstPlayer) winsGoingFirst++;
    }
    stats.forEach((s, seat) => {
      const t = times[seat === job.highSeat ? 0 : 1];
      t.moves += s.moves;
      t.decisions += s.decisions;
      t.totalMs += s.totalMs;
      t.maxMs = Math.max(t.maxMs, s.maxMs);
    });
  }
  return { games: results.length, wins, winsGoingFirst, draws, stuck, rate: wins / results.length,
    timing: times.map(({ moves, decisions, totalMs, maxMs }) => ({ moves, decisions, meanMs: totalMs / moves,
      meanDecisionMs: totalMs / decisions, maxMs })) };
}

async function train(run, size, base) {
  const factors = [
    {},
    { life: 1.4, board: 0.8, power: 1.25, pressure: 1.65 },
    { hand: 1.6, ready: 1.6, backrow: 1.3, pressure: 0.75 },
    { life: 0.85, hand: 0.7, board: 1.4, power: 1.5, backrow: 1.15 },
    { life: 1.25, ready: 0.65, pressure: 2.1, reserve: 0.7 },
    { life: 1.15, hand: 0.8, ready: 0.65, board: 0.8, power: 1.4, pressure: 3.2 },
  ];
  const rounds = [];
  for (const factor of factors) {
    const weights = Object.fromEntries(Object.entries(base).map(([key, weight]) => [key, +(weight * (factor[key] ?? 1)).toFixed(4)]));
    const result = summarize(await run([5, 4], [weights, undefined], size, 140_001));
    console.log('TRAIN ' + JSON.stringify({ weights, ...result }));
    rounds.push({ weights, ...result });
  }
  rounds.sort((a, b) => b.rate - a.rate);
  console.log('WEIGHTS ' + JSON.stringify(rounds[0].weights));
}
