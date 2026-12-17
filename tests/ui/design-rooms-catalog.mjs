// npm run build:pages && node tests/ui/design-rooms-catalog.mjs
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { chromium, expect } from '@playwright/test';
import { preview } from 'vite';

const root = resolve(import.meta.dirname, '../..');
const server = await preview({
  root, configFile: false, base: '/meme-duel/', logLevel: 'error',
  preview: { host: '127.0.0.1', port: 0, open: false },
  build: { outDir: resolve(root, 'dist-pages') },
});
let browser;
try {
  const base = server.resolvedUrls.local[0];
  browser = await chromium.launch({ headless: true, channel: process.env.PLAYWRIGHT_CHANNEL });
  const page = await browser.newPage({ reducedMotion: 'reduce', serviceWorkers: 'block' });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/*', route => route.request().url().startsWith(base) ? route.continue() : route.abort());

  await page.goto(base + 'catalog.html?q=AH-01');
  for (const [code, file] of [['AH-01', 'docs/card-list-v1.md'], ['BR-01', 'docs/cards/expansion-01.md']]) {
    await page.locator('#q').fill(code);
    await expect(page).toHaveURL(base + 'catalog.html?q=' + code);
    await page.locator('.cat-card:not([hidden]) button').click();
    const source = page.locator('#detail[open] #d-src a');
    await expect(source).toHaveText(file);
    await expect(source).toHaveAttribute('href', 'https://github.com/JameSteven404/meme-duel/blob/main/' + file);
    await page.locator('#detail [data-close]').click();
  }

  await page.goto(base + 'deck.html');
  await page.locator('#q + .chips button').click();
  for (const [code, id] of [['AH-01', 'ai-hoi'], ['BR-01', 'tralalero-tralala']]) {
    await page.locator('#q').fill(code);
    await expect(page.locator('#lib .lib-item')).toHaveAttribute('data-id', id);
  }

  await page.goto(base + 'home.html');
  const input = page.locator('#join-code');
  await input.fill('k7q2xm');
  await page.locator('#join').click();
  await expect(page).toHaveURL(base + 'play.html?room=K7Q2XM');
  const lobbyCode = page.locator('#net-code');
  await expect(lobbyCode).toHaveValue('K7Q2XM');
  await lobbyCode.fill('K7Q2X0');
  await page.locator('#net-join button').click();
  await expect(lobbyCode).toHaveAttribute('aria-invalid', 'true');
  await expect(page.locator('#net-msg')).toContainText('A–Z');
  await lobbyCode.fill('K7Q2XM');
  await expect(lobbyCode).not.toHaveAttribute('aria-invalid', 'true');
  await expect(page.locator('#net-msg')).toBeEmpty();

  await page.goto(base + 'home.html');
  // Gán thẳng như khi khôi phục biểu mẫu, không phát sự kiện input.
  for (const value of ['ABC', 'AB&X=1', 'ABC#DE', 'AB%2FC', 'ABC0DE', 'AB1CDE', 'ABICDE', 'ABLCDE', 'ABOCDE']) {
    await input.evaluate((el, value) => { el.value = value; }, value);
    await page.locator('#join').click();
    await expect(page).toHaveURL(base + 'home.html');
    await expect(input).toHaveAttribute('aria-invalid', 'true');
    await expect(input).toBeFocused();
    await expect(page.locator('#join-msg')).not.toBeEmpty();
  }
  await input.fill('K7Q2XM');
  await expect(input).not.toHaveAttribute('aria-invalid', 'true');
  await expect(page.locator('#join-msg')).toBeEmpty();
  assert.deepEqual(errors, []);
  console.log('OK · liên kết nguồn, lọc bộ bài, mã phòng và thông báo lỗi');
} finally {
  await browser?.close();
  await server.close();
}
