// Đưa bộ âm chủ dự án đã duyệt từ kho riêng vào StreamingAssets/Sound, đúng từng tệp ghi trong arena/assets/sounds.json.
//   node scripts/arena/audio.mjs                     chép vào thư mục Unity
//   node scripts/arena/audio.mjs <thư mục>           chép vào chỗ khác, ví dụ một bản chơi thử
import {createHash} from 'node:crypto';
import {existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../../',import.meta.url));
const store=join(process.env.MEME_ASSETS||'E:/MemeDuel/assets','audio/game');
const target=process.argv[2]||join(root,'unity/MemeDuel/Assets/StreamingAssets/Sound');
const list=JSON.parse(readFileSync(join(root,'arena/assets/sounds.json'),'utf8'));
const hash=data=>createHash('sha256').update(data).digest('hex');
const wrong=[];
const files=Object.entries(list).map(([name,want])=>{
  const path=join(store,name),data=existsSync(path)?readFileSync(path):null;
  if(!data)wrong.push('THIẾU '+name);else if(hash(data)!==want)wrong.push('KHÁC BẢN ĐÃ DUYỆT '+name);
  return [name,data];
});
if(wrong.length){console.error('Kho âm '+store+'\n'+wrong.join('\n'));process.exit(1);}
mkdirSync(target,{recursive:true});
for(const name of readdirSync(target))if(/\.wav(\.meta)?$/.test(name)&&!list[name.replace(/\.meta$/,'')])rmSync(join(target,name));
for(const [name,data] of files){
  const to=join(target,name);
  if(!existsSync(to)||hash(readFileSync(to))!==list[name])writeFileSync(to,data);
}
console.log('Âm thanh ·',files.length,'tệp đã duyệt.');
