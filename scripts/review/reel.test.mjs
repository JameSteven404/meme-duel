import {test} from 'node:test';
import assert from 'node:assert/strict';
import {chapters} from './reel.mjs';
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
