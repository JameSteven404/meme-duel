// Build bản chơi thử (thư mục design/) để đưa lên GitHub Pages.
import { defineConfig } from 'vite';
import { readdirSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const root = resolve(import.meta.dirname, 'design');

// Mọi trang .html trong design/ (kể cả design/fx, design/gacha khi có) đều được build.
function htmlPages(dir: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) Object.assign(out, htmlPages(p));
    else if (name.endsWith('.html')) out[relative(root, p).replace(/\\/g, '/').replace(/\.html$/, '')] = p;
  }
  return out;
}

export default defineConfig({
  root,
  base: process.env.PAGES_BASE ?? '/meme-duel/',
  // Ảnh lá bài nằm ở public/cards/ (gốc repo), dùng chung cho mọi trang.
  publicDir: resolve(import.meta.dirname, 'public'),
  build: {
    outDir: resolve(import.meta.dirname, 'dist-pages'),
    emptyOutDir: true,
    rollupOptions: { input: htmlPages(root) },
  },
});
