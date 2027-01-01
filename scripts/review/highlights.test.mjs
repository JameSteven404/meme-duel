import assert from 'node:assert/strict';
import {test} from 'node:test';
import {ranges} from './highlights.mjs';

const list=[{origin:'a.mp4',source:180,start:0,title:'Vào ván'},{origin:'b.mp4',source:0,start:120,title:'Tủ ván'}];
const plan={file:'nhanh.mp4',frames:211,list};
const probe=()=>({streams:[
  {codec_type:'video',width:1600,height:900,r_frame_rate:'30/1',avg_frame_rate:'30/1',nb_frames:'300'},
  {codec_type:'audio',duration:'10.000'}
]});
test('đổi về đúng khung nguồn ở sát đường cắt và cuối phim',()=>{
  const [a,b]=ranges(plan,probe);
  assert.equal(a.count,120);
  assert.equal(a.source+a.count-1,299);
  assert.equal(b.start,a.end);
  assert.equal(b.source,0);
  assert.equal(b.source+b.count-1,90);
});
test('từ chối mốc sai, tên tệp ngoài thư mục và chương giả',()=>{
  for(const edit of [{start:1},{source:181},{source:-1},{source:6.2},{origin:'../clip.mp4'},
    {origin:plan.file},{title:'Cảnh\n[CHAPTER]'},{title:''}]){
    assert.throws(()=>ranges({...plan,list:[{...list[0],...edit},list[1]]},probe));
  }
  for(const frames of [119,120,120.5,null])assert.throws(()=>ranges({...plan,frames},probe));
  assert.throws(()=>ranges({...plan,list:[]},probe));
});
test('tệp nguồn phải có đủ âm, đúng tốc độ và cùng độ phân giải',()=>{
  for(const edit of [{avg_frame_rate:'60/1'},{r_frame_rate:'60/1'},{width:1280},{nb_frames:'89'}])
    assert.throws(()=>ranges(plan,name=>{
      const result=probe();if(name==='b.mp4')Object.assign(result.streams[0],edit);return result;
    }));
  assert.throws(()=>ranges(plan,()=>({streams:[probe().streams[0]]})));
  assert.throws(()=>ranges(plan,()=>({streams:[probe().streams[0],{codec_type:'audio',duration:'8.0'}]})));
});
