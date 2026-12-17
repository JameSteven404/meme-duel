import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, join} from 'node:path';
import test from 'node:test';

test('bộ gom ảnh chỉ nhúng JPEG mẫu sạch, chặn XMP thường và mở rộng', t => {
    const root = mkdtempSync(join(tmpdir(), 'md-inbox-jpeg-'));
    t.after(() => rmSync(root, {recursive: true, force: true}));
    const put = (name, data) => {
        const file = join(root, name);
        mkdirSync(dirname(file), {recursive: true});
        writeFileSync(file, data);
    };
    const inbox = join(root, 'scripts/arena/inbox');
    mkdirSync(inbox, {recursive: true});
    for (const name of ['build.mjs', 'zip.mjs', 'files.mjs', 'credit.mjs', 'page.js', 'timing.js', 'template.html', 'style.css'])
        copyFileSync(join(import.meta.dirname, name), join(inbox, name));
    copyFileSync(join(import.meta.dirname, '../review.mjs'), join(root, 'scripts/arena/review.mjs'));
    const card = {code: 'D1', name: 'Mẫu', art: 'demo'};
    const row = {code: card.code, no: '01', title: card.name, need: 'Ảnh mẫu', category: 'replacement'};
    const sha256 = createHash('sha256').update('fixture').digest('hex');
    put('public/cards/demo.webp', 'fixture');
    const data = {
        source: {cards: [card]}, illustrations: {D1: {mode: 'ready'}}, 'print-aliases': {},
        'art-inbox': {version: 1, batch: 'TEST', rows: [row]},
        'meme-review': {D1: {name: card.name, art: 'match', meme: '', note: 'Đang kiểm tra',
            status: 'unresolved', sources: [], sha256}},
    };
    for (const [name, value] of Object.entries(data)) put('arena/data/' + name + '.json', JSON.stringify(value));
    for (const name of ['Medium.ttf', 'ExtraBold.ttf', 'BlackItalic.ttf'])
        put('arena/assets/fonts/BeVietnamPro-' + name, 'font');
    put('arena/assets/fonts/bevietnampro-OFL.txt', 'license');
    for (const name of ['meme-duel', 'mark']) put('arena/brand/' + name + '.svg', '<svg/>');

    function build(out, payload, prefix = Buffer.alloc(0)) {
        const app1 = Buffer.from(payload, 'ascii');
        const jpeg = Buffer.concat([
            Buffer.from([0xff, 0xd8]), prefix, Buffer.from([0xff, 0xe1, 0, app1.length + 2]), app1, Buffer.from([0xff, 0xd9]),
        ]);
        put('unity/MemeDuel/Assets/StreamingAssets/Art/demo.jpg', jpeg);
        const result = spawnSync(process.execPath, ['scripts/arena/inbox/build.mjs', '--output', out],
            {cwd: root, windowsHide: true, encoding: 'utf8'});
        return {result, jpeg, html: join(root, out, 'Gom-anh.html')};
    }
    const clean = build('clean', 'fixture');
    assert.equal(clean.result.status, 0, clean.result.stderr);
    assert.ok(readFileSync(clean.html, 'utf8').includes('data:image/jpeg;base64,' + clean.jpeg.toString('base64')));
    const app0 = Buffer.concat([Buffer.from([0xff, 0xe0, 0, 16]), Buffer.alloc(14)]);
    const stamp = 'Exif\0\0' + '\0'.repeat(56) + '0123456789abcdef\0';
    const known = build('known', stamp, app0);
    assert.equal(known.result.status, 0, known.result.stderr);
    assert.ok(readFileSync(known.html, 'utf8').includes('data:image/jpeg;base64,' + known.jpeg.toString('base64')));
    for (const [name, marker] of [
        ['exif', 'Exif\0\0fixture'],
        ['xap', 'http://ns.adobe.com/xap/1.0/\0fixture'],
        ['extended', 'http://ns.adobe.com/xmp/extension/\0fixture'],
    ]) {
        const bad = build(name, marker);
        assert.equal(bad.result.status, 1);
        assert.match(bad.result.stderr, /Cần kiểm lại ảnh thu nhỏ D1/);
        assert.equal(existsSync(bad.html), false);
    }
});
