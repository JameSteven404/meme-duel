// Trusted default-branch entry point for .github/workflows/community-updates.yml.
// No checkout of PR code, dependency installation, or incoming Discord bot token.
import { readFileSync } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';

const repository = 'JameSteven404/meme-duel';
const signalPath = '.github/workflows/community-pr-events.yml';
const home = 'https://github.com/' + repository;
const sha = /^[0-9a-f]{40}$/;
const isNumber = value => Number.isSafeInteger(value) && value > 0;
const actions = { opened: 'Mới / Opened', reopened: 'Mở lại / Reopened' };

// Leave unusual titles on GitHub. Avoid auto-links, markup, credentials, IPs,
// mentions, bidi and control characters. Never copy PR/issue bodies or commits.
function safeTitle(title) {
  if (typeof title !== 'string' || title.length > 150) return '';
  const clean = title.trim().normalize('NFC');
  if (!/^[\p{L}\p{M}\p{N} ,!?+()\[\]'’“”"—–-]+$/u.test(clean) ||
      /\S{32}|\]\(|\d{12}|(?:token|secret|password|api key)\b/iu.test(clean)) return '';
  return clean;
}

function message(title, path, color, author, summary) {
  const embed = { title, url: home + path, color };
  const description = safeTitle(summary);
  if (description) embed.description = description;
  if (typeof author === 'string' && /^[a-zA-Z0-9-]{1,39}$/.test(author)) {
    embed.footer = { text: 'GitHub · ' + author };
  }
  return { username: 'Meme Duel · GitHub', allowed_mentions: { parse: [] }, embeds: [embed] };
}

async function github(path) {
  const response = await fetch('https://api.github.com/repos/' + repository + path, {
    headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + process.env.GH_TOKEN },
    signal: AbortSignal.timeout(10_000), redirect: 'error',
  });
  if (!response.ok) {
    throw new Error('GitHub metadata HTTP ' + response.status, { cause: response.status });
  }
  return response.json();
}

// The requested event can precede both run indexing and title generation.
async function readSignal(id, lookup, sleep) {
  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt) await sleep(attempt * 1000);
    let run;
    try {
      run = await lookup('/actions/runs/' + id);
    } catch (error) {
      if (attempt < 2 && [404, 502, 503, 504].includes(error.cause)) continue;
      throw error;
    }
    if (run?.id !== id || run.repository?.full_name !== repository || run.repository.private !== false ||
        run.event !== 'pull_request' || run.path !== signalPath || typeof run.head_sha !== 'string' ||
        !sha.test(run.head_sha) || !isNumber(run.head_repository?.id) || run.head_repository.private === true ||
        typeof run.head_branch !== 'string' || !run.head_branch) return;
    const title = run.display_title || run.name;
    if (!title || title === 'Community PR signal') continue;
    if (typeof title !== 'string') return;
    const match = /^PR #([1-9]\d{0,9}) (opened|reopened)$/.exec(title);
    if (!match) return;
    return { run, number: Number(match[1]), action: match[2] };
  }
}

async function pullRequestSignal(id, lookup, sleep, requested) {
  if (!isNumber(id)) return;
  const signal = await readSignal(id, lookup, sleep);
  if (!signal) return;
  const { run, number, action } = signal;
  if (requested && (
    (requested.workflow_id != null && requested.workflow_id !== run.workflow_id) ||
    (requested.head_sha != null && requested.head_sha !== run.head_sha) ||
    (requested.head_repository?.id != null && requested.head_repository.id !== run.head_repository.id)
  )) return;
  // Forks can have an empty list. A populated list must corroborate the hint.
  if (run.pull_requests?.length && !run.pull_requests.some(pr => pr.number === number)) return;
  const pr = await lookup('/pulls/' + number);
  if (pr?.number !== number || pr.state !== 'open' || pr.base?.repo?.full_name !== repository ||
      pr.head?.ref !== run.head_branch || pr.head.sha !== run.head_sha ||
      pr.head.repo?.id !== run.head_repository.id) return;
  return message('PR #' + number + ' · ' + actions[action], '/pull/' + number,
    0x2ecc71, pr.user?.login, pr.title);
}

