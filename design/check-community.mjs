// Run after npm run build:pages. The landing page should not need a network or a sign-in.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from '@playwright/test';
import { preview } from 'vite';

const root = resolve(import.meta.dirname, '../dist-pages');
const server = await preview({
  configFile: false, base: '/meme-duel/', logLevel: 'error',
  preview: { port: 0, host: '127.0.0.1', open: false },
  build: { outDir: root },
});
const base = server.resolvedUrls.local[0];
let browser;
try {
  browser = await chromium.launch({ channel: process.env.PW_CHANNEL || undefined });
  for (const width of [320, 390, 768, 1024, 1110, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 850 }, hasTouch: width <= 390 });
    const errors = [];
    page.setDefaultTimeout(5000);
    page.on('pageerror', e => errors.push(e.message));
    page.on('response', r => { if (!r.ok()) errors.push(r.url()); });
    await page.route('**/*', r => {
      if (r.request().url().startsWith(base)) return r.continue();
      errors.push(r.request().url());
      return r.abort();
    });
    const menu = page.locator('#menu');
    const toggle = page.locator('#language');
    const noOverflow = async () => {
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), page.url() + ' at ' + width);
    };
    const capture = async (lang, suffix = '') => {
      if (process.env.SHOTS && [390, 1440].includes(width))
        await page.screenshot({ path: resolve(process.env.SHOTS, lang + width + suffix + '.png'), fullPage: !suffix });
    };
    for (const lang of ['vi', 'en']) {
      await page.goto(base + '?lang=' + lang);
      assert.equal(await page.locator('html').getAttribute('lang'), lang);
      await page.evaluate(async () => {
        await document.fonts.ready;
        for (const img of document.images) {
          img.loading = 'eager';
          await img.decode();
        }
      });
      await noOverflow();
      const urls = await page.locator('a').evaluateAll(links => links.map(a => a.href));
      for (const url of urls) {
        const { pathname, hash, searchParams } = new URL(url);
        if (url.startsWith(base)) {
          assert(existsSync(resolve(root, pathname.slice('/meme-duel/'.length))), url);
          if (hash) assert.equal(await page.locator(hash).count(), 1, url);
        } else {
          assert(/^https:\/\/(github\.com\/JameSteven404\/meme-duel(?:\/|$)|discord\.gg\/[\w-]+$|discord\.com\/channels\/1583004490683129859\/\d+$)/.test(url), url);
          assert(!/\/issues\/\d+/.test(pathname), 'Avoid fixed assignments: ' + url);
          if (pathname.endsWith('/issues')) assert.match(searchParams.get('q'), /is:open/);
        }
      }
      assert(urls.includes(base + 'play.html'));
      assert(urls.some(url => url.endsWith('/Meme-Duel-Windows-x64-v0.2.0.zip')));
      assert(urls.some(url => url.endsWith('/Meme-Duel-Studio-v0.2.0.zip')));
      assert.equal(urls.filter(url => url.includes('discord.gg/')).length, 2);
      assert.equal(await page.locator('.channels a').last().textContent(), lang === 'vi' ? '#vi-vietnamese' : '#en-english');
      await capture(lang);
      await capture(lang, '-top');
      if (width <= 1100) {
        await menu.click();
        await noOverflow();
        assert(await page.locator('nav').isVisible());
        await capture(lang, '-menu');
        await page.keyboard.press('Escape');
        assert(await page.locator('nav').isHidden());
        await menu.click();
      }
      await page.locator('nav a[href="#first"]').click();
      assert.equal(new URL(page.url()).hash, '#first');
      assert.equal(await page.locator('nav').isVisible(), width > 1100);
      if (width <= 1100) {
        const navBounds = await menu.boundingBox();
        assert(navBounds.y >= 0 && navBounds.y < 100);
        await menu.click();
        await page.locator('nav a[href="#community"]').click();
        assert.equal(new URL(page.url()).hash, '#community');
      }
      await page.locator('#quiz button').first().click();
      assert(await page.locator('#quiz p').nth(1).isVisible());
      await page.locator('[data-answer]').click();
      assert(await page.locator('#quiz p').last().isVisible());
      await page.locator('#first').evaluate(el => el.scrollIntoView());
      await capture(lang, '-lesson');
      for (const id of ['mates', 'duel']) {
        await page.locator('[aria-controls=' + id + ']').click();
        assert.equal(await page.locator('.screen img:visible').getAttribute('id'), id);
      }
      for (const id of ['dll', 'lan']) {
        await page.locator('a[href="#' + id + '"]').click();
        await page.locator('#' + id + '[open] p').waitFor();
        await page.locator('#' + id + ' summary').click();
        await page.locator('a[href="#' + id + '"]').click();
        await page.locator('#' + id + '[open] p').waitFor();
      }
      await toggle.click();
      const switched = lang === 'en' ? 'vi' : 'en';
      assert.equal(new URL(page.url()).hash, '#lan');
      assert.equal(new URL(page.url()).searchParams.get('lang'), switched);
      assert.equal(await page.locator('html').getAttribute('lang'), switched);
      assert(await page.locator('#quiz p').last().isVisible());
      await page.reload();
      await page.locator('#lan[open] p').waitFor();
      for (const summary of await page.locator('details:not(#lan) summary').all()) await summary.click();
      assert.equal(await page.locator('details[open]').count(), 5);
      await noOverflow();
    }
    if (width === 390 || width === 1440) {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(base);
      await page.locator('.hero a[href="./play.html"]').click();
      await page.locator('#pick-me .deck-opt[aria-pressed=true]').waitFor();
      await page.locator('#start').click();
      await page.waitForFunction(() =>
        !document.querySelector('#stage').inert && document.querySelector('#hand-me').childElementCount > 0, null, { timeout: 15000 });
      await capture('demo', '-hand');
    }
    assert.deepEqual(errors, []);
    console.log('Community · vi/en · ' + width + 'px OK');
    await page.close();
  }
  const plain = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 390, height: 820 } });
  await plain.goto(base);
  assert(await plain.locator('nav').isVisible());
  assert(await plain.locator('.hero a[href="./play.html"]').isVisible());
  assert(await plain.locator('#quiz').isHidden());
  console.log('Community · navigation, downloads, images, quiz, FAQ and static fallback OK');
} finally {
  await browser?.close();
  await server.close();
}
