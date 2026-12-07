// node tests/review/art-adjustment.edge.mjs <URL Pages local> <thư mục ảnh> [--before]
import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from '@playwright/test';

const [base, folder, phase] = process.argv.slice(2);
if (!base?.endsWith('/') || !folder || (phase && phase !== '--before')) {
  throw new Error('Cần URL có dấu / cuối và thư mục để lưu ảnh.');
}
const cards = [
  ['vo-tri', 'Vô tri', 'normal'], ['cheems', 'Cheems', 'effect'], ['quay-xe', 'Quay xe', 'pend'],
  ['khong-ai-hoi', 'Không Ai Hỏi', 'link'], ['block', 'Block', 'spell'],
  ['doi-trang-thay-den', 'Đổi trắng thay đen', 'trap'],
];

const compare = async (page, id, name) => {
  await page.locator('#f-q').fill(id);
  await page.getByRole('button', { name: 'Xem ảnh lá ' + name, exact: true }).click();
  await page.locator('#review-media img').first().evaluate((img) => img.decode());
};

const focusFrame = async (page) => {
  const frame = page.locator('#art-frame');
  await frame.scrollIntoViewIfNeeded();
  const rect = await frame.boundingBox();
  assert.ok(rect);
  return rect;
};

const numeric = (page, id) => page.locator(id).evaluate((input) => input.valueAsNumber);
const panX = (page) => page.locator('#art-crop').evaluate((el) => parseFloat(el.style.getPropertyValue('--art-adjust-x')));

async function mouseGestures(page) {
  const rect = await focusFrame(page);
  const x = rect.x + rect.width / 2, y = rect.y + rect.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.wheel(0, -150);
  await page.waitForFunction(() => document.querySelector('#art-zoom').valueAsNumber > 100);
  const before = await panX(page);
  await page.mouse.down();
  await page.mouse.move(x + 18, y - 9, { steps: 4 });
  await page.mouse.up();
  assert.ok(Math.abs(await panX(page) - before - 1800 / rect.width) < 0.05);

  await page.locator('#art-handle').scrollIntoViewIfNeeded();
  const handle = await page.locator('#art-handle').boundingBox();
  const current = await page.locator('#art-frame').boundingBox();
  assert.ok(handle && current);
  await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2);
  await page.mouse.down();
  await page.mouse.move(current.x + current.width * 0.85, current.y + current.height / 2, { steps: 6 });
  await page.mouse.up();
  assert.ok(Math.abs(await numeric(page, '#art-angle') - 90) < 3);
}

async function touchGestures(context, page) {
  const cdp = await context.newCDPSession(page);
  const rect = await focusFrame(page);
  const x = rect.x + rect.width / 2, y = rect.y + rect.height / 2;
  const send = (type, touchPoints = []) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  try {
    const touch = (offset, id) => ({ x: x + offset, y, id });
    await send('touchStart', [touch(0, 1)]);
    await send('touchMove', [touch(24, 1)]);
    await send('touchEnd');
    assert.ok(await panX(page) > 0);

    await send('touchStart', [touch(-30, 1), touch(30, 2)]);
    await send('touchMove', [touch(-63, 1), touch(63, 2)]);
    await send('touchEnd');
    assert.ok(await numeric(page, '#art-zoom') > 140);
  } finally { await cdp.detach(); }
}

