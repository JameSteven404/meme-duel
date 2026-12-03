import { expect, test } from '@playwright/test';
import { inspectLayout, type Finding } from '../../scripts/design-qa/layout';
import { inspectAccessibility, listenForErrors } from '../../scripts/design-qa/page-audit';

const art = 'iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAIAAAAlC+aJAAAAr0lEQVR42u3ZPQ6CMBQA4EI4gwkDl3B0gsXNA8kB9E4uMHkRBi/h4EY6ImDk53tTl7b50tfk9TU5HC9hzZGGlQfAvyP73dKv9t6P8/LqBAAAAAAAAAA2UAtlt/OYbQbPetcPKQQAAAAAAAAAsBdAEnen417akiPu80khgDnvwLxvq+5U9ePi2XiRAQAAAAAAAAAATP4f+KJabKvRNaYUAgAAAAAAAAiL7Mw5AYCNAT4uUxgIjTAQYwAAAABJRU5ErkJggg==';
const markup = (bad: boolean) => `<!doctype html>
<html lang="vi">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Mẫu kiểm UI</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; padding: 16px; background: #fdf2d4; color: #16324d; font: 16px/24px Arial, sans-serif; }
  h1 { font-size: 24px; line-height: 32px; margin: 0 0 16px; }
  section { margin-bottom: 16px; }
  #contrast { background: #fff; color: #1a1a1a; padding: 8px; }
  #group { display: flex; gap: 12px; padding: 8px; background: #ddd7c9; }
  button { min-width: 64px; height: 44px; border: 1px solid #16324d; background: #16324d; color: #fff; }
  #text { overflow: hidden; white-space: nowrap; font: 16px/24px monospace; margin: 0; }
  #art { display: block; width: 32px; height: 32px; }
  #background { width: 80px; height: 48px; background: linear-gradient(transparent, #1ab89333), url(data:image/png;base64,${art}) left top / 32px auto no-repeat; }
  #stripe { height: 16px; width: 100%; background: #1ab893; }
  ${bad ? `
    #contrast { color: #aaa; }
    #group { padding: 6px; }
    #group button:nth-child(2) { margin-left: 8px; }
    #small { min-width: 32px; height: 32px; }
    #text { width: 96px; }
    #art { width: 64px; height: 64px; }
    #background { background-size: auto, 64px auto; }
    #stripe { width: calc(100vw + 24px); }
  ` : ''}
</style>
<main>
  <h1>Mẫu kiểm chất lượng</h1>
  <section><p id="contrast">Tương phản chữ và nền</p></section>
  <section id="group"><button id="small">A</button><button>B</button><button>C</button></section>
  <section><p id="text">0123456789ABCDEFGHIJ</p></section>
  <section><img id="art" alt="Họa tiết mẫu" src="data:image/png;base64,${art}"></section>
  <section id="background" aria-hidden="true"></section>
  <div id="stripe" aria-hidden="true"></div>
</main>
${bad ? '<script>console.error("QA probe")</script>' : ''}
</html>`;

test('phát hiện lỗi có đối chứng trên Edge', async ({ page }, info) => {
  const runtime: Finding[] = [];
  listenForErrors(page, runtime);
  await page.setContent(markup(false));
  const check = () => page.evaluate(inspectLayout, { width: 390, touch: true });
  const before = await check();
  expect(before.viewport).toMatchObject({ documentWidth: 390, scrollWidth: 390, dpr: 2 });
  expect(before.imagesMeasured).toBe(2);
  expect(before.findings).toEqual([]);
  expect((await inspectAccessibility(page)).filter(({ check }) => !check.endsWith('-review'))).toEqual([]);
  const reference = await page.screenshot({ type: 'webp', scale: 'device', path: info.outputPath('clean-current.webp') });
  expect(reference).toMatchSnapshot('clean.webp', { threshold: 0.1, maxDiffPixels: 0 });

  await page.setContent(markup(true));
  const after = await check();
  const axe = await inspectAccessibility(page);
  expect(after.viewport.scrollWidth).toBe(430);
  const issue = (name: string, target: string) => after.findings.find((f) => f.check === name && f.target === target)?.detail;
  expect(issue('horizontal-scroll', 'html')).toContain('dư 40 px');
  expect(issue('grid-4px', '#group')).toContain('6 px');
  expect(issue('uneven-spacing', '#small')).toContain('12–20 px, chênh 8 px');
  expect(issue('touch-44px', '#small')).toContain('32 × 32 CSS px');
  expect(issue('text-overflow', '#text')).toMatch(/vượt [\d.]+ px ngang/);
  expect(issue('image-upscale', '#art')).toContain('64 × 64 px, cần 128 × 128 px ở DPR 2 (2×');
  expect(issue('image-upscale', '#background')).toContain('128 × 128 px ở DPR 2 (2×, nền 64px');
  expect(axe).toEqual(expect.arrayContaining([expect.objectContaining({ check: 'axe-color-contrast', target: '#contrast' })]));
  expect(runtime).toEqual(expect.arrayContaining([expect.objectContaining({ check: 'console-error', detail: 'QA probe' })]));
  await page.screenshot({ path: info.outputPath('regressed.webp'), scale: 'device' });
  await info.attach('probe-audit', { contentType: 'application/json', body: JSON.stringify({ before, after, axe, runtime }) });
});
