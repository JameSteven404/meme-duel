import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {existsSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {clans} from './names.mjs';
import {convert,flashes,original,pictures,refuse,rate,seconds} from './motion.mjs';

const cards=JSON.parse(readFileSync(new URL('../../arena/data/source.json',import.meta.url),'utf8')).cards;

test('every GIF meme in Clans.cs is a monster of the library', () => {
  const memes=new Set(cards.filter(c=>c.kind==='monster').map(c=>c.code));
  assert.deepEqual([...clans].filter(code=>!memes.has(code)),[]);
  assert.ok(clans.size>0&&clans.size<memes.size);
});

test('a clip needs the right clan and its own licence', () => {
  const record={title:'T',author:'A',source:'https://example.org',license:'CC0'};
  const moving='CS-E2',still=cards.find(c=>c.kind==='monster'&&!clans.has(c.code)).code;
  assert.equal(refuse(moving,record),undefined);
  assert.match(refuse(still,record),/Meme GIF/);
  assert.match(refuse(moving,{...record,license:' '}),/license/);
  const art=JSON.parse(readFileSync(new URL('../../arena/data/illustrations.json',import.meta.url),'utf8'));
  const waiting=[...clans].find(code=>art[code]?.mode==='pending');
  if(waiting)assert.match(refuse(waiting,record),/chờ ảnh/);
  assert.match(refuse(moving,undefined),/title, author, source, license/);
});

test('a window is whole numbers and a plain colour before it meets ffmpeg', () => {
  // No such clip, so a window that gets through ends in a complaint about the file instead.
  const none=join(tmpdir(),'motion-none.gif');
  const refused=window=>{try{convert(none,none+'.mjpg',{window});}catch(e){return e.message.startsWith('window của ');}};
  for(const window of [[0,0,240,'white,x'],[0,0,240,'white:1'],[0,0,240,"white'"],[0,0,240,'white;x'],[0,0,240,'white[x]'],[0,0,240,'white\nx'],
    [0,0,240,5],[0,0,240,'white','x'],['0',0,240],[0,'0',240],[0,0,'240'],[0,.5,240],[0,0,0],[0,0],'abc'])
    assert.equal(refused(window),true,JSON.stringify(window));
  const records=JSON.parse(readFileSync(new URL('../../arena/data/motion.json',import.meta.url),'utf8'));
  const used=Object.values(records).flatMap(record=>record.window?[record.window]:[]);
  assert.ok(used.length);
  for(const window of [[0,-80,320,'blue'],...used])assert.equal(refused(window),false,JSON.stringify(window));
});

test('a code has exactly one original', () => {
  const dir=mkdtempSync(join(tmpdir(),'motion-'));
  try{
    assert.throws(()=>original(dir,'MM-01'),/Thiếu clip gốc MM-01/);
    for(const name of ['MM-01.mp4','MM-01.txt','MM-011.gif'])writeFileSync(join(dir,name),'');
    assert.equal(original(dir,'MM-01'),join(dir,'MM-01.mp4'));
    writeFileSync(join(dir,'MM-01.gif'),'');
    assert.throws(()=>original(dir,'MM-01'),/MM-01\.gif, MM-01\.mp4/);
  }finally{rmSync(dir,{recursive:true,force:true})}
});

test('a GIF keeps its rhythm and stops at the limit', {skip:spawnSync('ffmpeg',['-version']).error&&'no ffmpeg'}, () => {
  const dir=mkdtempSync(join(tmpdir(),'motion-'));
  try{
    const make=(name,...args)=>{const path=join(dir,name);assert.equal(spawnSync('ffmpeg',['-v','error','-y',...args,path]).status,0);return path;};
    // Ten pictures a second for 0.8 s is 20 steps in the game.
    const short=make('a.gif','-f','lavfi','-i','testsrc=s=320x200:r=10:d=0.8');
    const n=convert(short,join(dir,'a.mjpg'));
    assert.ok(Math.abs(n-.8*rate)<=2,String(n));
    assert.equal(pictures(readFileSync(join(dir,'a.mjpg'))).length,n);
    assert.equal(convert(make('b.gif','-f','lavfi','-i','testsrc=s=200x320:r=10:d=5'),join(dir,'b.mjpg')),rate*seconds);
    const single=make('c.gif','-f','lavfi','-i','color=red:s=64x64:d=0.1:r=10');
    assert.throws(()=>convert(single,join(dir,'c.mjpg')),/một hình/);
    assert.ok(!existsSync(join(dir,'c.mjpg'))&&!existsSync(join(dir,'c.mjpg.tmp')));
    // A start inside a held picture keeps that picture on screen until its time is over.
    const held=make('d.gif','-f','lavfi','-i','testsrc=s=64x64:r=1:d=3');
    assert.equal(convert(held,join(dir,'d.mjpg'),{start:.5,seconds:1}),rate);
    const list=pictures(readFileSync(join(dir,'d.mjpg')));
    assert.ok(Math.abs(list.lastIndexOf(list[0])+1-rate/2)<=1,String(list.lastIndexOf(list[0])));
    // An odd size in 4:2:0 also takes a square that ends inside the picture.
    const odd=make('f.webm','-f','lavfi','-i','testsrc=s=321x241:r=25:d=1','-c:v','libvpx-vp9','-pix_fmt','yuv420p');
    assert.equal(convert(odd,join(dir,'f.mjpg'),{window:[0,0,240]}),rate);
  }finally{rmSync(dir,{recursive:true,force:true})}
});

test('a moving WebP keeps its rhythm', t => {
  const dir=mkdtempSync(join(tmpdir(),'motion-'));
  try{
    const web=join(dir,'e.webp');
    const made=spawnSync('ffmpeg',['-v','error','-y','-f','lavfi','-i','testsrc=s=64x64:r=10:d=1','-c:v','libwebp_anim',web]);
    if(made.error)return t.skip('no ffmpeg');
    assert.equal(made.status,0);
    // Older ffmpeg writes a moving WebP but cannot read one back.
    if(spawnSync('ffmpeg',['-v','error','-i',web,'-frames:v','1','-f','null','-']).status)return t.skip('this ffmpeg cannot read a moving WebP');
    assert.equal(convert(web,join(dir,'e.mjpg')),rate);
  }finally{rmSync(dir,{recursive:true,force:true})}
});

test('a record picks the moment and the square', {skip:spawnSync('ffmpeg',['-version']).error&&'no ffmpeg'}, () => {
  const dir=mkdtempSync(join(tmpdir(),'motion-'));
  try{
    // Left half: a moving test card. Right half: red for one second, then green.
    const from=join(dir,'a.mkv'),to=join(dir,'a.mjpg');
    assert.equal(spawnSync('ffmpeg',['-v','error','-y','-f','lavfi','-i','testsrc=s=160x160:r=25:d=2','-f','lavfi','-i','color=red:s=160x160:r=25:d=1',
      '-f','lavfi','-i','color=lime:s=160x160:r=25:d=1','-filter_complex','[1][2]concat=n=2:v=1[c];[0][c]hstack,format=yuv420p','-c:v','ffv1',from]).status,0);
    const pixel=(n,x,y)=>[...spawnSync('ffmpeg',['-v','error','-f','mjpeg','-i',to,'-vf',`select=eq(n\\,${n}),crop=1:1:${x}:${y}:exact=1,format=rgb24`,'-frames:v','1','-f','rawvideo','-']).stdout];
    const near=(got,want)=>assert.ok(got.length===3&&got.every((v,i)=>Math.abs(v-want[i])<12),got+' / '+want);
    assert.equal(convert(from,to),2*rate);
    near(pixel(0,470,240),[255,0,0]);
    // 240 px from x=80: a strip of the card, the coloured half, and white above and below the picture.
    assert.equal(convert(from,to,{start:1.2,seconds:.6,window:[80,-40,240]}),.6*rate);
    near(pixel(0,400,240),[0,255,0]);near(pixel(0,400,20),[255,255,255]);near(pixel(0,400,460),[255,255,255]);
    assert.throws(()=>convert(from,to,{window:[400,0,100]}),/một hình/);
    // A fourth number names the colour around the picture.
    convert(from,to,{window:[0,-80,320,'blue']});near(pixel(0,400,20),[0,0,255]);
    assert.equal(convert(from,to,{seconds:9}),2*rate);
  }finally{rmSync(dir,{recursive:true,force:true})}
});

test('flashes are counted as WCAG 2.3.1 does', () => {
  // One second of 10 x 10 pictures: the first "part" pixels turn between two colours every "hold" pictures.
  const film=(part,hold,a,b)=>Buffer.concat(Array.from({length:rate},(_,n)=>Buffer.concat(Array.from({length:100},(_,p)=>Buffer.from(p<part&&n/hold&1?b:a)))));
  const black=[0,0,0],white=[255,255,255],red=[255,0,0];
  assert.ok(flashes(film(100,2,black,white),10)>3);
  assert.ok(flashes(film(100,2,[127,127,127],red),10)>3,'red as bright as the grey');
  assert.ok(flashes(film(20,2,black,white),10)===0,'a small part');
  assert.ok(flashes(film(100,2,[250,250,250],white),10)===0,'nearly the same light');
  assert.ok(flashes(film(100,10,black,white),10)<=3,'slow');
  assert.equal(flashes(film(0,1,black,white),10),0);
  // Each value is the grey of one of 100 pixels at one picture.
  const grey=value=>Buffer.from(Array.from({length:rate*300},(_,i)=>value(Math.floor(i/300),Math.floor(i/3)%100)));
  assert.ok(flashes(grey((n,p)=>(p%10<5)===!(n>>1&1)?255:0),10)>3,'one half lights up as the other goes dark');
  assert.ok(flashes(grey((n,p)=>(p%10+n>>1)%2?255:0),10)>3,'moving stripes');
  assert.ok(flashes(grey(n=>n?n>>1&1?201:170:188),10)>3,'starts between the two levels');
  assert.ok(flashes(grey((n,p)=>p<40&&n%6<5&&p>=(n%6)*8?255:0),10)>3,'lights up at once, goes dark part by part');
  assert.equal(flashes(grey((n,p)=>p<13&&n&1?255:0),10),0,'an eighth that blinks every picture');
});

test('only a clip that flashes is softened', {skip:spawnSync('ffmpeg',['-version']).error&&'no ffmpeg'}, () => {
  const dir=mkdtempSync(join(tmpdir(),'motion-'));
  try{
    const from=join(dir,'a.mkv'),to=join(dir,'a.mjpg');
    const light=()=>spawnSync('ffmpeg',['-v','error','-f','mjpeg','-i',to,'-vf','scale=48:48:flags=area,format=rgb24','-f','rawvideo','-'],{maxBuffer:1<<26}).stdout;
    const make=source=>assert.equal(spawnSync('ffmpeg',['-v','error','-y','-f','lavfi','-i',source,'-c:v','ffv1',from]).status,0);
    make("color=black:s=160x160:r=25:d=2,drawbox=w=160:h=160:c=white:t=fill:enable='mod(floor(n/2),2)'");
    convert(from,to);assert.ok(flashes(light())<=3,'softened '+flashes(light()));
    // A small box that jumps every picture is quick, but it is no flash: each picture stays sharp.
    make("color=white:s=160x160:r=25:d=1,drawbox=x=10:y=60:w=40:h=40:c=black:t=fill:enable='mod(n,2)',drawbox=x=110:y=60:w=40:h=40:c=black:t=fill:enable='not(mod(n,2))'");
    convert(from,to);
    const raw=light(),at=(n,x)=>raw[(n*48*48+24*48+x)*3];
    for(let n=2;n<20;n++)assert.ok(at(n,n%2?9:39)<20&&at(n,n%2?39:9)>235,'picture '+n);
  }finally{rmSync(dir,{recursive:true,force:true})}
});
