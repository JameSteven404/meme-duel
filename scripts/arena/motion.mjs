// Turns a GIF or a short video into the pictures that play inside a card when its meme is summoned.
// Put "<card code>.gif" (or .mp4, .mkv, .webm, .webp) in arena/local/motion and run: node scripts/arena/motion.mjs
import {spawnSync} from 'node:child_process';
import {existsSync,mkdirSync,readFileSync,readdirSync,renameSync,rmSync,statSync} from 'node:fs';
import {join,parse} from 'node:path';
import {fileURLToPath} from 'node:url';
import {clans} from './names.mjs';

// The game steps 25 pictures a second (Prints.ClipRate). ffmpeg repeats a held GIF frame, so the rhythm stays.
export const rate=25,seconds=3,edge=480,limit=8<<20;
const kind=/\.(gif|mp4|mkv|webm|webp)$/i;
export function pictures(bytes){
  const list=[];let from=0;
  for(let i=1;i<bytes.length;i++)if(bytes[i]===0xD9&&bytes[i-1]===0xFF){list.push(bytes.toString('latin1',from,i+1));from=i+1;}
  return list;
}
const art=JSON.parse(readFileSync(new URL('../../arena/data/illustrations.json',import.meta.url),'utf8'));

// The reason a file cannot enter the game, or nothing. Every clip names its own source and licence.
export function refuse(code,record){
  if(!clans.has(code))return code+' không thuộc tộc Meme GIF trong Clans.cs';
  if(art[code]?.mode==='pending')return code+' đang chờ ảnh in nên ảnh động chưa chạy';
  const missing=['title','author','source','license'].filter(key=>!record?.[key]?.trim());
  if(missing.length)return code+' thiếu '+missing.join(', ')+' trong arena/data/motion.json';
}
// The one file in the inbox that a clip is made from.
export function original(inbox,code){
  const found=(existsSync(inbox)?readdirSync(inbox):[]).filter(name=>parse(name).name===code&&kind.test(name)).sort();
  if(found.length>1)throw Error(code+' có nhiều tệp gốc ('+found.join(', ')+'), chỉ giữ một');
  if(!found.length)throw Error('Thiếu clip gốc '+code+' trong arena/local/motion');
  return join(inbox,found[0]);
}
// The most flashes in any second, after WCAG 2.3.1: how often a quarter of the view turns brighter or darker by
// a tenth of full light, or into or out of a strong red. Two turns are one flash. The clip loops.
// Each pixel counts its own turns, so parts that flash at different moments still add up.
const light=Float64Array.from({length:256},(_,v)=>(v/=255)<=.04045?v/12.92:((v+.055)/1.055)**2.4);
export function flashes(raw,side=48){
  const area=side*side,count=raw.length/3/area;
  const most=(value,step,dark)=>{
    // The lowest and highest value since the last turn, and the turns of the last second.
    const low=new Float64Array(area).fill(Infinity),high=new Float64Array(area).fill(-Infinity),way=new Int8Array(area);
    const last=Array.from({length:rate},()=>new Uint8Array(area)),sum=new Uint8Array(area);
    let best=0;
    for(let n=0;n<count+2*rate;n++){
      const now=last[n%rate],reached=new Uint32Array(rate+1);
      for(let p=0;p<area;p++){
        const at=((n%count)*area+p)*3,v=value(light[raw[at]],light[raw[at+1]],light[raw[at+2]]);
        low[p]=Math.min(low[p],v);high[p]=Math.max(high[p],v);
        const turn=way[p]<=0&&v-low[p]>=step&&low[p]<dark?1:way[p]>=0&&high[p]-v>=step&&v<dark?-1:0;
        if(turn){way[p]=turn;low[p]=high[p]=v;}
        sum[p]+=(turn?1:0)-now[p];now[p]=turn?1:0;
        reached[sum[p]]++;
      }
      let turns=rate,cells=reached[rate];
      while(turns&&cells<area/4)cells+=reached[--turns];
      best=Math.max(best,turns/2);
    }
    return best;
  };
  return Math.max(most((r,g,b)=>.2126*r+.7152*g+.0722*b,.1,.8),most((r,g,b)=>r>=.8*(r+g+b)?(r-g-b)*320:0,20,Infinity));
}
// A record may choose its moment and its square: start and seconds, and window [x, y, side, colour] in the
// pixels of the file. The colour, white unless given, fills the part of the square outside the picture.
export function convert(from,to,{start=0,seconds:length=seconds,window}={}){
  const draft=to+'.tmp';
  const [x,y,side,colour='white',...more]=window??[];
  // These four go into the text of a filter, where a comma would start another one that can read or write any file.
  if(window&&(more.length||![x,y,side].every(Number.isInteger)||side<1||!/^(?:[a-z]+|0x[0-9a-f]{6})$/i.test(colour)))
    throw Error('window của '+from+' phải là [x, y, cạnh] bằng số nguyên, thêm được một màu như white hoặc 0xfcfefc');
  // pad cannot take an odd size in 4:2:0, so the square is cut in RGB.
  const square=window?`format=rgb24,pad='max(iw,${x+side})-min(0,${x})':'max(ih,${y+side})-min(0,${y})':${Math.max(0,-x)}:${Math.max(0,-y)}:${colour},crop=${side}:${side}:${Math.max(0,x)}:${Math.max(0,y)},`:'';
  const make=(input,filter,...output)=>{
    const run=spawnSync('ffmpeg',['-v','error','-y',...input,'-an','-vf',filter,...output],{maxBuffer:1<<28});
    if(run.error)throw Error('Cần có ffmpeg trong PATH. '+run.error.message);
    if(run.status)throw Error('ffmpeg không đọc được '+from+'\n'+run.stderr);
    return run.stdout;
  };
  // A plain JPEG is read as BT.601, HD video is written as BT.709.
  // The cut counts pictures: -ss before the input skips a held GIF picture and cannot read WebP.
  const first=Math.round(start*rate),end=first+Math.round(Math.min(length,seconds)*rate);
  const draw=soft=>make(['-i',from],
    `fps=${rate},trim=start_frame=${first}:end_frame=${end},setpts=PTS-STARTPTS,${square}scale=${edge}:${edge}:force_original_aspect_ratio=increase:flags=lanczos:out_color_matrix=bt601,crop=${edge}:${edge},${soft}format=yuvj420p`,
    '-c:v','mjpeg','-q:v','4','-f','mjpeg',draft);
  const flashing=()=>flashes(make(['-f','mjpeg','-i',draft],'scale=48:48:flags=area,format=rgb24','-f','rawvideo','-'))>3;
  try{
    draw('');
    // Softening blends the pictures into each other, so only a clip that flashes gets it.
    if(flashing()){draw(`photosensitivity=f=${rate},`);if(flashing())throw Error(from+' vẫn chớp quá ba lần một giây sau khi làm dịu');}
    const frames=pictures(readFileSync(draft)),size=statSync(draft).size;
    // A held picture repeats, so count the different ones.
    if(new Set(frames).size<2)throw Error(from+' chỉ có một hình, không phải ảnh động');
    if(size>limit)throw Error(from+' ra '+size+' byte, quá '+limit);
    renameSync(draft,to);
    return frames.length;
  }finally{rmSync(draft,{force:true})}
}

if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1]){
  const root=fileURLToPath(new URL('../../',import.meta.url));
  const inbox=join(root,'arena/local/motion'),out=join(root,'unity/MemeDuel/Assets/StreamingAssets/Motion');
  const records=JSON.parse(readFileSync(join(root,'arena/data/motion.json'),'utf8'));
  const codes=new Set((existsSync(inbox)?readdirSync(inbox):[]).filter(name=>kind.test(name)).map(name=>parse(name).name));
  if(!codes.size)console.log('Chưa có tệp nào trong arena/local/motion.');
  mkdirSync(out,{recursive:true});
  for(const code of codes){
    const why=refuse(code,records[code]);
    if(why){console.error(why);process.exitCode=1;continue;}
    try{console.log(code,convert(original(inbox,code),join(out,code+'.mjpg'),records[code]),'hình');}
    catch(e){console.error(e.message);process.exitCode=1;}
  }
}
