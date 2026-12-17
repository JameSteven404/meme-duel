import test from 'node:test';
import assert from 'node:assert/strict';
import { deliver, notification, alreadySent } from '../github.mjs';

const repo = { full_name: 'JameSteven404/meme-duel', private: false };
const run = {
  id: 50001872972, workflow_id: 457582610, repository: repo, path: '.github/workflows/community-pr-events.yml',
  event: 'pull_request', display_title: 'PR #21 opened', head_branch: 'docs/pt-br',
  head_sha: 'a'.repeat(40), head_repository: { id: 42 }, pull_requests: [],
};
const event = { repository: repo, action: 'requested', workflow_run: { id: run.id, event: run.event } };
const pr = {
  number: 21, state: 'open', base: { repo, ref: 'main' },
  head: { repo: { id: 42 }, sha: run.head_sha, ref: run.head_branch },
};

test('a requested event can arrive before the Actions API has a title', async () => {
  const waits = [];
  const responses = [{ ...run, display_title: '', name: 'Community PR signal' }, run];
  const lookup = async path => {
    if (path === '/actions/runs/' + run.id) return responses.shift();
    assert.equal(path, '/pulls/21');
    return pr;
  };
  const body = await notification('workflow_run', event, lookup, async ms => waits.push(ms));
  assert.equal(body.embeds[0].url, 'https://github.com/' + repo.full_name + '/pull/21');
  assert.deepEqual(waits, [1000]);
});

test('a missing title has a bounded wait and never produces a connection test', async () => {
  let reads = 0;
  const lookup = async () => { reads++; return { ...run, display_title: null }; };
  assert.equal(await notification('workflow_run', event, lookup, async () => {}), undefined);
  assert.equal(reads, 3);
});

test('reject inconsistent workflow, branch and PR metadata even for a valid SHA', async () => {
  const check = (source, pull = pr) => notification('workflow_run', event,
    async path => path.startsWith('/actions/') ? source : pull);
  for (const patch of [
    { head_repository: { id: 42, private: true } },
    { head_branch: 'elsewhere' }, { pull_requests: [{ number: 24 }] },
    { display_title: 'PR #21 synchronize', name: 'PR #21 opened' },
    { display_title: ['PR #21 opened'] },
  ]) assert.equal(await check({ ...run, ...patch }), undefined);
  const wrong = { ...event, workflow_run: { ...event.workflow_run, path: 'wrong.yml' } };
  assert.equal(await notification('workflow_run', wrong, assert.fail), undefined);
  for (const patch of [{ head_sha: 'b'.repeat(40) }, { workflow_id: 23 }, { head_repository: { id: 2 } }]) {
    const request = { ...event, workflow_run: { ...event.workflow_run, ...patch } };
    assert.equal(await notification('workflow_run', request, async () => run), undefined);
  }
  assert.ok(await check({ ...run, pull_requests: [{ number: 21 }] }));
});

test('invalid dispatch values cannot fall through to a public connection test', async () => {
  for (const signal_run_id of [0, false, null, {}, '  ', [], '01']) {
    assert.equal(await notification('workflow_dispatch', { repository: repo, inputs: { signal_run_id } }, assert.fail), undefined);
  }
});

test('only successful sender runs for this signal suppress duplicate delivery', async () => {
  const sent = {
    display_title: 'Discord PR signal ' + run.id, conclusion: 'success', event: 'workflow_run',
    path: '.github/workflows/community-updates.yml',
  };
  const history = (...workflow_runs) => async path => {
    assert.equal(path, '/actions/workflows/community-updates.yml/runs?status=success&per_page=100');
    return { workflow_runs };
  };
  const manual = { repository: repo, inputs: { signal_run_id: String(run.id) } };
  assert.equal(await alreadySent('workflow_dispatch', manual, history(sent)), true);
  assert.equal(await alreadySent('workflow_run', event, history({ ...sent, event: 'workflow_dispatch' })), true);
  assert.equal(await alreadySent('workflow_run', event, history(
    { ...sent, display_title: sent.display_title + '1' }, { ...sent, conclusion: 'failure' },
    { ...sent, event: 'push' }, { ...sent, path: 'somewhere.yml' },
  )), false);
  assert.equal(await alreadySent('workflow_dispatch', { inputs: {} }, assert.fail), false);
  assert.equal(await alreadySent('push', {}, assert.fail), false);
  await assert.rejects(alreadySent('workflow_run', event, async () => ({})));
});

test('a 2xx without a Discord message ID is ambiguous and never retried', async () => {
  const url = 'https://discord.com/api/webhooks/' + '1'.repeat(18) + '/' + 'x'.repeat(64);
  for (const response of [new Response(null, { status: 204 }), new Response('{}'),
    new Response('invalid'), Response.json({ id: 'bad' })]) {
    let count = 0;
    await assert.rejects(deliver(url, {}, async () => { count++; return response; }), /could not be confirmed/);
    assert.equal(count, 1);
  }
});

test('retry transient run indexing failures but never a permission error', async () => {
  let reads = 0;
  const lookup = async path => {
    if (path === '/pulls/21') return pr;
    if (++reads === 1) throw new Error('not indexed', { cause: 404 });
    return run;
  };
  assert.ok(await notification('workflow_run', event, lookup, async () => {}));
  assert.equal(reads, 2);
  const denied = async () => { throw new Error('denied', { cause: 403 }); };
  await assert.rejects(notification('workflow_run', event, denied, assert.fail), /denied/);
});