export async function notification(type, event, lookup = github, sleep = delay) {
  if (event.repository?.full_name !== repository || event.repository.private !== false) return;
  const actor = event.sender?.login;
  switch (type) {
    case 'issues': {
      const issue = event.issue;
      if (!Object.hasOwn(actions, event.action) || !isNumber(issue?.number) || issue.pull_request) return;
      return message('Issue #' + issue.number + ' · ' + actions[event.action], '/issues/' + issue.number,
        0x3498db, actor, issue.title);
    }
    case 'workflow_run':
      if (event.action !== 'requested' || event.workflow_run?.event !== 'pull_request' ||
          (event.workflow_run.path ?? event.workflow?.path ?? signalPath) !== signalPath) return;
      return pullRequestSignal(event.workflow_run.id, lookup, sleep, event.workflow_run);
    case 'push': {
      const branch = event.repository.default_branch;
      if (event.ref !== 'refs/heads/' + branch || branch !== 'main' || event.deleted ||
          !sha.test(event.after) || /^0+$/.test(event.after)) return;
      // A merged PR is also a push. Use only this trigger for merges, including
      // squash and rebase merges, so the same update cannot be announced twice.
      const prs = await lookup('/commits/' + event.after + '/pulls');
      const merged = prs.find(pr => isNumber(pr.number) && pr.merged_at && pr.merge_commit_sha === event.after &&
        pr.base?.repo?.full_name === repository && pr.base.ref === branch);
      if (merged) {
        return message('PR #' + merged.number + ' · Đã gộp / Merged', '/pull/' + merged.number,
          0xa782ff, merged.user?.login, merged.title);
      }
      return message('Cập nhật / Update · main · ' + event.after.slice(0, 7),
        '/commit/' + event.after, 0x2bbca4, actor);
    }
    case 'release': {
      const release = event.release;
      if (event.action !== 'published' || !release || release.draft) return;
      const version = /^v?\d{1,5}\.\d{1,5}\.\d{1,5}(?:-[a-z0-9-]{1,12}(?:\.\d{1,5})?)?$/i.test(release.tag_name)
        ? release.tag_name : '';
      return message('Bản phát hành / Release' + (version ? ' · ' + version : ''),
        version ? '/releases/tag/' + version : '/releases', 0xffcc33, actor, release.name);
    }
    case 'workflow_dispatch':
      if (event.inputs?.signal_run_id !== undefined && event.inputs.signal_run_id !== '') {
        const id = event.inputs.signal_run_id;
        if (typeof id !== 'string' || !/^[1-9]\d{0,15}$/.test(id) || !isNumber(Number(id))) return;
        return pullRequestSignal(Number(id), lookup, sleep);
      }
      return message('Kết nối thành công / Connected', '/actions/workflows/community-updates.yml',
        0x2bbca4, actor, 'GitHub → Discord');
  }
}

// Called only after validating the event. Automatic and manual senders share
// one concurrency group per signal. Ignore push titles and unrelated workflows.
export async function alreadySent(type, event, lookup = github) {
  const id = type === 'workflow_run' ? event.workflow_run.id :
    type === 'workflow_dispatch' ? event.inputs?.signal_run_id : undefined;
  if (!id) return false;
  const history = await lookup('/actions/workflows/community-updates.yml/runs?status=success&per_page=100');
  return history.workflow_runs.some(run =>
    run.path === '.github/workflows/community-updates.yml' && run.conclusion === 'success' &&
    (run.event === 'workflow_run' || run.event === 'workflow_dispatch') &&
    run.display_title === 'Discord PR signal ' + id);
}

export async function deliver(webhook, body, request = fetch, sleep = delay) {
  if (typeof webhook !== 'string' ||
      !/^https:\/\/discord\.com\/api\/(?:v10\/)?webhooks\/\d{17,20}\/[\w.-]{40,200}$/.test(webhook)) {
    throw new Error('Check MEME_DUEL_DISCORD_WEBHOOK in GitHub Actions secrets.');
  }
  // Wait for Discord acknowledgement. Only a rate limit explicitly confirms
  // non-delivery. Do not retry ambiguous timeouts or echo URLs/error bodies.
  for (let attempt = 0; attempt < 3; attempt++) {
    const response = await request(webhook + '?wait=true', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body), signal: AbortSignal.timeout(12_000), redirect: 'error',
    }).catch(() => { throw new Error('Discord delivery could not be confirmed.'); });
    if (response.ok) {
      const receipt = await response.json().catch(() => null);
      if (typeof receipt?.id === 'string' && /^\d{17,20}$/.test(receipt.id)) return;
      throw new Error('Discord delivery could not be confirmed.');
    }
    if (response.status === 429 && attempt < 2) {
      const seconds = Number(response.headers.get('retry-after') || 2);
      if (seconds > 0 && seconds <= 20) {
        await sleep(Math.ceil(seconds * 1000));
        continue;
      }
    }
    throw new Error('Discord delivery HTTP ' + response.status);
  }
}

if (import.meta.main) {
  try {
    const event = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8'));
    const type = process.env.GITHUB_EVENT_NAME;
    const payload = await notification(type, event);
    if (payload && await alreadySent(type, event)) {
      console.log('Skipped a previously delivered PR signal.');
    } else if (payload) {
      await deliver(process.env.MEME_DUEL_DISCORD_WEBHOOK, payload);
      console.log('Discord confirmed delivery.');
    } else if (type === 'workflow_run' || type === 'workflow_dispatch') {
      console.error('PR signal did not match an open PR at the original commit. Check run metadata before replaying.');
      process.exitCode = 1;
    } else {
      console.log('No matching public event.');
    }
  } catch (error) {
    // Do not include exception details from fetch or untrusted event data.
    const safe = /^(?:GitHub metadata HTTP \d{3}|Discord delivery HTTP \d{3}|Check MEME_DUEL_DISCORD_WEBHOOK in GitHub Actions secrets\.)$/;
    console.error(safe.test(error.message) ? error.message : 'Could not confirm community notification.');
    process.exitCode = 1;
  }
}