async function controls(page) {
  const rect = await focusFrame(page);
  await page.locator('#art-frame').focus();
  const original = await panX(page);
  await page.keyboard.press('ArrowRight');
  assert.ok(Math.abs(await panX(page) - original - 100 / rect.width) < 0.05);
  await page.keyboard.press('Shift+ArrowLeft');
  assert.ok(Math.abs(await panX(page) - original + 900 / rect.width) < 0.05);
  await page.keyboard.press('Control+z');
  assert.ok(Math.abs(await panX(page) - original - 100 / rect.width) < 0.05);
  await page.keyboard.press('Control+Shift+z');
  assert.ok(Math.abs(await panX(page) - original + 900 / rect.width) < 0.05);

  await page.locator('#art-zoom').fill('73');
  await page.locator('#art-zoom').press('Tab');
  await page.locator('#art-angle').fill('-17');
  await page.locator('#art-angle').press('Tab');
  await page.getByRole('button', { name: 'Xoay phải 1 độ' }).click();
  assert.equal(await numeric(page, '#art-angle'), -16);
  await page.getByRole('button', { name: 'Xoay trái 15 độ' }).click();
  assert.equal(await numeric(page, '#art-angle'), -31);
  await page.locator('#art-fit').selectOption('contain');
  assert.equal(await page.locator('#art-gaps').isVisible(), true);
  await page.locator('#art-background').selectOption('blur');
  assert.equal(await page.locator('#art-crop').getAttribute('data-art-background'), 'blur');
}

await mkdir(folder, { recursive: true });
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  for (const width of [1440, 390]) {
    const mobile = width === 390;
    const context = await browser.newContext({
      viewport: { width, height: mobile ? 844 : 900 }, deviceScaleFactor: mobile ? 2 : 1,
      hasTouch: mobile, isMobile: mobile, reducedMotion: 'reduce',
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));
    await page.goto(new URL('images-review.html', base).href);
    await page.locator('#f-group option').nth(1).waitFor({ state: 'attached' });
    await page.locator('#replace-mode').check();
    for (const [id, name, type] of cards) {
      await compare(page, id, name);
      if (phase === '--before') {
        await page.screenshot({ path: join(folder, `before-${width}-${id}.png`) });
        await page.locator('#close-review').click();
        continue;
      }
      await page.locator('#edit-official-art').click();
      await page.waitForFunction(() => !document.querySelector('#art-tools').disabled && !document.querySelector('#art-editor').hidden);
      const frame = await page.locator('#art-frame').boundingBox();
      const preview = await page.locator(`#art-preview .mc--${type} .mc-art`).boundingBox();
      assert.ok(frame && preview && Math.abs(frame.width / frame.height - preview.width / preview.height) < 0.002);
      if (mobile) await touchGestures(context, page);
      else await mouseGestures(page);
      await controls(page);
      if (id === cards[0][0]) {
        await page.locator('#art-grid').click();
        await page.locator('#art-center').click();
        assert.equal(await page.locator('#art-guides').getAttribute('class'), 'art-guides is-grid is-centered');
        await page.locator('#art-reset').click();
        assert.equal(await numeric(page, '#art-angle'), 0);
        await page.locator('#art-undo').click();
        assert.equal(await numeric(page, '#art-angle'), -31);
      }
      await focusFrame(page);
      await page.screenshot({ path: join(folder, `after-${width}-${id}.png`) });
      assert.equal(await page.locator('#review-scroll').evaluate((el) => el.scrollWidth - el.clientWidth), 0);
      await page.locator('#art-close').click();
      await page.locator('#close-review').click();
    }
    if (!phase) {
      await page.goto(new URL('catalog.html', base).href);
      await page.locator('.cat-card:has(> .mc[data-id="quay-xe"]) .cat-card-action').click();
      await page.getByRole('link', { name: 'Căn chỉnh ảnh' }).click();
      await page.waitForFunction(() => !document.querySelector('#art-tools').disabled && !document.querySelector('#art-editor').hidden);
      assert.equal(await numeric(page, '#art-angle'), -31);
      await page.locator('#close-review').click();
      const download = page.waitForEvent('download');
      await page.locator('#export').click();
      const file = await download;
      const result = JSON.parse(await readFile(await file.path(), 'utf8'));
      assert.deepEqual(result.artAdjust.map(({ id }) => id).sort(), cards.map(([id]) => id).sort());
      assert.ok(result.artAdjust.every(({ imageSha256, adjustment }) => /^[a-f0-9]{64}$/.test(imageSha256) && adjustment.rotate === -31));
    }
    assert.deepEqual(errors, []);
    console.log(`Edge ${browser.version()} · ${width} px · ${cards.length} lá`);
    await context.close();
  }
} finally { await browser.close(); }
