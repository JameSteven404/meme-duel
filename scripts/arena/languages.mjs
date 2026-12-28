// Compile localized strings for the existing Unity player. Runtime command IDs,
// saved tapes, rules data and network messages must be identical in all locales.
import {readFileSync, writeFileSync, existsSync, readdirSync, mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {renamed} from './names.mjs';

const root=fileURLToPath(new URL('../../',import.meta.url));
const data=join(root,'arena/data');
const dir=join(data,'i18n');
const read=file=>JSON.parse(readFileSync(file,'utf8').replace(/^\uFEFF/,''));
const args=process.argv.slice(2);
const output=join(root,'unity/MemeDuel/Assets/Resources/GameArt');
const locales=['vi','en','ja','ko','zh-Hans','zh-Hant','es-419','pt-BR','fr','de','it'];
const tags=s=>(s.match(/\{[0-9]+\}/g)??[]).sort();
const clean=s=>typeof s==='string'&&s.trim()&&!s.includes('\ufffd');
const entries=new Map();
const templates=new Map();
// A card book can have two controls with the same Vietnamese caption and
// different meanings. Keep its keys out of the free-text translation pass.
const bookStrings=new Map();
const bookFiles=new Set(['book-hall.json','book-cards.json','pack-reveal.json']);
function add(key,row){
  assert.equal(row.length,locales.length,key);
  for(const [i,item] of row.entries()){
    assert(clean(item),key+' / '+locales[i]);
    assert.deepEqual(tags(item),tags(row[0]),key+' / '+locales[i]);
  }
  // Repeated labels share one translation across menus. More specific tables
  // are loaded after the shared defaults.
  entries.set(row[0],row);
}
const files=readdirSync(dir).filter(file=>file.endsWith('.json')).sort();
const load=file=>{
  const obj=read(join(dir,file));
  assert.deepEqual(obj.locales,locales,file);
  for(const [key,row] of Object.entries(obj.messages)){
    // The neutral recipe is deliberately empty in every language.
    if(file==='cards.json'&&key==='recipe.0'&&row.length===locales.length&&row.every(x=>x===''))continue;
    const context=file+' / '+key;
    const params=obj.parameters?.[key]??[];
    const book=bookFiles.has(file);
    if(book||file==='album-ledger.json'){
      assert(!bookStrings.has(key),context+' / repeated key');
      bookStrings.set(key,row);
    }
    if(book){
      assert.equal(row.length,locales.length,context);
      row.forEach((item,i)=>{
        assert(clean(item),context+' / '+locales[i]);
        assert.deepEqual(tags(item),tags(row[0]),context+' / '+locales[i]);
      });
      continue;
    }
    add(context,row);
    // The neutral wire text is positional. The localized version can reorder
    // slots. Values are always data, never additional format expressions.
    const slots=[...row[0].matchAll(/\{[0-9]+\}/g)].map(m=>m[0]);
    assert.deepEqual(slots,params.map((_,n)=>'{'+n+'}'),context+' / parameters');
    if(params.length){
      const chunks=row[0].split(/\{[0-9]+\}/g);
      assert(chunks.some(Boolean)&&chunks.slice(1,-1).every(Boolean),context+' / delimiters');
      assert(params.every(p=>['raw','name','num','label','zone','coin'].includes(p)),context+' / kind');
      for(const value of row)assert(!/[{}]/.test(value.replace(/\{[0-9]+\}/g,'')),context+' / braces');
      assert(!templates.has(row[0]),context+' / duplicate template');
      templates.set(row[0],{chunks,kinds:params});
    }
  }
};
for(const file of files)if(file!=='common.json'&&file!=='unity-ui.json')load(file);
load('common.json');
if(files.includes('unity-ui.json'))load('unity-ui.json');

// Card effects are told phrase by phrase, see CardWords.cs for the marks inside a phrase.
// arena/core/tests/words.rs checks that every phrase of a card is here.
const cards=read(join(data,'card-words.json'));
assert.deepEqual(cards.locales,locales,'card-words.json');
const slots=s=>[...new Set([...s.matchAll(/\{(\d)|<(\d)|\[[a-z](\d):/g)].map(m=>m[1]??m[2]??m[3]))].sort();
for(const [key,row] of Object.entries(cards.phrases)){
  assert.equal(row.length,locales.length,'card phrase '+key);
  for(const [i,item] of row.entries()){
    const where='card phrase '+key+' / '+locales[i];
    assert(clean(item),where);
    assert.deepEqual(slots(item),slots(row[0]),where+' / slots');
    for(const pair of ['{}','[]'])assert.equal(item.split(pair[0]).length,item.split(pair[1]).length,where+' / '+pair);
  }
}
// What each card is called. The Vietnamese column is the name in the game, so a renamed card asks for new translations.
const named=read(join(data,'card-names.json'));
assert.deepEqual(named.locales,locales,'card-names.json');
const effects=new Map(readFileSync(join(data,'effects.jsonl'),'utf8').trim().split(/\r?\n/).map(JSON.parse).map(c=>[c.code,c.name]));
const printed=new Map(read(join(data,'source.json')).cards.map(c=>[c.code,renamed(effects.get(c.code)??c.name)]));
assert.deepEqual(Object.keys(named.names).sort(),[...printed.keys()].sort(),'card-names.json / codes');
const fold=s=>s.normalize('NFKC').toLowerCase();
const native=new Map([...printed].map(([code,name])=>[fold(name),code]));
for(const [i,locale] of locales.entries()){
  const seen=new Map();
  for(const [code,row] of Object.entries(named.names)){
    const name=row[i],where='card name '+code+' / '+locale;
    assert.equal(row.length,locales.length,where);
    assert(clean(name)&&name===name.trim()&&!/[\u0000-\u001f{}<>]/.test(name),where);
    if(!i)assert.equal(name,printed.get(code),where);
    assert(!seen.has(fold(name)),where+' is also '+seen.get(fold(name))+': '+name);
    seen.set(fold(name),code);
    // Such a name would be translated a second time as the other card.
    const other=native.get(fold(name));
    assert(!other||other===code||fold(named.names[other][i])===fold(name),where+' is the Vietnamese name of '+other+': '+name);
  }
}
// A translated sentence can quote a card or a theme by its Vietnamese name. It gets the name the player sees on the card.
const called=new Map();
for(const c of read(join(data,'source.json')).cards)for(const name of [c.name,effects.get(c.code),printed.get(c.code)])if(name)called.set(name,named.names[c.code]);
for(const [key,row] of Object.entries(read(join(dir,'cards.json')).messages))if(key.startsWith('family.')&&!called.has(row[0]))called.set(row[0],row);
const latin='A-Za-zÀ-ỹ0-9';
const quoted=new RegExp('(?<!['+latin+'])(?:'+[...called.keys()].sort((a,b)=>b.length-a.length).map(s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')(?!['+latin+'])','g');
// Korean endings follow the last sound of the word before them.
function ending(before,rest){
  const last=before.match(/[\p{L}\p{N}](?=[^\p{L}\p{N}]*$)/u)?.[0];
  if(!/[가-힣]/.test(last??''))return rest;
  const sound=(last.charCodeAt(0)-0xac00)%28;
  return rest.replace(/^(은|는|이|가|을|를|과|와|으로|로)(?![가-힣])/,now=>{
    const [closed,open]=[['은','는'],['이','가'],['을','를'],['과','와'],['으로','로']].find(e=>e.includes(now));
    return sound&&!(closed==='으로'&&sound===8)?closed:open;
  });
}
const mark='\u0001';
let swapped=0;
for(const [source,row] of entries){
  const here=new Set(source.match(quoted)??[]);
  if(here.size)entries.set(source,row.map((text,i)=>i?text.replace(quoted,m=>here.has(m)&&++swapped?called.get(m)[i]+mark:m).split(mark)
    .reduce((out,part)=>out+(locales[i]==='ko'?ending(out,part):part)):text));
}
// The pets and Ngọt keep their Vietnamese names. Any other Vietnamese word left is mostly a card called by a part of its name.
for(const [source,row] of entries)for(const [i,text] of row.entries())
  assert(!i||!/[ăđơư\u1ea0-\u1ef9]/i.test(text.replace(/Mướp|Quạc|Mực|Cổng|Ngọt/gi,'')),locales[i]+' still has Vietnamese: '+text);
if(args.includes('--quoted'))for(const [source,row] of entries)for(const name of new Set(source.match(quoted)??[]))
  for(const [i,text] of row.entries())if(!text.includes(called.get(name)[i]))console.log(locales[i]+'\t'+name+' = '+called.get(name)[i]+'\t'+text.slice(0,150));
const lessons=read(join(data,'academy.json')).lessons;
assert.equal(lessons.length,15);
let steps=0;
// A translation can change word order and group thousands differently. Keep
// damage, attack and remaining life totals identical to the playable lesson.
const amounts=text=>(text.match(/\d+(?:[.,\u00a0\u202f]\d{3})?/g)??[])
  .map(word=>Number(word.replace(/\D/g,''))).filter(n=>n>=100).sort((a,b)=>a-b);
const told=(text,where)=>assert(text&&entries.has(text),where+' has no translation: '+text);
for(const l of lessons){
  assert(l.key,'lesson key');
  for(const key of ['title','intro','summary'])told(l[key],l.key+' / '+key);
  for(const [step,t] of l.turns.entries()){
    steps++;
    assert(t.picks.length,l.key+' / step');
    told(t.goal,l.key+' / goal');
    told(t.why,l.key+' / why');
    const expected=amounts(t.why);
    for(const [i,text] of entries.get(t.why).entries())
      assert.deepEqual(amounts(text),expected,l.key+' / step '+(step+1)+' / '+locales[i]+' / points');
  }
}
// The four East Asian fonts hold only the characters the game used when they were built.
function glyphs(name){
  const d=readFileSync(join(root,'arena/assets/fonts',name)),held=new Set();
  for(let i=0;i<d.readUInt16BE(4);i++){
    if(d.toString('latin1',12+16*i,16+16*i)!=='cmap')continue;
    const o=d.readUInt32BE(20+16*i);
    for(let j=0;j<d.readUInt16BE(o+2);j++){
      const s=o+d.readUInt32BE(o+8+8*j);
      if(d.readUInt16BE(s)!==12)continue;
      for(let k=0;k<d.readUInt32BE(s+12);k++)
        for(let c=d.readUInt32BE(s+16+12*k);c<=d.readUInt32BE(s+20+12*k);c++)held.add(c);
    }
  }
  assert(held.size,name+' has no character map');
  return held;
}
for(const [code,font] of [['ja','JP'],['ko','KR'],['zh-Hans','SC'],['zh-Hant','TC']]){
  const held=glyphs('MemeDuelSans'+font+'.ttf'),missing=new Set();
  for(const row of [...entries.values(),...bookStrings.values(),...Object.values(cards.phrases),...Object.values(named.names)])for(const c of row[locales.indexOf(code)])if(c>' '&&!held.has(c.codePointAt(0)))missing.add(c);
  assert(!missing.size,code+' font lacks '+[...missing].join('')+'. Run scripts/arena/fonts/prepare.py');
}
if(args.includes('--unity')){
  mkdirSync(output,{recursive:true});
  const bookPath=join(output,'book-ui.json');
  const bookText=JSON.stringify({lines:Array.from(bookStrings,([key,values])=>({key,values}))})+'\n';
  if(!existsSync(bookPath)||readFileSync(bookPath,'utf8')!==bookText)writeFileSync(bookPath,bookText);
  for(let i=1;i<locales.length;i++){
    const code=locales[i];
    const lines=[],formats=[],words=Object.entries(cards.phrases).map(([source,row])=>({source,value:row[i]}));
    for(const [source,row] of entries){
      const spec=templates.get(source);
      if(spec)formats.push({...spec,value:row[i]});
      else lines.push({source,value:row[i]});
    }
    // Match more specific patterns before shorter alternatives.
    formats.sort((a,b)=>b.chunks.join('').length-a.chunks.join('').length);
    const path=join(output,'lang-'+code+'.json');
    const text=JSON.stringify({code,lines,formats,words,names:Object.entries(named.names).map(([source,row])=>({source,value:row[i]}))})+'\n';
    if(!existsSync(path)||readFileSync(path,'utf8')!==text)writeFileSync(path,text);
  }
}
console.log(locales.length+' languages · '+entries.size+' phrases · '+Object.keys(cards.phrases).length+' card phrases · '+printed.size+' card names · '+swapped+' quoted · '+steps+' practice steps');
