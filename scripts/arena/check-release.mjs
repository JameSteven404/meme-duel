// Each release is a fresh Unity build. Pin the loose media *before* Unity
// imports it, then compare all bytes that will be visible to the player.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdirSync,readFileSync,lstatSync,readdirSync,realpathSync,rmSync,writeFileSync} from 'node:fs';
import {join,relative} from 'node:path';
import {fileURLToPath} from 'node:url';
import {checkBuildPaths} from './build-paths.mjs';
import {subjectBytes} from './foil/pack.mjs';
import {convert,original} from './motion.mjs';

const root=realpathSync(fileURLToPath(new URL('../../',import.meta.url)));
const assets=join(root,'unity/MemeDuel/Assets');
const out=join(root,'arena/out');
const read=(file)=>JSON.parse(readFileSync(file,'utf8'));
const data=(name)=>read(join(root,'arena/data',name+'.json'));
const hash=file=>createHash('sha256').update(readFileSync(file)).digest('hex');
const [step,pkg,...extra]=process.argv.slice(2);
const onlineBeta=step==='player' && extra[0]==='--online-beta';
const vcRuntime=onlineBeta || (step==='player' && extra[0]==='--vc-runtime');
if(vcRuntime)extra.shift();
assert(!extra.length && ['stage','player'].includes(step) && /^Release-[a-f0-9]{32}$/.test(pkg),'Tên bản dựng không hợp lệ.');
const releases=join(out,'Releases');
const build=join(releases,pkg);
if(step==='stage')mkdirSync(releases,{recursive:true});
assert(!relative(releases,realpathSync(releases))&&lstatSync(releases).isDirectory(),'Thư mục bản dựng không hợp lệ.');
if(step==='stage')mkdirSync(build);
assert(!relative(build,realpathSync(build))&&lstatSync(build).isDirectory(),'Thư mục bản dựng không hợp lệ.');
const proof=join(build,'media.json');
const target=join(build,'Windows');
const output=join(build,'manifest.json');
const stream='MemeDuel_Data/StreamingAssets/';

function collect(dir,withMeta=false){
  const files=new Map();
  function visit(path,prefix) {
    assert(!relative(path,realpathSync(path)) && lstatSync(path).isDirectory(),'Chỉ dùng thư mục thường. '+path);
    for(const entry of readdirSync(path,{withFileTypes:true})){
      const name=prefix+entry.name;
      const child=join(path,entry.name);
      assert(!entry.isSymbolicLink() && !relative(child,realpathSync(child)),'Không đóng gói liên kết '+name);
      if(entry.isDirectory()){
        assert(!/(^|\/)Local(\/|$)|DoNotShip/i.test(name),'Thư mục riêng trong bản dựng '+name);
        visit(child,name+'/');
      } else {
        assert(entry.isFile(),'Tệp không hợp lệ '+name);
        if(withMeta && name.endsWith('.meta'))continue;
        files.set(name,child);
      }
    }
  }
  visit(dir,'');
  return files;
}

