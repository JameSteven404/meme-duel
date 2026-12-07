import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { applyApproved, cropFilter } from './apply-approved.mjs';
import { buildIndex } from './build-index.mjs';

const ORANGE = Buffer.from('UklGRiQAAABXRUJQVlA4TBcAAAAvT8ALAAfQq3a3pf8BICH8f69F9D/1AgA=', 'base64');
const BLUE = Buffer.from('UklGRiQAAABXRUJQVlA4TBcAAAAvT8ALAAdQvIr0tf8BICH8f69F9D/1AgA=', 'base64');
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');

function setup(t) {
  const root = mkdtempSync(join(tmpdir(), 'meme-duel-apply-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const out = join(root, 'cards'), candidatesDir = join(out, '_candidates');
  mkdirSync(candidatesDir, { recursive: true });
  const json = (path, data) => writeFileSync(path, JSON.stringify(data));
  const batches = (file, data) => {
    const path = join(root, file + '.json');
    json(path, data);
    return path;
  };
  const cards = [
    { id: 'one', name: 'Một', candidates: [{ file: 'one-a.webp', note: 'codex: ảnh mới' }, { file: 'one-b.webp', note: 'audit-reject: sai meme' }] },
    { id: 'two', name: 'Hai', candidates: [{ file: 'two-a.webp', url: 'https://example.org/photo', note: 'downloader: ảnh mới' }] },
    { id: 'three', name: 'Ba', candidates: [{ file: 'three-a.webp', note: 'fill-concept: ảnh cũ' }, { file: 'three-new.webp' }] },
    { id: 'other', name: 'Khác', candidates: [{ file: 'missing.webp' }] },
  ];
  json(join(candidatesDir, 'manifest.json'), { cards });
  for (const [file, data] of Object.entries({ 'one-a.webp': ORANGE, 'one-b.webp': BLUE, 'two-a.webp': BLUE, 'three-a.webp': ORANGE, 'three-new.webp': BLUE })) {
    writeFileSync(join(candidatesDir, file), data);
  }
  return {
    out, candidatesDir, batch: batches, apply: (...paths) => applyApproved(paths, { out, candidatesDir }),
    read: (file) => readFileSync(join(out, file)), put: (file, data) => writeFileSync(join(out, file), data),
    readJson: (file) => JSON.parse(readFileSync(join(out, file), 'utf8')),
  };
}

test('gộp nhiều đợt, giữ ảnh và credit cũ, chỉ loại đúng ứng viên đã quyết', (t) => {
  const f = setup(t);
  f.put('one.webp', ORANGE);
  f.put('credits.json', JSON.stringify({ one: { name: 'Một', quality: 88, url: 'https://example.org/old' } }));
  const first = f.batch('first', {
    approved: [{ id: 'one', file: 'one-b.webp' }],
    rejected: [{ id: 'three', files: ['three-a.webp'] }, 'one'],
  });
  const next = f.batch('next', { approved: [{ id: 'two', file: 'two-a.webp', crop: 'contain' }] });
  const result = f.apply(first, next);
  assert.deepEqual(result.done, ['two']);
  assert.deepEqual(result.skipped, ['one', 'one']);
  assert.deepEqual(result.problems, []);
  assert.deepEqual(f.read('one.webp'), ORANGE);
  assert.equal(f.read('two.webp').toString('ascii', 8, 12), 'WEBP');
  assert.equal(f.readJson('credits.json').one.url, 'https://example.org/old');
  assert.equal(f.readJson('credits.json').two.crop, 'contain');
  assert.deepEqual(f.readJson('rejected.json'), { three: ['three-a.webp'] });

  const prior = f.read('credits.json');
  const replay = f.apply(first, next);
  assert.deepEqual(replay.done, []);
  assert.equal(replay.rejectionChanges, 0);
  assert.deepEqual(f.read('credits.json'), prior);
});

test('chỉ đổi ảnh khi mã SHA-256 còn khớp và giữ bản cũ nếu chuyển ảnh lỗi', (t) => {
  const f = setup(t);
  f.put('one.webp', ORANGE);
  const bad = f.batch('bad-crop', { approved: [{ id: 'one', file: 'one-b.webp', crop: 'toString', replaceIfSha256: sha(ORANGE) }] });
  const good = f.batch('replace', { approved: [{ id: 'one', file: 'one-b.webp', replaceIfSha256: sha(ORANGE) }] });
  assert.equal(f.apply(bad).problems.length, 1);
  assert.deepEqual(f.read('one.webp'), ORANGE);
  assert.deepEqual(f.apply(good).done, ['one']);
  const replaced = f.read('one.webp');
  assert.notDeepEqual(replaced, ORANGE);
  assert.deepEqual(f.apply(good).skipped, ['one']);
  assert.deepEqual(f.read('one.webp'), replaced);
  assert.match(cropFilter('top'), /^crop=/);
});

test('giữ định dạng loại cũ và đọc hết các đợt trước khi ghi', (t) => {
  const f = setup(t);
  const legacy = f.batch('legacy', { approved: [], rejected: ['three'] });
  const invalid = f.batch('invalid', { approved: 'không phải mảng' });
  assert.throws(() => f.apply(legacy, invalid), /mảng approved/);
  assert.throws(() => f.read('rejected.json'), { code: 'ENOENT' });
  assert.deepEqual(f.apply(legacy).problems, []);
  assert.deepEqual(f.readJson('rejected.json'), { three: ['three-a.webp', 'three-new.webp'] });
});

test('chỉ mục duyệt giữ cờ nguồn, đánh dấu audit và bỏ ứng viên đã dọn', (t) => {
  const f = setup(t);
  f.put('one.webp', ORANGE);
  f.put('rejected.json', JSON.stringify({ three: ['three-a.webp'] }));
  const index = buildIndex(f.candidatesDir);
  assert.equal(index.one.file, '../one.webp');
  assert.equal(index.three.file, 'three-new.webp');
  const entries = new Map(f.readJson('_candidates/review-index.json').map((e) => [e.id, e]));
  assert.deepEqual(entries.get('one').c, [['one-a.webp', 'c'], ['one-b.webp', 'r']]);
  assert.deepEqual(entries.get('two').c, [['two-a.webp', 'd']]);
  assert.deepEqual(entries.get('three').c, [['three-a.webp', 'f'], ['three-new.webp']]);
  assert.deepEqual(entries.get('other').c, []);
});

const adjustment = (id, overrides = {}) => ({ id, scale: 1.5, x: -0.03, y: 0.1, rotate: 16, fit: 'contain', background: 'blur', ...overrides });

test('áp nhiều đợt căn ảnh, kiểm SHA và đặt lại đúng lá', (t) => {
  const f = setup(t);
  f.put('one.webp', ORANGE);
  f.put('two.webp', BLUE);
  f.put('art-adjust.json', JSON.stringify([adjustment('three'), adjustment('two')]));
  const first = f.batch('first', { artAdjust: [
    { id: 'one', imageSha256: sha(ORANGE), adjustment: adjustment('one') },
    { id: 'three', imageSha256: sha(ORANGE), adjustment: null },
  ] });
  const second = f.batch('second', { approved: [], rejected: [], artAdjust: [
    { id: 'one', imageSha256: sha(BLUE), adjustment: adjustment('one', { rotate: 70 }) },
    { id: 'two', imageSha256: sha(BLUE), adjustment: null },
  ] });
  const result = f.apply(first, second);
  assert.equal(result.artChanges, 2);
  assert.deepEqual(result.skipped, ['three', 'one']);
  assert.deepEqual(result.problems, []);
  assert.deepEqual(f.readJson('art-adjust.json'), [adjustment('one'), adjustment('three')]);
  assert.deepEqual(f.read('one.webp'), ORANGE);
  assert.deepEqual(f.read('two.webp'), BLUE);
  assert.throws(() => f.read('credits.json'), { code: 'ENOENT' });
  assert.equal(f.apply(first, second).artChanges, 0);
});

test('gắn ứng viên đã căn nguyên byte và ghép thay đổi trên bản ảnh vừa gắn', (t) => {
  const f = setup(t);
  f.put('art-adjust.json', JSON.stringify([adjustment('three')]));
  const candidate = f.batch('candidate', { approved: [{ id: 'two', file: 'two-a.webp', crop: 'right', artAdjust: adjustment('two') }] });
  const next = f.batch('next', { artAdjust: [{ id: 'two', imageSha256: sha(BLUE), adjustment: adjustment('two', { rotate: 75 }) }] });
  const result = f.apply(candidate, next);
  assert.deepEqual(result.done, ['two']);
  assert.equal(result.artChanges, 2);
  assert.deepEqual(f.read('two.webp'), BLUE);
  assert.deepEqual(f.readJson('art-adjust.json'), [adjustment('three'), adjustment('two', { rotate: 75 })]);
  assert.equal(f.readJson('credits.json').two.crop, null);
  assert.equal(f.readJson('credits.json').two.quality, null);
  assert.equal(f.apply(candidate, next).artChanges, 0);
});

test('biến đổi lỗi bị chặn và ảnh thay thế chỉ dùng bản căn của chính nó', (t) => {
  const f = setup(t);
  f.put('one.webp', ORANGE);
  f.put('art-adjust.json', JSON.stringify([adjustment('one'), adjustment('three')]));
  const invalid = f.batch('invalid', { artAdjust: [{ id: 'one', imageSha256: sha(ORANGE), adjustment: adjustment('one', { fit: 'bad' }) }] });
  assert.equal(f.apply(invalid).problems.length, 1);
  assert.deepEqual(f.readJson('art-adjust.json'), [adjustment('one'), adjustment('three')]);
  const newArt = adjustment('one', { x: 0.2 });
  const replace = f.batch('replace', { approved: [{ id: 'one', file: 'one-b.webp', replaceIfSha256: sha(ORANGE), artAdjust: newArt }] });
  assert.deepEqual(f.apply(replace).done, ['one']);
  assert.deepEqual(f.read('one.webp'), BLUE);
  assert.deepEqual(f.readJson('art-adjust.json'), [newArt, adjustment('three')]);
});
