// Đổi các lá đang có sang dòng hiệu ứng của lõi luật mới (bước 18 và 19 của docs/rust/LUAT-LOI-MOI.md).
//   node scripts/arena/effects.mjs          ghi arena/data/effects.jsonl và decks.json
//   node scripts/arena/effects.mjs --check  chỉ so, hỏng nếu tệp đang có khác bản sinh ra
// Đây là bản nháp để lõi mới có bài mà chơi. Hiệu ứng riêng cho từng lá viết ở chặng 2; khi đó lá ấy rời script này.
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const at=p=>fileURLToPath(new URL('../../arena/'+p,import.meta.url));
const read=p=>readFileSync(at(p),'utf8');
const source=JSON.parse(read('data/source.json'));
const [head,...lines]=read('data/rules.tsv').trimEnd().split(/\r?\n/).map(l=>l.split('\t'));
const old=lines.map(l=>Object.fromEntries(head.map((k,i)=>[k,l[i]])));
const cards=new Map(source.cards.map(c=>[c.id,c]));
const shapes=new Map(read('core/src/duel/tests/skills.jsonl').trim().split(/\r?\n/).map(l=>JSON.parse(l)).map(r=>[r.code,r]));
const styles={spell:{normal:'spell',quickplay:'quick',continuous:'continuous',field:'field',equip:'equip',ritual:'rite'},trap:{normal:'trap',continuous:'lasting',counter:'counter'}};
const stays=new Set(['continuous','field','lasting']);
// RL3 trùng tên với BR-03. Tên tạm lấy từ mã lá, chủ dự án đặt lại sau.
const rename={RL3:'Meme Này Sẽ Làm Bạn Thùng Thùng'};
// Bộ Ricardo còn năm mảnh, đủ năm trên tay là thắng. Chỉ X1 mang hiệu ứng, bốn mảnh kia là quái thường. X6 đã bỏ.
const pieces=['X1','X2','X3','X4','X5'];
const fusion={'BR-E4':4,'CK-E4':3,'CK-E2':3,'VC-E3':3,'BR-E3':3};

/** Thay hệ "T" và tên khuôn bằng hệ và mã của lá thật. */
const fill=(v,theme,code)=>JSON.parse(JSON.stringify(v),(k,x)=>k==='theme'?theme:k==='except'?code:x);
const friend=theme=>({have:{of:{side:'mine',theme,face:'up'}}});
const joined=(a,b)=>!b.length?a:a.length?[...a,'also',...b]:b;

