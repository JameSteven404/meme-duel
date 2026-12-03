import { createHash, randomUUID } from 'node:crypto';
import { mkdtemp, mkdir, readFile, readdir, rename, rmdir, unlink, writeFile } from 'node:fs/promises';
import { availableParallelism, constants, setPriority, tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';

const root = fileURLToPath(new URL('../../', import.meta.url));
const blockSize = 4;
const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');

if (isMainThread) {
  await main();
} else {
  const { fixtureAt, metaInputs, playMetaGame } = await import(workerData.bundle);
  const inputs = metaInputs(workerData.includeHidden, workerData.overrides);
  parentPort.on('message', ({ pair, seed, start, level, maxMoves }) => {
    parentPort.postMessage(Array.from({ length: blockSize }, (_, offset) =>
      playMetaGame(pair, fixtureAt(seed, start + offset), level, maxMoves, inputs)));
  });
}

function options() {
  return parseArgs({
    options: {
      level: { type: 'string', default: '3' }, games: { type: 'string', default: '32' },
      seed: { type: 'string', default: '250001' }, 'hidden-seed': { type: 'string' },
      jobs: { type: 'string', default: String(availableParallelism()) },
      'max-moves': { type: 'string', default: '2500' },
      'worker-timeout-ms': { type: 'string', default: '600000' },
      cache: { type: 'string', default: join(tmpdir(), 'meme-duel-meta-v2', 'cache') },
      out: { type: 'string' }, decks: { type: 'string' }, focus: { type: 'string' }, lists: { type: 'string' },
      replay: { type: 'string' }, revision: { type: 'string' }, list: { type: 'boolean' },
      'cache-only': { type: 'boolean' }, 'include-hidden': { type: 'boolean' }, help: { type: 'boolean' },
    },
  }).values;
}

function integer(name, value, min, max = Number.MAX_SAFE_INTEGER) {
  const number = Number(value);
  if (!Number.isSafeInteger(number) || number < min || number > max) {
    throw new Error(`--${name} phải là số nguyên từ ${min} đến ${max}.`);
  }
  return number;
}

async function buildInputs(directory) {
  const { build } = await import('vite');
  await build({
    configFile: false, root, logLevel: 'warn', publicDir: false,
    build: {
      ssr: join(root, 'scripts/bot/meta-sim.ts'), outDir: directory, emptyOutDir: false,
      rollupOptions: { output: { entryFileNames: 'meta-sim.mjs' } },
    },
  });
  return pathToFileURL(join(directory, 'meta-sim.mjs')).href;
}

async function sourceFiles(base) {
  const entries = await readdir(join(root, base), { withFileTypes: true });
  return (await Promise.all(entries.map(entry => {
    const key = `${base}/${entry.name}`;
    return entry.isDirectory() ? sourceFiles(key) : key;
  }))).flat();
}

async function ruleVersion() {
  const dirs = await Promise.all(['src/engine', 'src/bot', 'src/cards'].map(sourceFiles));
  const files = [...dirs.flat(), 'src/game/match.ts', 'scripts/bot/meta-sim.ts', 'package-lock.json'].sort();
  return hash(await Promise.all(files.map(async file => [
    file, (await readFile(join(root, file), 'utf8')).replaceAll('\r\n', '\n'),
  ])));
}

function selectDecks(ids, decks) {
  if (!ids) return decks;
  const picks = [...new Set(ids.split(','))].map(id => decks.find(deck => deck.id === id));
  if (picks.some(deck => !deck)) throw new Error(`Có id bộ bài không tồn tại trong ${ids}. Dùng --list để xem danh sách.`);
  return picks;
}

function planPairs(decks, focus, cards, rules, seed, level, maxMoves, hidden) {
  // Chỉ cấp 5 lấy mẫu bài ẩn của đối thủ từ các lá ngoài hai bộ đang đấu.
  const catalogue = level === 5 ? hash(Object.entries(cards).sort(([a], [b]) => a.localeCompare(b, 'en'))) : null;
  const digest = deck => hash([deck.list, [...new Set([...deck.list.main, ...deck.list.extra])]
    .map(id => [id, cards[id]])]);
  const versions = new Map(decks.map(deck => [deck.id, digest(deck)]));
  const pairs = [];
  for (const [i, a] of decks.entries()) for (const b of decks.slice(i + 1)) {
    if (focus && !focus.has(a.id) && !focus.has(b.id)) continue;
    const pair = [a.id, b.id];
    const includesHidden = hidden && pair.some(id => !hidden.publicIds.has(id));
    const pairSeed = Number.parseInt(hash([includesHidden ? hidden.seed : seed, pair]).slice(0, 8), 16);
    const key = hash([rules, process.version, 'meta-fixtures-v1', pairSeed, level, maxMoves, pair, catalogue,
      versions.get(a.id), versions.get(b.id)]);
    pairs.push({ pair, seed: pairSeed, key, games: [] });
  }
  return pairs;
}

async function save(path, data) {
  const temp = `${path}.${randomUUID()}.tmp`;
  try {
    await writeFile(temp, JSON.stringify(data) + '\n');
    await rename(temp, path);
  } finally {
    await unlink(temp).catch(error => { if (error.code !== 'ENOENT') throw error; });
  }
}

async function readBlock(file, job) {
  let value;
  try {
    value = JSON.parse(await readFile(file, 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT' || error instanceof SyntaxError) return null;
    throw error;
  }
  if (!Array.isArray(value) || value.length !== blockSize || !value.every((game, i) =>
    game?.seed === ((job.seed + job.start + i) >>> 0) && Array.isArray(game.cards))) return null;
  return value;
}

async function runWorker(workerData, takeJob, done, cacheOnly, workerTimeoutMs) {
  let worker;
  try {
    let next;
    while ((next = takeJob())) {
      const { entry, job, file } = next;
      const cached = await readBlock(file, job);
      if (cached) {
        done(entry, job.start, cached, true);
        continue;
      }
      if (cacheOnly) continue;
      worker ??= new Worker(new URL(import.meta.url), { workerData });
      const block = await new Promise((resolve, reject) => {
        const context = `cặp ${job.pair.join('/')}, seed ${job.seed}+${job.start}`;
        const cleanup = () => {
          clearTimeout(watchdog);
          worker.off('error', onError);
          worker.off('exit', onExit);
          worker.off('message', onMessage);
        };
        const onError = error => { cleanup(); reject(error); };
        const onExit = code => onError(new Error(`Worker thoát (${code}), ${context}.`));
        const onMessage = value => { cleanup(); resolve(value); };
        const watchdog = setTimeout(() => onError(new Error(`Worker quá ${workerTimeoutMs} ms, ${context}.`)), workerTimeoutMs);
        worker.once('error', onError);
        worker.once('exit', onExit);
        worker.once('message', onMessage);
        worker.postMessage(job);
      });
      await save(file, block);
      done(entry, job.start, block, false);
    }
  } finally {
    if (worker) await worker.terminate();
  }
}

async function main() {
  const opt = options();
  if (opt.help) {
    console.log('node scripts/bot/meta.mjs --level 3|4|5 --games 32 --seed 250001 [--jobs N] [--out report.json]\n'
      + '  --list | --decks id,id,... | --focus id,id,... | --replay N (hai bộ qua --decks)\n'
      + '  --lists FILE (id bộ → { main, extra }) --include-hidden (giải nội bộ)\n'
      + '  --hidden-seed N dùng seed riêng cho mọi cặp có bộ ẩn, cần --include-hidden\n'
      + '  --max-moves 2500 --worker-timeout-ms 600000 (mỗi nhóm 4 ván)\n'
      + '  --cache THU_MUC --cache-only --revision COMMIT');
    return;
  }
  const level = integer('level', opt.level, 3, 5);
  const games = integer('games', opt.games, blockSize, 2 ** 32 - blockSize);
  if (games % blockSize) throw new Error('--games phải chia hết cho 4 để cân cả ghế và quyền đi trước.');
  const seed = integer('seed', opt.seed, 0, 2 ** 32 - 1);
  const hiddenSeed = opt['hidden-seed'] === undefined ? undefined : integer('hidden-seed', opt['hidden-seed'], 0, 2 ** 32 - 1);
  if (hiddenSeed !== undefined && !opt['include-hidden']) throw new Error('--hidden-seed cần --include-hidden.');
  const workerCount = integer('jobs', opt.jobs, 1, availableParallelism());
  const maxMoves = integer('max-moves', opt['max-moves'], 1);
  const workerTimeoutMs = integer('worker-timeout-ms', opt['worker-timeout-ms'], 1, 2 ** 31 - 1);
  try {
    setPriority(0, constants.priority.PRIORITY_BELOW_NORMAL);
  } catch (error) {
    console.warn(`Không hạ được ưu tiên mô phỏng: ${error.message}`);
  }
  const directory = await mkdtemp(join(tmpdir(), 'meme-duel-meta-run-'));
  try {
    const bundle = await buildInputs(directory);
    const { DECKS, metaInputs, fixtureAt, playMetaGame, summarizeMeta } = await import(bundle);
    const overrides = opt.lists ? JSON.parse(await readFile(resolve(opt.lists), 'utf8')) : undefined;
    const workerData = { bundle, overrides, includeHidden: opt['include-hidden'] ?? false };
    const inputs = metaInputs(workerData.includeHidden, overrides);
    const allDecks = [...inputs.decks.values()].sort((a, b) => a.id.localeCompare(b.id, 'en'));
    const decks = selectDecks(opt.decks, allDecks);
    decks.sort((a, b) => a.id.localeCompare(b.id, 'en'));
    if (opt.list) {
      console.log(JSON.stringify({ cards: Object.keys(inputs.cards).length, decks }, null, 2));
      return;
    }
    const focus = opt.focus && new Set(selectDecks(opt.focus, decks).map(deck => deck.id));
    const rules = await ruleVersion();
    const hidden = hiddenSeed === undefined ? undefined : { seed: hiddenSeed, publicIds: new Set(DECKS.map(deck => deck.id)) };
    const pairs = planPairs(decks, focus, inputs.cards, rules, seed, level, maxMoves, hidden);
    if (opt.replay !== undefined) {
      if (pairs.length !== 1) throw new Error('--replay cần đúng hai bộ qua --decks.');
      const [entry] = pairs;
      const index = integer('replay', opt.replay, 0, 2 ** 32 - 1);
      console.log(JSON.stringify(playMetaGame(entry.pair, fixtureAt(entry.seed, index), level, maxMoves, inputs), null, 2));
      return;
    }
    if (!pairs.length) throw new Error('Cần ít nhất một cặp.');
    const cache = resolve(opt.cache);
    await mkdir(cache, { recursive: true });
    const total = pairs.length * games;
    const tasks = total / blockSize;
    const workers = Math.min(workerCount, tasks);
    const started = Date.now();
    let next = 0;
    let handled = 0;
    let hits = 0;
    let errors = 0;
    let limits = 0;
    let stopping = false;
    const simulationWorkers = opt['cache-only'] ? 0 : workers;
    console.error(`Cấp ${level} · ${decks.length} bộ · ${pairs.length} cặp · ${total} ván · ${simulationWorkers} worker · luật ${rules.slice(0, 12)}`);
    const timer = setInterval(() => {
      const seconds = ((Date.now() - started) / 1000).toFixed(0);
      console.error(`Cấp ${level} · ${handled}/${total} ván · ${hits} cache · ${errors} lỗi · ${limits} vượt giới hạn · ${seconds}s`);
    }, 20_000);
    const takeJob = () => {
      if (stopping || next >= tasks) return null;
      const entry = pairs[next % pairs.length];
      const start = Math.floor(next++ / pairs.length) * blockSize;
      const job = { pair: entry.pair, seed: entry.seed, start, level, maxMoves };
      return { entry, job, file: join(cache, `${entry.key}-${start}.json`) };
    };
    const done = (entry, start, block, cached) => {
      for (const [i, game] of block.entries()) {
        entry.games[start + i] = game;
        errors += Number(game.end === 'error');
        limits += Number(game.end === 'limit');
      }
      if (cached) hits += block.length;
      handled += block.length;
    };
    try {
      const jobs = await Promise.allSettled(Array.from({ length: workers }, () =>
        runWorker(workerData, takeJob, done, opt['cache-only'], workerTimeoutMs).catch(error => { stopping = true; throw error; })));
      const failure = jobs.find(job => job.status === 'rejected');
      if (failure) throw failure.reason;
    } finally {
      clearInterval(timer);
    }
    const report = {
      inputs: { revision: opt.revision ?? null, node: process.version, rules, seed, hiddenSeed, level, games, maxMoves, workerTimeoutMs,
        catalogueSize: Object.keys(inputs.cards).length, includeHidden: workerData.includeHidden,
        workers: simulationWorkers, hits, planned: total },
      ...summarizeMeta(decks, pairs.map(({ pair, games }) => ({ pair, games: games.filter(Boolean) }))),
    };
    const brief = {
      games: report.attempted, completed: report.completed, hits, errors, limits,
      turnOneWins: report.turnOneWins, first: report.first, seconds: (Date.now() - started) / 1000,
    };
    if (opt.out) {
      const out = resolve(opt.out);
      await mkdir(dirname(out), { recursive: true });
      await save(out, report);
      console.log(JSON.stringify({ out, ...brief }));
    } else {
      console.log(JSON.stringify(report));
    }
  } finally {
    await unlink(join(directory, 'meta-sim.mjs')).catch(error => { if (error.code !== 'ENOENT') throw error; });
    await rmdir(directory);
  }
}
