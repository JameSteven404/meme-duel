import { deepStrictEqual, ok } from 'node:assert/strict';
import { resolve } from 'node:path';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { playDemo } from './demo.ts';
import { loadNodeCore, loadScripts } from './node-runtime.mjs';

const channel = process.argv[2] ?? (process.platform === 'win32' ? 'msedge' : undefined);
const server = await preview({
  configFile: resolve(import.meta.dirname, 'vite.config.mjs'),
  preview: { host: '127.0.0.1', port: 0, strictPort: true, open: false },
});
try {
  const address = server.httpServer.address();
  const browser = await chromium.launch({ channel });
  try {
    const context = await browser.newContext();
    const page = await context.newPage();
    const problems = [];
    const responses = [];
    page.on('pageerror', error => problems.push(error.message));
    page.on('console', message => {
      if (['error', 'warning'].includes(message.type())) problems.push(message.text());
    });
    context.on('response', response => {
      if (response.url().endsWith('.wasm')) {
        responses.push({ status: response.status(), contentType: response.headers()['content-type'] });
      }
    });
    await page.goto('http://127.0.0.1:' + address.port + '/', { waitUntil: 'load' });
    const status = page.locator('#status[data-state]');
    await status.waitFor({ timeout: 15000 });
    ok(await page.locator('#status[data-state="done"]').count(), await status.textContent());
    const { api, loadMs, elapsedMs, medianMs, p95Ms, ...browserDuel } = JSON.parse(await status.getAttribute('data-result'));
    const [core, scripts] = await Promise.all([loadNodeCore(), loadScripts('c99010000.lua')]);
    const { elapsedMs: nodeMs, ...nodeDuel } = playDemo(core, scripts, browserDuel.seed);
    deepStrictEqual(browserDuel, nodeDuel);
    deepStrictEqual(problems, []);
    deepStrictEqual(responses, [{ status: 200, contentType: 'application/wasm' }]);
    console.log(JSON.stringify({
      browser: browser.version(), channel, api, responses, problems,
      loadMs, elapsedMs, medianMs, p95Ms, nodeMs, ...browserDuel,
    }, null, 2));
  } finally {
    await browser.close();
  }
} finally {
  await new Promise((resolve, reject) => server.httpServer.close(error => error ? reject(error) : resolve()));
}
