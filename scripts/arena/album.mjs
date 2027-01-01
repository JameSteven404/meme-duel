// Static guide. File URLs only, no server, no third-party code and no runtime requests.
import {readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {retirePictures} from './picture-output.mjs';
import {pictures,writeCredits} from './credits.mjs';
import {plan} from '../../experiments/rooms/cost/plan.mjs';
import {labels,reviews,samePicture,printAliases} from './review.mjs';
import {cardTitle,clan,renamed,search,frameLabels} from './names.mjs';

const root=fileURLToPath(new URL('../../',import.meta.url));
const source=join(root,'arena/out/guide');
const player=process.argv.includes('--player');
const packages=process.argv.slice(2).filter(x=>x.startsWith('--package='));
const target=packages.length?packages[0].slice(10):'Windows';
if(packages.length && (!player || packages.length!==1 || !/^Release-[a-f0-9]{32}$/.test(target)))
  throw Error('Tên thư mục bản phát hành không hợp lệ.');
const out=player?join(root,'arena/out',...(packages.length?['Releases',target,'Windows']:[target])):source;
const assets=player?join(out,'MemeDuel_Data/StreamingAssets'):join(root,'unity/MemeDuel/Assets/StreamingAssets');
const dir=join(out,'cards');
const read=path=>readFileSync(join(root,path),'utf8');
const inject=(html,key,content)=>{
  if(!html.includes(key))throw new Error('Thiếu vùng nội dung '+key);
  return html.replace(key,()=>content);
};
mkdirSync(dir,{recursive:true});
mkdirSync(join(out,'Licenses'),{recursive:true});
const lib=JSON.parse(readFileSync(join(source,'library.json'),'utf8'));
const catalog=lib.cards;
lib.heldCodes=lib.cards.filter(c=>c.original.held).map(c=>c.original.code);
lib.cards=lib.cards.filter(c=>!c.original.held);
if(!player)retirePictures('guide',catalog.map(c=>c.original.code),new Set(lib.cards.map(c=>c.original.code)));
for(const c of lib.cards){
  const row=reviews[c.original.code];
  c.meme=row.meme;
  c.clan=clan(c);
  if (printAliases[c.original.code]) c.alias=printAliases[c.original.code];
  c.matched=row.status==='confirmed'&&row.art==='match';
}
lib.prints=player?'MemeDuel_Data/StreamingAssets/Print/':'cards/';
// The page shows the summon names of the app. Its table is the only place that holds them.
for(const c of lib.cards){
  const rule=()=>[c.original.name,c.title,c.text,c.role,c.family_name,...c.labels].filter(Boolean).join(' '),before=rule(),name=c.original.name;
  c.original.name=cardTitle(c.original.code,name);
  if(c.original.name!==name)c.former=name;
  for(const key of ['title','text','role','family_name','theme'])c[key]=renamed(c[key]);
  c.labels=c.labels.map(renamed);
  c.original.reference=renamed(c.original.reference);
  if(before!==rule())c.before=before;
}
for(const deck of lib.ready)deck.name=renamed(deck.name);
for(const row of [...lib.plans,...lib.curated.map(c=>c.plan)])
  if(row)for(const key of ['plan','backup'])row[key]=renamed(row[key]);
// The new names go first. "Net speed" and "prop spell" contain an old word.
lib.terms=frameLabels;
lib.aliases=[`gif|Meme GIF|${frameLabels.gif}|gif monster|gif`,`still|Meme tĩnh|${frameLabels.still}|still monster|still meme`].concat(search,read('arena/data/search.txt').trim().split(/\r?\n/)).map(line=>line.split('|'));
lib.pictures=pictures(catalog,assets);
for(const code of lib.heldCodes)delete lib.pictures[code];
lib.drills=Object.fromEntries(JSON.parse(read('arena/data/practice.json')).clips.map(({key,label,codes})=>[key,{label:renamed(label),tip:`Đưa ${renamed(label)} ra sân ở mặt ngửa ngay lượt đầu.`,codes}]));
for(const c of lib.cards){
  const name=c.original.code+'.jpg';
  const from=join(assets,'Print',name);
  if(!existsSync(from))throw Error('Thiếu khung '+name);
  if(!player)copyFileSync(from,join(dir,name));
}
for(const name of ['BeVietnamPro-Medium.ttf','BeVietnamPro-ExtraBold.ttf','BarlowCondensed-BlackItalic.ttf','bevietnampro-OFL.txt','barlowcondensed-OFL.txt']){
  copyFileSync(join(root,'arena/assets/fonts',name),join(dir,name));
}
for(const name of ['mark.png','meme-duel.svg'])copyFileSync(join(source,'Brand',name),join(dir,name));
for(const name of ['Apache-2.0.txt','GFDL-1.2.txt'])copyFileSync(join(root,'docs/rust/credit',name),join(out,'Licenses',name));
if(player) {
  // Keep the teaching material offline. Links to source code are for contributors.
  const rules=read('docs/rust/LUAT.md').replace(/ Bản chi tiết từng điều.*/,'');
  writeFileSync(join(out,'LUAT.md'),rules);
}
const css=read('arena/print/guide.css');
const data=JSON.stringify(lib).replaceAll('<','\\u003c').replaceAll('\u2028','\\u2028').replaceAll('\u2029','\\u2029');
let page=inject(read('arena/print/gallery.html'),'/*__GUIDE__*/',css);
page=inject(page,'/*__SCRIPT__*/',read('arena/print/gallery.js'));
page=inject(page,'/*__LIBRARY__*/null',data);
writeFileSync(join(out,'Bo-bai.html'),page);
writeCredits(out,lib,css);
const {batch,rows}=JSON.parse(read('arena/data/art-inbox.json'));
const inbox=new Map(rows.filter(r=>r.category!=='reserved').map(r=>[r.code,r]));
const references=catalog.map(c=>{
  const code=c.original.code;
  const request=lib.heldCodes.includes(code) ? null : inbox.get(code);
  // Exported comments are matched by the reviewed name, so the new one stands beside it.
  // Lá đã cất không còn mặt in trong trang, chỉ giữ hồ sơ.
  const put=lib.heldCodes.includes(code)?{status:'held',art:'held'}:null;
  return {...reviews[code],...put,code,note:/Dung Hợp|phép trang bị/.test(reviews[code].note)?renamed(reviews[code].note):reviews[code].note,shown:renamed(reviews[code].name),alias:printAliases[code]??'',group:renamed(c.family_name||c.theme||c.original.family),
    ticket:request?batch+' / '+request.no:'',need:request?.need,
    origin:lib.pictures[code]?.page||''};
});
const packet=JSON.stringify({prints:lib.prints,cards:references,labels,groups:samePicture()}).replaceAll('<','\\u003c');
let detail=inject(read('arena/print/identify.html'),'/*__GUIDE__*/',css);
detail=inject(detail,'/*__STYLE__*/',read('arena/print/identify.css'));
detail=inject(detail,'/*__DATA__*/null',packet);
detail=inject(detail,'/*__SCRIPT__*/',read('arena/print/identify.js'));
writeFileSync(join(out,'Doi-chieu-meme.html'),detail);
const help=inject(inject(read('arena/print/quickstart.html'),'/*__GUIDE__*/',css),'{{PLAYABLE}}',String(lib.cards.length));
writeFileSync(join(out,'Choi-ngay.html'),help);
writeFileSync(join(out,'Phong-ban.html'),plan());
console.log('Kho bài · '+lib.cards.length+' lá · '+(lib.ready.length-lib.curated.length)+' bộ mẫu và '+lib.curated.length+' bộ đủ ảnh · '+(player?'Windows':'Bản xem riêng'));
