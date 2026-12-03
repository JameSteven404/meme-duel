import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
// @ts-expect-error The public image indexing API is JavaScript.
import { buildIndex } from '../../scripts/images/build-index.mjs';

test('chỉ mục ảnh bỏ qua ứng viên đã mất tệp và giữ ảnh chính thức', () => {
  const root = mkdtempSync(join(tmpdir(), 'meme-duel-image-index-'));
  try {
    const dir = join(root, '_candidates');
    mkdirSync(dir);
    for (const name of ['rejected.webp', 'available.webp']) writeFileSync(join(dir, name), '');
    writeFileSync(join(root, 'official.webp'), '');
    writeFileSync(join(root, 'rejected.json'), JSON.stringify({ fallback: ['rejected.webp'] }));
    writeFileSync(join(dir, 'manifest.json'), JSON.stringify({ cards: [
      { id: 'fallback', candidates: ['missing.webp', 'rejected.webp', 'available.webp'].map(file => ({ file })) },
      { id: 'empty', candidates: [{ file: 'missing.webp' }] },
      { id: 'official', candidates: [{ file: 'missing.webp' }] },
    ] }));

    expect(buildIndex(dir)).toMatchObject({
      fallback: { file: 'available.webp', official: false },
      empty: { file: null, official: false },
      official: { file: '../official.webp', official: true },
    });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