if(step==='stage'){
  const cards=data('source').cards;
  const art=data('studio-art'),originals=data('originals');
  const names=new Map([['Print/back.jpg',null],['CardThumbs.bin',null]]);
  for(const {code,art:id} of cards) {
    names.set('Print/'+code+'.jpg',null);
    if(!Object.hasOwn(art,code))continue;
    names.set('Art/'+id+'.jpg',art[code].jpeg);
    // sources.mjs --check also verifies the eight approved crops, which
    // must not be replaced with the corresponding raw originals.
    if(originals[code])names.set('Source/'+code+'.webp',null);
  }
  // The clips stay out of git. One that is recorded must be there, a GIF meme without a record rocks its print.
  // A trial clip has no permission yet, so it must not be there.
  const clips=Object.entries(data('motion')).filter(([,clip])=>!clip.trial);
  for(const [code] of clips)names.set('Motion/'+code+'.mjpg',null);
  // Both free and LAN duels load the same three tracked coin textures.
  // Pin each file before Unity runs and reject any extra entry in Toss.
  for(const image of ['face0','face1','spin'])names.set('Toss/'+image+'.png',null);
  // Three default proposals. Keep the five source sets, including the legacy tile.
  for(const field of ['keystroke','roast','mixtape']){
    for(const end of ['.rel','-near.jpg','-far.jpg'])names.set('Field/'+field+end,null);
    names.set('Field/photo-'+field+'.jpg',null);
  }
  for(const [i,field] of ['meme','sandstone','slate','jade','cement'].entries()){
    for(const end of ['.rel','-near.jpg','-far.jpg'])names.set('Field/'+field+end,null);
    for(const kind of ['table','stand','ring'])names.set('Field/photo-'+kind+i+'.jpg',null);
    for(const seat of ['near','far']){
      names.set('Field/stand'+i+'-'+seat+'.piece',null);
      names.set('Field/ring'+i+'-'+seat+'.piece',null);
      // The mouth of the cat, from shut to open.
      if(i===0)for(let k=0;k<4;k++)names.set('Field/ring0-'+seat+'-'+k+'.piece',null);
    }
  }
  for(const [name,digest] of Object.entries(read(join(root,'arena/assets/sounds.json'))))names.set('Sound/'+name,digest);
  // The figure of a GIF without its background. A trial clip has none here either.
  const cut=read(join(root,'arena/assets/cutouts.json'));
  names.set('Cutout/index.json',cut.files['index.json']);
  for(const [code] of clips)if(cut.clips[code])names.set('Cutout/'+code+'.mjpg',cut.files[code+'.mjpg']);
  const paths=collect(join(assets,'StreamingAssets'),true);
  const more=[...paths.keys()].filter(name=>!names.has(name));
  assert(!more.length,'Tệp thừa trong StreamingAssets '+more.join(', '));
  const media={};
  for(const [name,path] of paths) {
    const digest=hash(path);
    if(names.get(name))assert.equal(digest,names.get(name),'Tệp đã thay đổi '+name);
    media[name]=digest;
    names.delete(name);
  }
  for(const [code] of clips)if(cut.clips[code])assert.equal(media['Motion/'+code+'.mjpg'],cut.clips[code],'Clip '+code+' đã đổi. Tách lại bằng scripts/arena/cutouts.py');
  assert.equal(names.size,0,'Thiếu tệp '+[...names.keys()].slice(0,5).join(', ')+([...names.keys()].some(name=>name.startsWith('Motion/'))?'. Đặt clip gốc vào arena/local/motion rồi chạy node scripts/arena/motion.mjs':''));
  // An older clip can still lie under a code whose record is new, so make each one again from its original.
  const again=join(build,'clip.mjpg');
  for(const [code,clip] of clips){
    convert(original(join(root,'arena/local/motion'),code),again,clip);
    assert.equal(hash(again),media['Motion/'+code+'.mjpg'],'Clip '+code+' khác tệp gốc. Chạy lại node scripts/arena/motion.mjs');
    rmSync(again);
  }
  assert(subjectBytes.equals(readFileSync(join(assets,'Resources/GameArt/subjects.bytes'))),'Mặt nạ chưa khớp với ảnh công khai.');
  // Gameplay tables are required assets. Keep their exact paths on the allowlist.
  for(const table of ['AlbumPolicy','ThemeSets']){
    const rules=read(join(assets,'Resources',table+'.json'));
    assert((table==='AlbumPolicy'?rules.schema:rules.version)===1,table+' · phiên bản dữ liệu không hỗ trợ');
  }
  // A movie put in Resources would be packed into sharedassets by Unity.
  for(const name of collect(join(assets,'Resources'),true).keys()){
    if(name==='GameArt/subjects.bytes')continue;
    assert(/^(?:GameArt\/[A-Za-z0-9-]+\.(?:png|ttf|txt|json)|(?:Season|AlbumPolicy|ThemeSets)\.json|(?:Familiars|Illustrations|Studio)\/[A-Za-z0-9-]+\.(?:shader|cginc|fbx|bytes))$/.test(name),'Tệp thừa trong Resources '+name);
  }
  writeFileSync(proof,JSON.stringify(media),{flag:'wx'});
  console.log('Trước khi dựng ·',paths.size,'tệp ảnh, mặt bài và dữ liệu ảnh nhỏ.');
} else {
  const required=new Set([
    'MemeDuel.exe','UnityPlayer.dll','UnityCrashHandler64.exe','D3D12/D3D12Core.dll',
    'MonoBleedingEdge/EmbedRuntime/mono-2.0-bdwgc.dll','MonoBleedingEdge/EmbedRuntime/MonoPosixHelper.dll',
    'Bo-bai.html','Choi-ngay.html','Can-bo-sung-anh.csv','Can-bo-sung-anh.html','Danh-sach-anh.csv',
    'Doi-chieu-meme.html','Gom-anh.html','Nguon-anh.html','Phong-ban.html','Thu-muc-anh.zip',
    'LUAT.md','CHOI-NGAY.md',
    ...['AM-THANH.txt','Apache-2.0.txt','barlowcondensed-OFL.txt','bevietnampro-OFL.txt','CJK-OFL.txt','GFDL-1.2.txt','LICENSE.txt'].map(f=>'Licenses/'+f),
    ...['BarlowCondensed-BlackItalic.ttf','barlowcondensed-OFL.txt','BeVietnamPro-ExtraBold.ttf',
      'BeVietnamPro-Medium.ttf','bevietnampro-OFL.txt','mark.png','meme-duel.svg'].map(f=>'cards/'+f),
    ...['clip','core','image','lan'].map(k=>'MemeDuel_Data/Plugins/x86_64/meme_duel_'+k+'.dll'),
    'MemeDuel_Data/Managed/Assembly-CSharp.dll','MemeDuel_Data/Managed/mscorlib.dll',
    'MemeDuel_Data/Resources/unity default resources','MemeDuel_Data/Resources/unity_builtin_extra',
    ...['app.info','boot.config','globalgamemanagers','level0','RuntimeInitializeOnLoads.json','ScriptingAssemblies.json',
        'globalgamemanagers.assets','resources.assets','sharedassets0.assets'].map(k=>'MemeDuel_Data/'+k)
  ]);
  if(vcRuntime) required.add('vcruntime140.dll');
  if(onlineBeta) {
    for(const f of ['iroh-tunnel.exe','INTERNET-BETA.md','PLAYTEST.html']) required.add(f);
  }
  const runtime=[
    /^MemeDuel_Data\/Managed\/[A-Za-z0-9_.-]+\.dll$/,
    /^MemeDuel_Data\/(?:globalgamemanagers|resources|sharedassets0)\.assets\.resS$/,
    /^MonoBleedingEdge\/etc\/mono\/(?:config|browscap\.ini|mconfig\/config\.xml|(?:2\.0|4\.0|4\.5)\/(?:DefaultWsdlHelpGenerator\.aspx|machine\.config|settings\.map|web\.config|Browsers\/Compat\.browser))$/
  ];
  const media=new Map(Object.entries(read(proof)));
  const paths=collect(target);
  const records=[];
  for(const [name,path] of paths) {
    const raw=name.startsWith(stream)?name.slice(stream.length):'';
    const wanted=required.delete(name);
    assert(wanted||media.has(raw)||runtime.some(re=>re.test(name)),'Tệp ngoài danh sách phát hành '+name);
    if(name==='iroh-tunnel.exe'||name.startsWith('MemeDuel_Data/Plugins/') || name==='MemeDuel_Data/Managed/Assembly-CSharp.dll')
      checkBuildPaths(readFileSync(path),name);
    const sha256=hash(path);
    if (onlineBeta && ['INTERNET-BETA.md','PLAYTEST.html'].includes(name))
      assert.equal(sha256,hash(join(root,'docs/rust',name)),name);
    if(raw) {
      assert.equal(sha256,media.get(raw),'Unity đã thay đổi tệp '+name);
      media.delete(raw);
    }
    if(name.startsWith('MemeDuel_Data/Plugins/'))assert.equal(sha256,hash(join(assets,name.slice('MemeDuel_Data/'.length))),name);
    if(['Thu-muc-anh.zip','Gom-anh.html','Danh-sach-anh.csv'].includes(name))
      assert.equal(sha256,hash(join(out,'guide',name)),name);
    records.push({name,sha256});
  }
  assert.equal(media.size,0,'Thiếu ảnh trong game '+[...media.keys()].slice(0,5));
  assert.equal(required.size,0,'Thiếu tệp phát hành '+[...required]);
  const {names}=read(paths.get('MemeDuel_Data/ScriptingAssemblies.json'));
  assert(Array.isArray(names)&&names.length>0,'Thiếu danh sách thư viện của Unity.');
  for(const name of names)assert(paths.has('MemeDuel_Data/Managed/'+name),'Thiếu thư viện Unity '+name);
  writeFileSync(output,JSON.stringify(records),{flag:'wx'});
  console.log('Đủ',records.length,'tệp phát hành. Đã kiểm từng ảnh và thư viện Rust.');
}
