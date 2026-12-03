import { defineConfig } from 'vite';

export default defineConfig({
  root: import.meta.dirname,
  base: './',
  publicDir: false,
  server: { host: '127.0.0.1', fs: { allow: [import.meta.dirname] } },
  build: { target: 'es2022' },
  worker: { format: 'es' },
});
