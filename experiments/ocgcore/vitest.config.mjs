import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: { include: ['experiments/ocgcore/compare.test.ts'], pool: 'threads' },
});
