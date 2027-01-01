// Check or import the original Blender outputs. Import never overwrites a differing asset.
import { readFileSync as read, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const assets=fileURLToPath(new URL('../../unity/MemeDuel/Assets/',import.meta.url));
const field=join(assets,'StreamingAssets/Field');
const ids=['keystroke','roast','mixtape'];
const args=process.argv.slice(2);
assert(args.length===0 || (args.length===2 && args[0]==='--from' && args[1]),'Dùng --from <thư mục Blender> hoặc để trống.');
const source=args.length?resolve(args[1]):null;
const digest=b=>createHash('sha256').update(b).digest('hex');
const unique=new Set(), files=new Map();
function stage(name,bytes) {
  const path=join(field,name);
  assert(!unique.has(digest(bytes)),name+' · trùng nội dung');
  unique.add(digest(bytes));
  if(source) {
    const guid=digest('MemeDuel/Field/'+name).slice(0,32);
    const meta='fileFormatVersion: 2\nguid: '+guid+'\nDefaultImporter:\n  externalObjects: {}\n  userData:\n  assetBundleName:\n  assetBundleVariant:\n';
    for(const [dest,body] of [[path,bytes],[path+'.meta',Buffer.from(meta)]]){
      if(!existsSync(dest))files.set(dest,body);
      else assert(read(dest).equals(body),dest+' · khác nội dung, giữ nguyên');
    }
  }else{
    const meta=read(path+'.meta','utf8');
    assert(meta.split(/\r?\n/).includes('guid: '+digest('MemeDuel/Field/'+name).slice(0,32)),name+' · sai mã Unity');
  }
}
// Validate JPEG dimensions without decoding or using platform-specific libraries.
function image(name,b,width,height) {
  assert.equal(b.readUInt16BE(0),0xffd8,name);
  assert.equal(b.readUInt16BE(b.length-2),0xffd9,name);
  for(let pos=2;pos+9<b.length;){
    const marker=b.readUInt16BE(pos),len=b.readUInt16BE(pos+2);
    assert((marker&0xff00)===0xff00 && len>=2 && pos+2+len<=b.length,name);
    if(marker===0xffc0||marker===0xffc2){
      assert.deepEqual([b.readUInt16BE(pos+7),b.readUInt16BE(pos+5)],[width,height],name);
      stage(name,b);
      return;
    }
    pos+=len+2;
  }
  assert.fail('Hỏng khung JPEG '+name);
}
const data=JSON.parse(read(join(assets,'Resources/ThemeSets.json'),'utf8'));
assert(data.sets[0].price[0]===0 && data.sets[4].style===4 && data.sets[4].price[0]>0,'Sân cơ bản miễn phí, sân nhiều màu đổi bằng Cá khô');
const legacy=read(join(field,'meme.rel'));
for(const id of ids){
  const grid=read(join(source??field,id+'.rel'));
  const [nx,ny,w,h]=[0,4,8,12].map(i=>grid.readUInt32LE(i));
  assert.deepEqual([nx,ny,w,h],[406,229,4055,2280],id+' · sai máy quay');
  assert.equal(grid.length,16+nx*ny*6,id+' · số điểm sâu');
  assert(grid.subarray(0,16).equals(legacy.subarray(0,16)),id+' · lệch vỉ cắt bệ và mộ');
  for(let k=16;k<grid.length;k+=2)
    if((grid.readUInt16LE(k)&0x7c00)===0x7c00)assert.fail(id+' · tọa độ không hữu hạn ở byte '+k);
  stage(id+'.rel',grid);
  for(const [key,high] of [['-near.jpg',1209],['-far.jpg',1071]])
    image(id+key,read(join(source??field,id+key)),w,high);
  const tag='photo-'+id+'.jpg';
  let photo;
  if(source){
    const p=spawnSync('ffmpeg',['-v','error','-nostdin','-i',join(source,id+'.png'),'-vf',
      'crop=3744:1536,scale=624:256:flags=lanczos,format=yuvj444p','-an','-frames:v','1','-q:v','2','-f','mjpeg','pipe:1']);
    assert.equal(p.status,0,p.stderr?.toString()||p.error?.message||id);
    photo=p.stdout;
  }else photo=read(join(field,tag));
  image(tag,photo,624,256);
}
for(const [path,b] of files)writeFileSync(path,b,{flag:'wx'});
console.log('Ba sân · 6 nửa khớp máy quay · 278.922 điểm 3D · 3 ảnh xem trước · '+files.size+' tệp mới');
