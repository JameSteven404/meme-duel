import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { auditPage, listenForErrors } from '../../scripts/design-qa/page-audit.ts';

const pages = JSON.parse(readFileSync(process.env.DESIGN_QA_MANIFEST, 'utf8'));
const duelStill = readFileSync(resolve(import.meta.dirname, 'stable-duel.css'), 'utf8');
for (const pathname of pages) {
  test(pathname, async ({ page, browser, viewport, deviceScaleFactor }, info) => {
    const audit = { browser: browser.version(), findings: [] };
    listenForErrors(page, audit.findings);
    const snapshot = pathname.split('/');
    snapshot[snapshot.length - 1] += '.webp';
    let current;
    try {
      const url = new URL(pathname.split('/').map(encodeURIComponent).join('/'), process.env.DESIGN_QA_URL);
      if (pathname === 'economy/index.html') {
        await page.addInitScript((timestamp) => { Date.now = () => timestamp; }, Date.parse('2026-12-03T10:00:00+07:00'));
      }
      await auditPage(page, url.href, pathname, viewport.width, audit);
      expect(audit.layout?.viewport.dpr).toBe(deviceScaleFactor);
      current = info.outputPath('captured.webp');
      const pixels = await page.screenshot({
        type: 'webp',
        path: current,
        animations: 'disabled',
        caret: 'hide',
        scale: 'device',
        timeout: 45_000,
        style: pathname === 'duel.html' ? duelStill : undefined,
      });
      expect(pixels).toMatchSnapshot(snapshot, {
        threshold: 0.1,
        // Edge can sample the same downscaled card art differently across paints.
        maxDiffPixelRatio: 0.0005,
      });
    } finally {
      await info.attach('audit', {
        body: JSON.stringify({
          ...audit,
          layout: audit.layout && { ...audit.layout, findings: undefined },
          pathname,
          expected: info.snapshotPath(...snapshot),
          current,
          viewport,
          deviceScaleFactor,
        }),
        contentType: 'application/json',
      });
    }
  });
}
