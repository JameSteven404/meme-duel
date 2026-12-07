import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { vi } from 'vitest';
// @ts-expect-error The public image approval API is JavaScript.
import { applyApproved } from '../../scripts/images/apply-approved.mjs';
import { DEFAULT_ART } from '../../src/ui/card/art-adjustment';

vi.mock('node:child_process', () => ({
  execFileSync: (_command: string, args: string[]) => copyFileSync(args[args.indexOf('-i') + 1], args.at(-1)!),
}));

test('duyệt ảnh giữ tên tác giả, đường dẫn giấy phép và thông tin chỉnh ảnh', () => {
  const out = mkdtempSync(join(tmpdir(), 'meme-duel-image-credits-'));
  try {
    const candidatesDir = join(out, '_candidates');
    mkdirSync(candidatesDir);
    writeFileSync(join(candidatesDir, 'sample-a.webp'), 'ảnh mẫu');
    const licenseUrl = 'https://creativecommons.org/licenses/by/3.0/';
    const candidate = { file: 'sample-a.webp', author: 'Tác giả mẫu', license: 'CC BY 3.0', license_url: licenseUrl };
    writeFileSync(join(candidatesDir, 'manifest.json'), JSON.stringify({ cards: [
      { id: 'sample', name: 'Ảnh mẫu', candidates: [candidate] },
    ] }));
    const batch = join(out, 'batch.json');
    writeFileSync(batch, JSON.stringify({ approved: [{ id: 'sample', file: candidate.file, crop: 'top' }] }));

    expect(applyApproved([batch], { out, candidatesDir })).toMatchObject({ done: ['sample'], problems: [] });
    const credits = JSON.parse(readFileSync(join(out, 'credits.json'), 'utf8'));
    expect(credits.sample).toMatchObject({
      author: candidate.author, license: candidate.license, license_url: licenseUrl, crop: 'top',
    });
    const rendered = readFileSync(join(out, 'CREDITS.md'), 'utf8');
    expect(rendered).toContain('Tác giả mẫu');
    expect(rendered).toContain(`[CC BY 3.0](${licenseUrl})`);
    expect(rendered).toContain('Ảnh WebP đã được chỉnh khung và đổi kích thước khi cần.');
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});

test('đổi ảnh bằng kiểu cắt cũ gỡ bản căn của ảnh vừa thay', () => {
  const out = mkdtempSync(join(tmpdir(), 'meme-duel-image-replace-'));
  try {
    const candidatesDir = join(out, '_candidates');
    mkdirSync(candidatesDir);
    const art = { id: 'sample', ...DEFAULT_ART, rotate: 15 }, other = { ...art, id: 'other' };
    writeFileSync(join(out, 'art-adjust.json'), JSON.stringify([art, other]));
    writeFileSync(join(out, 'sample.webp'), 'ảnh cũ');
    writeFileSync(join(candidatesDir, 'sample-a.webp'), 'ảnh mới');
    writeFileSync(join(candidatesDir, 'manifest.json'), JSON.stringify({ cards: [
      { id: 'sample', candidates: [{ file: 'sample-a.webp' }] },
    ] }));
    const replaceIfSha256 = createHash('sha256').update('ảnh cũ').digest('hex');
    const batch = join(out, 'batch.json');
    writeFileSync(batch, JSON.stringify({ approved: [{ id: 'sample', file: 'sample-a.webp', crop: 'top', replaceIfSha256 }] }));
    expect(applyApproved([batch], { out, candidatesDir })).toMatchObject({ done: ['sample'], artChanges: 1 });
    expect(JSON.parse(readFileSync(join(out, 'art-adjust.json'), 'utf8'))).toEqual([other]);
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
