import { defineConfig } from '@playwright/test';
import { resolve } from 'node:path';

// Mỗi chiều rộng là một viewport CSS. 390 px dùng thiết lập cảm ứng và viewport di động.
const viewports = [
  { width: 1920, height: 1080 },
  { width: 1440, height: 900 },
  { width: 1280, height: 800 },
  { width: 768, height: 1024 },
  { width: 390, height: 844 },
];
const output = process.env.DESIGN_QA_OUTPUT;
if (!output) throw new Error('Chạy npm run design-qa để dựng bản Pages và tạo thư mục báo cáo.');

export default defineConfig({
  testDir: '.',
  fullyParallel: true,
  testMatch: '**/*.pw.*',
  snapshotPathTemplate: '{testDir}/baselines/{platform}/{projectName}/{arg}{ext}',
  outputDir: resolve(output, 'artifacts'),
  reporter: [
    ['dot'],
    ['../../scripts/design-qa/reporter.mjs'],
  ],
  workers: 2,
  timeout: 120_000,
  retries: 0,
  maxFailures: 0,
  use: {
    baseURL: process.env.DESIGN_QA_URL,
    browserName: 'chromium',
    channel: 'msedge',
    headless: true,
    locale: 'vi-VN',
    timezoneId: 'Asia/Ho_Chi_Minh',
    reducedMotion: 'reduce',
    serviceWorkers: 'block',
  },
  projects: [
    {
      name: 'probe',
      testMatch: 'probe.pw.ts',
      use: { viewport: viewports.at(-1), deviceScaleFactor: 2, isMobile: true, hasTouch: true },
    },
    ...viewports.flatMap((viewport) => [1, 2].map((deviceScaleFactor) => ({
      name: `${viewport.width}x${viewport.height}-dpr${deviceScaleFactor}`,
      testMatch: 'audit.pw.mjs',
      use: {
        viewport,
        deviceScaleFactor,
        isMobile: viewport.width === 390,
        hasTouch: viewport.width === 390,
      },
    }))),
  ],
});
