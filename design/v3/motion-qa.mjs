import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';

const url = process.argv[2];
assert.ok(url, 'Truyền URL đầy đủ của v3/duel.html trên bản Pages.');

const edge = await chromium.launch({ channel: 'msedge' });
try {
  const page = await edge.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'no-preference' });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  await page.goto(url);

  const opener = page.getByRole('button', { name: 'Thử hiệu ứng', exact: true });
  const skip = page.getByRole('button', { name: 'Bỏ qua', exact: true });
  async function choose(name) {
    await opener.click();
    await page.getByRole('button', { name, exact: true }).click();
  }
  async function settled() {
    await page.waitForFunction(() => document.querySelector('[data-action=motion]').getAttribute('aria-disabled') === 'false');
    assert.equal(await page.locator('#effects > *, [data-motion-concealed]').count(), 0);
    assert.equal(await skip.isVisible(), false);
  }

  await choose('Dung hợp');
  // The production CSS can serialize both time units. Inspect the values passed to WAAPI.
  const timing = await page.waitForFunction(() => {
    const layer = document.querySelector('#effects');
    const glyph = layer.querySelector('.motion-glyph');
    const sigil = glyph?.getAnimations()[0];
    if (!sigil || layer.dataset.beat !== 'gather') return false;
    const curtain = layer.querySelector('.motion-scrim').getAnimations()[0];
    return [sigil.effect.getTiming().duration, curtain.effect.getTiming().duration];
  });
  assert.deepEqual(await timing.jsonValue(), [480, 200]);
  await skip.click();
  await settled();
  assert.equal(await page.locator('[data-zone=you-monster-1] [data-card-id=thi-cuoi]').count(), 1);
  assert.equal(await page.locator('[data-zone=you-grave] .pile-number').textContent(), '4');

  await choose('Tấn công');
  await page.waitForFunction(() => document.querySelector('#effects').dataset.beat === 'impact');
  await page.keyboard.press('Escape');
  await settled();
  assert.equal(await page.locator('#rival-life').textContent(), '6900');
  assert.equal(await page.locator('[data-zone=rival-monster-2] .field-card').count(), 0);
  assert.equal(await page.locator('[data-zone=rival-grave] .pile-number').textContent(), '4');

  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await choose('Pendulum');
  await settled();
  assert.equal(await page.locator('[data-zone=you-monster-1] [data-card-id=cheems]').count(), 1);
  assert.equal(await page.locator('[data-zone=you-monster-5] [data-card-id=sau-bay]').count(), 1);

  await page.evaluate(() => { document.documentElement.style.fontSize = 'calc(2 * var(--md-font-size-body))'; });
  await opener.click();
  const lines = await page.locator('.motion-dialog-header').evaluate(header => {
    const range = document.createRange();
    return ['button', 'h2'].map(selector => {
      range.selectNodeContents(header.querySelector(selector));
      return range.getClientRects().length;
    });
  });
  assert.equal(lines[0], 1, 'Nhãn Đóng nằm trên một dòng khi chữ tăng lên 200%.');
  assert.ok(lines[1] <= 3, 'Tiêu đề ngắt theo từ khi chữ tăng lên 200%.');
  assert.deepEqual(errors, []);
  console.log('Edge ' + edge.version() + ' · thời lượng Pages, bỏ qua, giảm chuyển động và chữ 200% đều đạt.');
} finally {
  await edge.close();
}
