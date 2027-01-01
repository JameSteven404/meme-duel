import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync, spawnSync} from 'node:child_process';
import {mkdtempSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chapters, loudness} from './reel.mjs';
const files=['00000.jpg','00001.jpg','00002.jpg','audio.wav'];
const run=(rows,items=files)=>chapters('PASS movie 3\r\n',rows,items);
test('Giữ dấu và mốc theo khung hình',()=>{
  assert.deepEqual(run('0\tĐỡ đòn\r\n2\tHồi máu\r\n').list[1],{start:2,title:'Hồi máu'});
});
test('Từ chối thiếu khung, lẫn bản quay, mốc sai và kịch bản chưa đạt',()=>{
  for(const row of ['','1\tA','0\tA\n0\tB','0\tA\n3\tB','0\tA\n2\tB\n1\tC'])assert.throws(()=>run(row));
  assert.throws(()=>run('0\tA',['00000.jpg','00002.jpg','00003.jpg','audio.wav']),/Thiếu khung/);
  assert.throws(()=>run('0\tA',files.concat('00003.jpg')));
  assert.throws(()=>chapters('FAIL movie 3','0\tA',files));
});
test('Không xuất phim khi thiếu WAV hoặc game đã thay tiếng thiếu bằng khoảng lặng',()=>{
  assert.throws(()=>run('0\tA',files.slice(0,-1)),/thiếu âm thanh/);
  assert.throws(()=>chapters('PASS movie 3','0\tA',files,'Missing sound Sound/test-1.wav'),/thiếu âm thanh/);
  assert.equal(chapters('PASS movie 3','0\tA',files,'Movie PASS').frames,3);
});
test('Nâng tiếng nhỏ có cú va lớn tới -16 LUFS bằng một độ lợi không đổi',()=>{
  const dir=mkdtempSync(join(tmpdir(),'duel-am-')),wav=join(dir,'a.wav');
  try{
    execFileSync('ffmpeg',['-v','error','-f','lavfi','-i',
      "aevalsrc='.03*sin(880*PI*t)+.4*between(mod(t,3),1,1.06)*sin(400*PI*t)':s=48000:d=12",'-ac','2',wav]);
    const af=loudness(wav);
    const listen=(...filters)=>spawnSync('ffmpeg',['-hide_banner','-nostdin','-i',wav,'-af',filters.join(),'-f','null','-'],{encoding:'utf8'}).stderr;
    const level=(from,...filters)=>+/mean_volume: (\S+)/.exec(listen(...filters,'atrim='+from+':'+(from+.7),'volumedetect'))[1];
    const end=listen(af,'ebur128=peak=true').split('Summary').pop();
    assert.ok(Math.abs(+/I:\s+(\S+)/.exec(end)[1]+16)<.6,end);
    assert.ok(+/Peak:\s+(\S+)/.exec(end)[1]<=-1.4,end);
    const [first,last]=[.2,9.2].map(t=>level(t,af)-level(t));
    assert.ok(first>3&&Math.abs(first-last)<.2,first+' '+last);
  }finally{rmSync(dir,{recursive:true,force:true});}
});
