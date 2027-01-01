import assert from 'node:assert/strict';
import {test} from 'node:test';
import {timeline} from './join.mjs';

const part=(frames,...chapters)=>({
  streams:[{codec_type:'video',width:1600,height:900,r_frame_rate:'30/1',avg_frame_rate:'30/1',nb_frames:String(frames)},
    {codec_type:'audio',duration:String(frames/30)}],
  chapters:chapters.map(([start,title])=>({start_time:(start/30).toFixed(6),tags:{title}}))});
const join=parts=>timeline(Object.keys(parts).map(n=>'E:/phim/'+n),f=>parts[f.slice(8)]);
test('mốc của phần sau cộng đúng số khung của các phần trước',()=>{
  const {frames,pieces,marks}=join({'kho.mp4':part(1239,[0,'Mở kho bài'],[238,'Tìm lá']),
    'tran.mp4':part(8657,[0,'Sảnh chính'],[62,'Chọn bộ bài'],[8567,'Kết quả']),'cuoi.mp4':part(31,[0,'Hết'])});
  assert.equal(frames,1239+8657+31);
  assert.deepEqual(marks.map(m=>[m.start,m.end,m.title]),[[0,238,'Mở kho bài'],[238,1239,'Tìm lá'],[1239,1301,'Sảnh chính'],
    [1301,9806,'Chọn bộ bài'],[9806,9896,'Kết quả'],[9896,9927,'Hết']]);
  assert.deepEqual(pieces.map(p=>[p.file,p.source,p.count]),
    [['E:/phim/kho.mp4',0,1239],['E:/phim/tran.mp4',0,8657],['E:/phim/cuoi.mp4',0,31]]);
});
test('phần không có mốc đầu vẫn có một mốc mang tên tệp',()=>{
  assert.deepEqual(join({'a.mp4':part(30),'b.mp4':part(60,[20,'Giữa'])}).marks.map(m=>[m.start,m.title]),
    [[0,'a'],[30,'b'],[50,'Giữa']]);
});
test('từ chối một phần, trùng tên, khác cỡ hình và thiếu âm',()=>{
  assert.throws(()=>join({'a.mp4':part(30)}));
  assert.throws(()=>timeline(['E:/x/a.mp4','E:/y/a.mp4'],()=>part(30)));
  const wide=part(30);wide.streams[0].width=1920;
  assert.throws(()=>join({'a.mp4':part(30),'b.mp4':wide}),/độ phân giải/);
  const mute=part(30);mute.streams.pop();
  assert.throws(()=>join({'a.mp4':part(30),'b.mp4':mute}),/âm/);
});
