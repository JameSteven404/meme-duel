// No browser, server, network or Unity dependency.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { isMainThread, parentPort, Worker, workerData } from "node:worker_threads";
import { once } from "node:events";
import { runStudio } from "../bridge.mjs";
import { enginePath } from "../build.mjs";

const probe = { op: "preview", code: "MM-01" };
const SPELL = "5B23";
const match = {
  op: "simulate", code: "MM-01", home: "meo", away: "ai-hoi",
  seed: "0123456789abcdef", pairs: 4, bot: 1,
};
const draft = { name: "Mèo chấm công", level: 4, atk: 3600, effect: "MM-02" };

if (!isMainThread) {
  // Pass a compiled Module to a real worker, then run two unrelated views.
  const a = await runStudio(workerData, { ...match, draft });
  const b = await runStudio(workerData, probe);
  parentPort.postMessage([a, b]);
} else {
  const bytes = readFileSync(enginePath);
  const module = await WebAssembly.compile(bytes);
  assert.deepEqual(WebAssembly.Module.imports(module), []);
  const exports = WebAssembly.Module.exports(module).map(x => x.name).sort();
  assert.deepEqual(exports, ["memory", "sim_input", "sim_run", "sim_size"]);
  const run = q => runStudio(module, q);

  // Check the raw byte ABI separately from JSON.stringify, which cannot
  // produce malformed UTF-8 or duplicate keys.
  for (const raw of [
    Uint8Array.of(255, 255), Buffer.from('{"op":'),
    Buffer.from('{"op":"preview","code":"X1","code":"MM-01"}'),
  ]) {
    const api = (await WebAssembly.instantiate(module, {})).exports;
    assert.equal(api.sim_input(0), 0);
    assert.equal(api.sim_input(4097), 0);
    assert.equal(api.sim_input(-1), 0);
    const addr = api.sim_input(raw.length);
    new Uint8Array(api.memory.buffer, addr, raw.length).set(raw);
    const ptr = api.sim_run();
    const result = JSON.parse(new TextDecoder().decode(new Uint8Array(api.memory.buffer, ptr, api.sim_size())));
    assert.equal(result.ok, false);
    assert.equal(api.sim_input(2), 0, "a second configuration must get a fresh instance");
  }

  const base = await runStudio(bytes, probe);
  assert.equal(base.ok, true);
  assert.deepEqual(base.card, base.base);
  assert.ok(base.decks.some(d => d.id === "meo"));
  const unchanged = await run({ ...match, draft: base.suggested });
  assert.deepEqual(unchanged.before, unchanged.after);
  assert.equal(unchanged.changed, 0);

  const result = await run({ ...match, draft });
  checkStats(result, match.pairs);
  assert.deepEqual(result.base, base.base);
  assert.equal(result.card.name, draft.name);
  assert.ok(result.changed > 0);
  // A different sample changes our effect but cannot change baseline play.
  assert.equal(result.before.meanTurns, unchanged.before.meanTurns);
  assert.equal(result.before.wins, unchanged.before.wins);
  assert.notEqual(result.before.meanTurns, result.after.meanTurns);
  const spell = await run({ ...probe, draft: { effect: SPELL } });
  assert.equal(spell.ok, false);
  assert.ok(spell.issues.some(item => item.field === "atk"));
  const accepted = await run({ ...probe, draft: spell.suggested });
  assert.equal(accepted.ok, true);
  assert.deepEqual(accepted.card, spell.card);
  assert.equal(accepted.card.kind, "spell");
  assert.equal(accepted.card.level, 0);

  const worker = new Worker(new URL(import.meta.url), { workerData: module });
  try {
    const [[other, check]] = await once(worker, "message");
    assert.deepEqual(other, result);
    assert.deepEqual(check, base);
  } finally {
    await worker.terminate();
  }
  for (const bad of [
    null, [], {}, { ...probe, code: "not-a-card" },
    { ...probe, draft: { name: "ơ".repeat(2300) } },
    { ...probe, draft: { effect: "X1" } }, { ...probe, draft: { atk: NaN } },
    { ...probe, draft: { script: "not accepted" } },
    { ...probe, draft: { name: "<b>a</b>" } }, { ...probe, draft: { id: "MM-02" } },
    { ...match, pairs: 17 }, { ...match, bot: 2 }, { ...match, seed: "+123456789abcdef" },
    { ...match, home: "brainrot" }, { ...match, away: "" },
    { ...match, code: "X2", home: "phong-an" },
  ]) {
    const r = await run(bad);
    assert.equal(r.ok, false);
    assert.ok(r.issues.length > 0);
    assert.equal(Object.hasOwn(r, "after"), false);
  }

  for (const bot of [0, 1]) {
    const mirror = await run({ ...match, bot, seed: "ffffffffffffffff", away: match.home });
    checkStats(mirror, match.pairs);
    assert.equal(mirror.changed, 0);
    assert.deepEqual(mirror.before, mirror.after);
  }
  assert.deepEqual(await run(probe), base);
  console.log("Passed WASM ABI, independent worker, invalid inputs, changed draft, borrowed effects and mirror duels.");
  if (process.argv.includes("--all")) await fullMatrix(run);
}

function checkStats(r, pairs) {
  assert.equal(r.ok, true, JSON.stringify(r.issues));
  for (const x of [r.before, r.after]) {
    assert.equal(x.games, pairs * 2);
    assert.equal(x.errors, 0);
    assert.equal(x.wins + x.losses + x.draws, x.games);
    assert.equal(x.firstWins + x.secondWins, x.wins);
    assert.ok(x.turn1Wins <= x.wins);
    assert.ok(x.playedGames <= x.plays && x.playedGames <= x.games);
    assert.ok(x.meanTurns >= 1);
    assert.deepEqual(x.examples.map(row => row.first), [0, 1]);
    for (const row of x.examples) {
      assert.match(row.seed, /^[0-9a-f]{16}$/);
      assert.equal(row.seed, r.before.examples[row.first].seed);
      assert.ok(row.log.length >= 1 && row.log.length <= 3);
    }
  }
}

// Every tenth card, unchanged and then edited, in a real duel. The Rust tests
// already read back all of them.
async function fullMatrix(run) {
  const read = name => readFileSync(new URL("../../../arena/data/" + name, import.meta.url), "utf8");
  const codes = read("effects.jsonl").trimEnd().split("\n").map(line => JSON.parse(line).code);
  let cards = 0, duels = 0, played = 0, changed = 0, maxBytes = 0;
  for (const [i, code] of codes.entries()) {
    if (i % 10) continue;
    const out = await run({ op: "preview", code });
    assert.equal(out.ok, true, code);
    assert.deepEqual(out.card, out.base);
    if (out.locked || !out.decks.length) continue;
    const home = out.decks[0].id;
    const q = { ...match, code, home, away: home, pairs: 1, bot: i / 10 % 2, draft: out.original };
    const same = await run(q);
    checkStats(same, 1);
    assert.deepEqual(same.before, same.after, code);
    const [lo, hi] = out.options.atk;
    const trial = await run({ ...q, draft: { ...out.original, name: "Thử " + code, atk: Math.min(hi, lo + i * 7 % 4000) } });
    checkStats(trial, 1);
    assert.deepEqual(trial.base, out.base);
    cards++;
    played += trial.after.plays > 0;
    changed += trial.changed;
    duels += 8;
    maxBytes = Math.max(maxBytes, Buffer.byteLength(JSON.stringify(trial)));
  }
  assert.ok(cards > 50);
  console.log(JSON.stringify({ cards, duels, played, changed, maxBytes }));
}
