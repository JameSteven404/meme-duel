import { createHash } from 'node:crypto';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { availableParallelism, constants, setPriority, tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';

const seeds = { train: 260_001, development: 360_001, holdout: 460_001, refresh: 560_001 };

if (isMainThread) await main();
else {
  const { simulate } = await import(workerData.bundle);
  parentPort.on('message', ({ id, job }) => parentPort.postMessage({ id, result: simulate(job) }));
}

function integer(value, min, max) {
  const n = Number(value);
  if (!Number.isSafeInteger(n) || n < min || n > max) throw new Error(`Cần số nguyên từ ${min} đến ${max}: ${value}`);
  return n;
}

function jobsFor(count, sets, start, levels, { cross, timed, weights } = {}) {
  const jobs = [];
  for (let i = 0; i < sets; i++) for (let index = 0; index < count; index++) {
    const decks = [index, cross ? (index + 1 + i % (count - 1)) % count : index];
    for (const firstPlayer of [0, 1]) for (const challenger of [0, 1]) {
      jobs.push({ index, seed: start + i * count + index, firstPlayer, challenger, decks, levels, weights, timed });
    }
  }
  return jobs;
}

function newWorker(bundle) {
  return new Worker(new URL(import.meta.url), { workerData: { bundle }, resourceLimits: { maxOldGenerationSizeMb: 320 } });
}

function runGame(worker, id, job, timeoutMs) {
  return new Promise((resolve, reject) => {
    const onExit = code => fail(new Error(`Worker dừng sớm (${code}).`));
    const onMessage = reply => {
      cleanup();
      if (reply.id === id) resolve(reply.result);
      else reject(new Error('Worker trả kết quả của ván khác.'));
    };
    const fail = error => {
      cleanup();
      reject(error);
    };
    const timeout = setTimeout(() => fail(new Error(`Quá ${timeoutMs / 1000} giây cho một ván.`)), timeoutMs);
    function cleanup() {
      clearTimeout(timeout);
      worker.off('message', onMessage);
      worker.off('error', fail);
      worker.off('exit', onExit);
    }
    worker.once('message', onMessage);
    worker.once('error', fail);
    worker.once('exit', onExit);
    try { worker.postMessage({ id, job }); }
    catch (error) { fail(error); }
  });
}

async function simulateBatch(bundle, jobs, workers, label, timeoutMs) {
  let next = 0;
  let finished = 0;
  let wins = 0;
  const results = new Array(jobs.length);
  const progress = setInterval(() => console.error(`${label}: ${finished}/${jobs.length} ván, ${wins} thắng`), 20_000);
  try {
    await Promise.all(Array.from({ length: Math.min(workers, jobs.length) }, async () => {
      let worker;
      try {
        for (let id = next++; id < jobs.length; id = next++) {
          const job = jobs[id];
          try {
            worker ??= newWorker(bundle);
            results[id] = await runGame(worker, id, job, timeoutMs);
            if (results[id].winner === job.challenger) wins++;
          } catch (error) {
            results[id] = { winner: null, turn: null, timing: [], failure: { message: String(error) } };
            await worker?.terminate();
            worker = undefined;
          }
          finished++;
        }
      } finally { await worker?.terminate(); }
    }));
  } finally {
    clearInterval(progress);
  }
  return results;
}

function summarize(jobs, results, deckIds) {
  const counters = () => ({ games: 0, wins: 0, first: 0, firstWins: 0, draws: 0, stuck: 0, errors: 0 });
  const all = counters();
  const byDeck = Object.fromEntries(deckIds.map(id => [id, counters()]));
  const timing = [{ decisions: 0, totalMs: 0, maxMs: 0 }, { decisions: 0, totalMs: 0, maxMs: 0 }];
  const failures = [];
  for (const [i, result] of results.entries()) {
    const { index, challenger, firstPlayer, seed } = jobs[i];
    const id = deckIds[index];
    for (const row of [all, byDeck[id]]) {
      row.games++;
      const first = challenger === firstPlayer;
      if (first) row.first++;
      if (result.failure) row.errors++;
      else if (result.winner === null) row.stuck++;
      else if (result.winner === 'draw') row.draws++;
      else if (result.winner === challenger) {
        row.wins++;
        if (first) row.firstWins++;
      }
    }
    if (result.failure && failures.length < 10) failures.push({ id, seed, challenger, firstPlayer, turn: result.turn, ...result.failure });
    result.timing.forEach(([decisions, totalMs, maxMs], seat) => {
      const count = timing[seat];
      count.decisions += decisions;
      count.totalMs += totalMs;
      count.maxMs = Math.max(count.maxMs, maxMs);
    });
  }
  return { ...all, rate: all.wins / all.games, byDeck, failures,
    timing: timing.map(({ totalMs, decisions, maxMs }) => ({ decisions, meanMs: decisions ? totalMs / decisions : 0, maxMs })) };
}

async function main() {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: {
    split: { type: 'string' }, sets: { type: 'string' }, high: { type: 'string' }, against: { type: 'string' },
    workers: { type: 'string' }, timed: { type: 'boolean' }, report: { type: 'string' }, deck: { type: 'string', multiple: true },
    'game-seconds': { type: 'string' },
  } });
  const [mode = 'ladder'] = positionals;
  if (positionals.length > 1 || !['ladder', 'train', 'inventory'].includes(mode)) {
    throw new Error('Dùng: node scripts/bot-train/run.mjs inventory|train|ladder [--sets N] [--report FILE]');
  }
  const split = values.split ?? (mode === 'train' ? 'train' : 'holdout');
  if (!Object.hasOwn(seeds, split) || (split === 'train') !== (mode === 'train')) throw new Error(`Tập seed không hợp lệ: ${split}`);
  if (values.against && !values.high) throw new Error('--against cần --high.');
  if (mode === 'train' && (values.timed || values.high || values.deck)) throw new Error('Huấn luyện dùng mọi bộ và ngân sách số bước.');
  const workers = integer(values.workers ?? availableParallelism(), 1, availableParallelism());
  const sets = integer(values.sets ?? 1, 1, 100);
  const gameSeconds = integer(values['game-seconds'] ?? 240, 1, 3600);
  // Dùng hết CPU được cấp khi rảnh, ưu tiên tác vụ tương tác khi máy bận.
  try { setPriority(constants.priority.PRIORITY_BELOW_NORMAL); }
  catch (error) { console.error(`Không hạ được ưu tiên mô phỏng: ${error.message}`); }

  const dir = await mkdtemp(join(tmpdir(), 'meme-duel-train-'));
  try {
    const { build } = await import('vite');
    await build({ configFile: false, logLevel: 'warn', publicDir: false, build: {
      ssr: fileURLToPath(new URL('duel.ts', import.meta.url)), outDir: dir, emptyOutDir: false,
      rollupOptions: { output: { entryFileNames: 'duel.mjs' } },
    } });
    const path = join(dir, 'duel.mjs');
    const bundle = pathToFileURL(path).href;
    const { coverage, initialWeights, trainedWeights } = await import(bundle);
    if (coverage.missing.length) throw new Error(`Thiếu lá trong bộ thử: ${coverage.missing.join(', ')}`);
    if (mode === 'inventory') {
      console.log(JSON.stringify(coverage, null, 2));
      return;
    }
    const deckIds = [...coverage.sampleDecks, ...coverage.variants];
    for (const id of values.deck ?? []) if (!deckIds.includes(id)) throw new Error(`Không có bộ mẫu ${id}`);
    const report = { mode, split, firstSeed: seeds[split], sets, workers, gameSeconds, timed: Boolean(values.timed), coverage,
      bundleHash: createHash('sha256').update(await readFile(path)).digest('hex'), rows: [] };
    console.log(JSON.stringify({ ...report, coverage: { cards: coverage.cards, decks: deckIds.length } }));
    const run = async (label, levels, weights) => {
      const jobs = jobsFor(deckIds.length, sets, report.firstSeed, levels, { cross: mode === 'train', timed: values.timed, weights })
        .filter(job => !values.deck || values.deck.includes(deckIds[job.index]));
      const results = await simulateBatch(bundle, jobs, workers, label, gameSeconds * 1000);
      const row = { label, levels, weights, ...summarize(jobs, results, deckIds) };
      report.rows.push(row);
      const { byDeck, ...summary } = row;
      console.log(JSON.stringify(summary));
      if (row.errors || row.stuck) process.exitCode = 1;
      if (values.report) await writeFile(values.report, JSON.stringify(report, null, 2) + '\n', 'utf8');
    };

    if (mode === 'train') {
      for (const [label, weights] of Object.entries({
        current: trainedWeights,
        initial: initialWeights,
        initiative: { ...trainedWeights, life: 2.4, board: 1.6, power: 2.35, pressure: 3.0 },
        resources: { ...trainedWeights, hand: 1.15, ready: 0.9, backrow: 1.0, reserve: 0.6 },
      })) await run(label, [4, 4], weights);
      const best = report.rows.filter(row => !row.errors && !row.stuck).sort((a, b) => b.wins - a.wins)[0];
      if (best) {
        report.weights = best.weights;
        console.log('WEIGHTS ' + JSON.stringify(best.weights));
      }
    } else {
      const levels = values.high ? [integer(values.high, 2, 5)] : [2, 3, 4, 5];
      for (const high of levels) {
        const low = values.against ? integer(values.against, 1, high - 1) : high - 1;
        await run(`${high}–${low}`, [high, low]);
      }
    }
    if (values.report) await writeFile(values.report, JSON.stringify(report, null, 2) + '\n', 'utf8');
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