/** Phần thưởng thêm khi có đồng đội cùng hệ, gắn vào cuối việc chính của phép và bẫy. */
function bonus(route,theme){
  const run={
    Crowd:[{give:{to:{all:{side:'mine',theme,face:'up'}},give:[{atk:300}],until:'turn_end'}}],
    Sip:[{gain:500}],Sting:[{damage:300}],CrossDraw:[{draw:1}],
    PassOn:[{to_hand:{pick:{of:{side:'mine',at:['grave'],class:'monster',theme,level:[1,3]}}}}],
  }[route];
  return run&&{if:{test:[friend(theme)],run}};
}
/** Sức mạnh sẵn có của phép sân và lá ở lại sân, vốn in trên lá. */
const aura=(type,theme)=>[{kind:'static',do:[{give:{to:{all:{side:'mine',theme,face:'up'}},give:[type==='field'?{atk:300}:{def:250}]}}]}];
function support(type,skill,route,theme,code){
  let fx=fill(shapes.get(skill).fx,theme,code);
  if(type==='rite')return fx;
  // Khuôn đã có nhiều cách dùng thì thôi phần thưởng thêm, lời in sẽ quá dài.
  const more=fx.length===1&&bonus(route,theme);
  // Lá lấy bài từ Mộ về mà không giới hạn thì hai lá cứ lấy lại nhau mãi.
  for(const e of fx)if(JSON.stringify(e).includes('"to_hand"')&&JSON.stringify(e).includes('"grave"'))e.limit??={activate:1};
  if(more)for(const e of fx)e.do=joined(e.do,[more]);
  if(more&&route==='CrossDraw')for(const e of fx)e.limit??={activate:1};
  if(type==='equip'){
    const gives=fx[0].do.flatMap(o=>o.give?.give??[]),rest=fx[0].do.filter(o=>typeof o==='object'&&!o.give);
    const boost=gives.find(g=>g.atk);
    const all=boost?gives.map(g=>g===boost?{atk:g.atk+350}:g):[{atk:350},...gives];
    return [{kind:'activate',...fx[0].cost&&{cost:fx[0].cost},target:[{of:{side:'mine',face:'up'}}],do:joined([{equip:'target'}],rest.slice(0,1))},
      {kind:'static',do:[{give:{to:'host',give:all}}]}];
  }
  // Lá ở lại sân thì mỗi lượt dùng một lần, thay vì chỉ một lần lúc mở.
  if(stays.has(type))return [{kind:'activate',do:[]},...fx.map(({limit,...e},i)=>{
    const hangs=e.on?.activated||e.on?.summoning;
    const kind=hangs?'quick':e.on?'trigger':type==='lasting'?'quick':'ignition';
    // Các cách kích hoạt khác nhau của một lá vẫn chung một lượt dùng.
    return {...e,kind,limit:{copy:1},...i&&{share:1}};
  }),...aura(type,theme)];
  // Bẫy có chữ "từ tay": dùng được từ tay khi mình không có quái.
  if(route==='Hand'&&type!=='spell')fx=[...fx,...fx.map(e=>({...e,from:['hand'],if:[...e.if??[],{none:{side:'mine'}}]}))];
  return fx;
}
/** Khuôn của phép và bẫy đặt lên quái. */
function onBoard(e){
  if(e.kind!=='activate')return e;
  return {...e,kind:e.on?.activated||e.on?.summoning?'quick':e.on?'trigger':'ignition',limit:{copy:1}};
}
function needs(c,theme){
  const any={};
  switch(c.style){
    case'xyz':return [{n:[c.materials,c.materials],of:{level:[c.level,c.level]}}];
    case'synchro':return [{n:[1,1],of:{tuner:true}},{n:[1,5],of:{tuner:false}}];
    case'link':return c.level===1?[{n:[1,1],of:{theme}}]:[{n:[c.materials,c.level],of:any}];
    case'fusion':{const n=(fusion[c.code]??2)-1;return [{n:[1,1],of:{theme}},{n:[n,n],of:any}];}
  }
}
export function convert(r){
  // Lá trung lập chơi với mọi hệ, nên hiệu ứng của nó không lọc theo hệ.
  const c=cards.get(r.id),name=source.systems[c.family],theme=c.family==='trung-lap'?undefined:name,monster=c.kind==='monster';
  const type=monster?c.style:styles[c.kind][c.style],code=c.code;
  const row={code,name:rename[code]??c.name,type,theme:name};
  if(!monster){
    const host=type==='rite'&&source.cards.filter(x=>x.ritual===c.id);
    row.fx=support(host&&!host.length?'spell':type,r.skill,r.route,theme,code);
    // Hệ Đấu Đồ không có quái cấp thấp, nên lá sân của nó tìm lá nào cùng hệ cũng được.
    if(code==='DD11')row.fx[1].do=[{to_hand:{pick:{of:{side:'mine',at:['deck'],theme,except:code}}}}];
    if(host?.length)row.fx=[{kind:'activate',do:[{rite_summon:{of:{side:'mine',at:['hand'],...host.length===1?{card:host[0].code}:{theme}},with:{side:'mine',at:['hand','monster']}}}]}];
    else if(host)row.type='spell';
    return row;
  }
  // Bảng luật là số người chơi đang thấy trên lá, đứng trên kho nguồn.
  const level=+r.level||c.level;
  Object.assign(row,{level,atk:+r.atk,def:type==='link'?0:+r.def});
  if(c.tuner)row.tuner=true;
  if(c.arrows.length)row.arrows=c.arrows.map(a=>a.replace(/[A-Z]/g,x=>'_'+x.toLowerCase()));
  const need=needs({...c,level},theme);if(need)row.needs=need;
  const skill=shapes.get(r.skill),route=shapes.get('r'+r.route);
  // Quái có đường "Hand" là hand trap: bỏ từ tay để dùng.
  const trap=r.route==='Hand'&&(skill.fx??[]).map(e=>({...e,kind:'quick',from:['hand'],cost:[{discard:'this'}],limit:{use:1}}));
  let fx=fill(trap?trap.map((e,i)=>i?{...e,share:0}:e):[...(skill.fx??[]).map(onBoard),...route?.fx??[]],theme,code);
  if(r.skill==='Archive')fx=code!=='X1'?[]:[{kind:'static',from:['hand'],if:pieces.map(card=>({have:{of:{side:'mine',at:['hand'],card}}})),do:['win']}];
  if(type!=='normal'||fx.length||route?.own_way){
    if(type==='normal')row.type='effect';
    if(fx.length)row.fx=fx;
    // Quái Nghi lễ và quái Extra Deck có cách gọi của riêng chúng.
    if(route?.own_way&&row.type==='effect'){row.summon_once=true;row.own_way=fill(route.own_way,theme,code);}
  }
  if(row.type==='effect'&&!row.fx&&!row.own_way)row.type='normal';
  return row;
}

