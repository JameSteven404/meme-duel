import { errors, type Page } from '@playwright/test';
import axe, { type AxeResults } from 'axe-core';
import { inspectLayout, type Finding, type LayoutAudit } from './layout';

type Timings = {
  domContentLoadedMs: number | null;
  loadMs: number | null;
  firstContentfulPaintMs: number | null;
  readyMs: number;
};

export interface PageAudit {
  browser: string;
  layout?: LayoutAudit;
  timings?: Timings;
  findings: Finding[];
}

export function listenForErrors(page: Page, findings: Finding[]) {
  const targetURL = (value: string) => {
    if (!URL.canParse(value)) return 'document';
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.origin + url.pathname : url.protocol;
  };
  const seen = new Set<string>();
  const add = (finding: Finding) => {
    const key = JSON.stringify(finding);
    if (seen.has(key)) return;
    seen.add(key);
    findings.push(finding);
  };
  page.on('pageerror', (error) => {
    add({ check: 'page-error', severity: 'high', target: 'document', detail: error.message });
  });
  page.on('console', (message) => {
    const type = message.type();
    if (type !== 'error' && type !== 'warning') return;
    const loc = message.location();
    add({
      check: type === 'error' ? 'console-error' : 'console-warning',
      severity: type === 'error' ? 'medium' : 'low',
      target: `${targetURL(loc.url)}:${loc.lineNumber + 1}`,
      detail: message.text(),
    });
  });
  page.on('requestfailed', (request) => {
    const error = request.failure()?.errorText;
    if (error === 'net::ERR_ABORTED') return; // Image selection and navigation may supersede a request.
    add({ check: 'resource-error', severity: 'medium', target: targetURL(request.url()), detail: error ?? 'Không tải được.' });
  });
  page.on('response', (response) => {
    if (response.status() < 400) return;
    add({ check: 'http-error', severity: 'medium', target: targetURL(response.url()), detail: `HTTP ${response.status()}` });
  });
}

export async function inspectAccessibility(page: Page): Promise<Finding[]> {
  await page.addScriptTag({ content: axe.source });
  const result = await page.evaluate(async () => {
    const engine = (window as unknown as { axe: typeof axe }).axe;
    return engine.run({
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
      resultTypes: ['violations', 'incomplete'],
      // The WCAG 2.2 target-size rule is opt-in in axe. The project separately checks 44 CSS px.
      rules: { 'target-size': { enabled: true } },
    });
  }) as AxeResults;
  const rows = (items: AxeResults['violations'], review: boolean): Finding[] => items.flatMap((rule) => rule.nodes.map((node) => ({
    check: `axe-${rule.id}${review ? '-review' : ''}`,
    severity: review ? 'low' : ['critical', 'serious'].includes(node.impact ?? rule.impact ?? '') ? 'high' : 'medium',
    target: node.target.map((part) => typeof part === 'string' ? part : part.join(' / ')).join(' → '),
    detail: node.failureSummary?.trim() || rule.help,
  })));
  return [...rows(result.violations, false), ...rows(result.incomplete, true)];
}

export async function auditPage(page: Page, url: string, pathname: string, width: number, audit: PageAudit) {
  const response = await page.goto(url, { timeout: 25_000, waitUntil: 'domcontentloaded' });
  if (!response?.ok() || page.url() !== url) {
    throw new Error(`Điều hướng thất bại (${response?.status() ?? 'không có HTTP status'}).`);
  }
  try {
    await page.waitForLoadState('load', { timeout: 8_000 });
  } catch (error) {
    // Optional resources can stall after the DOM is usable. Measure the rendered page.
    if (!(error instanceof errors.TimeoutError)) throw error;
  }

  // These dashboards publish completion only after their own asynchronous measurements.
  const readyFlag = new Map([
    ['card-qa.html', '__cardQa'],
    ['qa.html', '__qa'],
    ['text-audit.html', '__textAudit'],
  ]).get(pathname);
  if (readyFlag) {
    await page.waitForFunction((flag) => Boolean((window as unknown as Record<string, unknown>)[flag]),
      readyFlag, { timeout: 18_000 });
  }
  const ready = await page.evaluate(async () => {
    const images = Array.from(document.images).filter((img) => {
      const bounds = img.getBoundingClientRect();
      return img.currentSrc && bounds.bottom > 0 && bounds.top < innerHeight
        && bounds.right > 0 && bounds.left < innerWidth;
    });
    const resources = Promise.all([document.fonts.ready, ...images.map((img) => img.decode().catch(() => {}))]);
    let timer: number | undefined;
    const settled = await Promise.race([
      resources.then(() => true),
      new Promise<false>((done) => { timer = window.setTimeout(() => done(false), 5_000); }),
    ]);
    clearTimeout(timer);
    for (let i = 0; i < 2; i++) await new Promise(requestAnimationFrame);
    const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
    const fcp = performance.getEntriesByName('first-contentful-paint')[0];
    const ms = (value: number) => Math.round(value * 10) / 10;
    return {
      settled,
      domContentLoadedMs: nav?.domContentLoadedEventEnd ? ms(nav.domContentLoadedEventEnd) : null,
      loadMs: nav?.loadEventEnd ? ms(nav.loadEventEnd) : null,
      firstContentfulPaintMs: fcp ? ms(fcp.startTime) : null,
      readyMs: ms(performance.now()),
    };
  });
  const { settled, ...timings } = ready;
  audit.timings = timings;
  if (!settled) audit.findings.push({
    check: 'settle-timeout', severity: 'medium', target: 'document', detail: 'Phông hoặc ảnh trong viewport chưa ổn định sau 5.000 ms.',
  });
  if (timings.loadMs === null) audit.findings.push({
    check: 'load-incomplete', severity: 'medium', target: 'document',
    detail: `Chưa có loadEventEnd lúc đo ở ${timings.readyMs} ms.`,
  });
  else if (timings.loadMs > 3000) audit.findings.push({
    check: 'slow-load', severity: 'medium', target: 'document', detail: `load ${timings.loadMs} ms, ngưỡng 3.000 ms.`,
  });
  audit.layout = await page.evaluate(inspectLayout, { width, touch: width === 390 });
  audit.findings.push(...audit.layout.findings, ...await inspectAccessibility(page));
}
