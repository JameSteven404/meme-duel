import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: { include: ['experiments/ocgcore/*.test.ts'], pool: 'threads' },
});