const gone=new Set(source.cards.filter(c=>c.scale>0||c.code==='X6').map(c=>c.id));
const rows=old.filter(r=>!gone.has(r.id)).map(convert);
const fusers=new Set(rows.filter(r=>JSON.stringify(r.fx??[]).includes('"fuse"')).map(r=>r.code));
const review=JSON.parse(read('data/meme-review.json'));
const clear=c=>review[c.code]?.status==='confirmed'&&review[c.code].art==='match';
/** Bộ dựng sẵn: bỏ lá Pendulum, bù bằng lá cùng hệ rồi tới lá trung lập cho đủ 40. Bộ "đủ ảnh" chỉ bù bằng lá đã khớp ảnh. */
function deck(d,fits=()=>true){
  const main=d.main.filter(id=>!gone.has(id));
  // Không có phép Dung hợp thì quái Dung hợp nằm chết trong bộ phụ.
  const fuses=main.some(id=>fusers.has(cards.get(id).code));
  const extra=d.extra.filter(id=>!gone.has(id)&&(fuses||cards.get(id).style!=='fusion'));
  const count=id=>main.filter(x=>x===id).length;
  const family=cards.get(main[0]).family;
  const own=source.cards.filter(c=>fits(c)&&rows.some(r=>r.code===c.code)&&!['fusion','synchro','xyz','link','ritual'].includes(c.style)&&(c.kind!=='monster'||rows.find(r=>r.code===c.code).level<=4));
  const spare=[...own.filter(c=>c.family===family),...own.filter(c=>c.family==='trung-lap')];
  for(const c of spare)while(main.length<40&&count(c.id)<Math.min(3,c.limit))main.push(c.id);
  return {id:d.id,name:d.name,main:main.map(id=>cards.get(id).code),extra:extra.map(id=>cards.get(id).code)};
}
const known=JSON.parse(read('data/presets.json')).decks;
const best=JSON.parse(read('data/curated.json')).map(x=>x.deck);
const decks=[...known.map(d=>deck(d)),...best.map(d=>deck(d,clear))];
const files={'data/effects.jsonl':rows.map(r=>JSON.stringify(r)).join('\n')+'\n','data/decks.json':JSON.stringify(decks).replaceAll('},{','},\n{')+'\n'};
if(process.argv.includes('--check')){
  for(const [p,text] of Object.entries(files))if(!existsSync(at(p))||read(p).replaceAll('\r\n','\n')!==text){console.error(`Error: ${p} đã cũ, chạy node scripts/arena/effects.mjs`);process.exitCode=1;}
}else for(const [p,text] of Object.entries(files))writeFileSync(at(p),text);
console.log(`${rows.length} lá, ${decks.length} bộ, bỏ ${gone.size} lá (Pendulum và X6)`);
