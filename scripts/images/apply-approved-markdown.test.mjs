import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { applyApproved } from './apply-approved.mjs';

test('bảng nguồn giữ nguyên văn bản và không để dữ liệu thoát khỏi ô hoặc liên kết', (t) => {
  const out = mkdtempSync(join(tmpdir(), 'md-credits-'));
  t.after(() => rmSync(out, { recursive: true, force: true }));
  const candidatesDir = join(out, '_candidates');
  mkdirSync(candidatesDir);
  const old = {
    code: 'D0', name: 'Cũ', url: 'http://example.org/old%20photo', page: 'file:///photo.jpg',
    context: 'https://demo@example.org/', license: 'CC0', license_url: 'https://example.org/a\\b',
  };
  writeFileSync(join(out, 'credits.json'), JSON.stringify({ before: old }));
  const candidate = {
    file: 'demo.webp', author: 'A\\|B | C\\D', license: 'CC [BY]',
    license_url: 'https://example.org/by/', url: 'https://example.org/a(b)|c?x=1&y=2',
    page: 'https://example.org/a\n| extra |', context: 'https://',
  };
  const card = { id: 'demo', code: 'D1', name: 'Một\r\n  Hai', meme: '[a](b)', candidates: [candidate] };
  writeFileSync(join(candidatesDir, 'manifest.json'), JSON.stringify({ cards: [card] }));
  writeFileSync(join(candidatesDir, candidate.file), 'fixture');
  const artAdjust = { id: card.id, scale: 1, x: 0, y: 0, rotate: 0, fit: 'cover', background: 'solid' };
  const batch = join(out, 'batch.json');
  writeFileSync(batch, JSON.stringify({ approved: [{ id: card.id, file: candidate.file, artAdjust }] }));
  assert.deepEqual(applyApproved([batch], { out, candidatesDir }).done, ['demo']);
  const credits = JSON.parse(readFileSync(join(out, 'credits.json'), 'utf8'));
  assert.deepEqual(credits.before, old);
  assert.equal(credits.demo.author, candidate.author);
  assert.equal(credits.demo.url, candidate.url);
  const rows = readFileSync(join(out, 'CREDITS.md'), 'utf8').trimEnd().split('\n').slice(-3);
  assert.deepEqual(rows, [
    '|---|---|---|---|---|',
    '| D0 | Cũ |  | [ảnh](http://example.org/old%20photo) | CC0 |',
    '| D1 | Một Hai | \\[a\\](b) | [ảnh](https://example.org/a%28b%29%7Cc?x=1&y=2) | ' +
      'A\\\\\\|B \\| C\\\\D · [CC \\[BY\\]](https://example.org/by/) |',
  ]);
});
