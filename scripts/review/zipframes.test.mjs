import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync,spawnSync} from 'node:child_process';
import {mkdtempSync,writeFileSync,readdirSync,readFileSync,unlinkSync,rmdirSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {render} from './reel.mjs';

const cli=fileURLToPath(new URL('./reel.mjs',import.meta.url));
const ffmpeg=args=>execFileSync('ffmpeg',['-nostdin','-v','error','-xerror',...args]);

// A complete take short enough to compare every decoded frame and audio sample.
test('Xuất trực tiếp từ ZIP cho cùng hình, âm và mốc như thư mục gốc',t=>{
  const dir=mkdtempSync(join(tmpdir(),'duel-phim-thử-'));
  const file=name=>join(dir,name);
  t.after(()=>{
    for(const name of readdirSync(dir)) unlinkSync(file(name));
    rmdirSync(dir);
  });
  ffmpeg(['-f','lavfi','-i','testsrc2=s=160x90:r=30','-frames:v','6',
    '-start_number','0','-q:v','2',file('%05d.jpg')]);
  ffmpeg(['-f','lavfi','-i','anullsrc=r=48000:cl=stereo','-t','0.2',file('audio.wav')]);
  writeFileSync(file('done.txt'),'PASS movie 6\r\n');
  writeFileSync(file('chapters.tsv'),'0\tMở ván\n3\tLượt 1 · Đáp trả\n');
  const fixture=`
import zipfile
from pathlib import Path
names=sorted(p.name for p in Path('.').iterdir() if p.suffix in ('.jpg','.tsv','.wav','.txt'))
for kind in ('clip','broken','missing','extra','duplicate'):
    with zipfile.ZipFile(kind+'.zip','x') as archive:
        for name in reversed(names):
            if kind=='missing' and name=='00001.jpg':
                continue
            archive.write(name)
        if kind=='extra':archive.writestr('sub/path.jpg','x')
        if kind=='duplicate':archive.write('00000.jpg')
raw=bytearray(Path('broken.zip').read_bytes())
pos=raw.index(Path('00004.jpg').read_bytes())
raw[pos+30]^=1
Path('broken.zip').write_bytes(raw)
`;
  execFileSync('python',['-I','-B','-W','ignore','-c',fixture],{cwd:dir});
  render(dir,file('original.mp4'));
  const frames=readdirSync(dir).filter(n=>n.endsWith('.jpg'));
  for(const name of frames)unlinkSync(file(name));
  render(file('clip.zip'),file('test.mp4'));
  const decoded=name=>ffmpeg(['-i',file(name),'-map','0:v:0','-map','0:a:0','-f','hash','-']);
  assert.deepEqual(decoded('original.mp4'),decoded('test.mp4'));
  assert.throws(()=>render(file('clip.zip'),file('test.mp4')),/tên MP4 mới/);
  const before=readdirSync(dir).sort();
  const keep=readFileSync(file('test.mp4'));
  for(const kind of ['broken','missing','extra','duplicate']){
    const p=spawnSync(process.execPath,[cli,file(kind+'.zip'),file('bad.mp4')],{encoding:'utf8'});
    assert.notEqual(p.status,0,kind);
    assert.match(p.stderr,/CRC|khung|không hợp lệ/);
    assert.deepEqual(readdirSync(dir).sort(),before,kind);
  }
  assert.deepEqual(keep,readFileSync(file('test.mp4')));
  assert(!before.some(n=>n.endsWith('.jpg')||n.startsWith('.duel-film-')));
});
