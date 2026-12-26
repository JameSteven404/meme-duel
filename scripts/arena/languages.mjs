// Compile localized strings for the existing Unity player. Runtime command IDs,
// saved tapes, rules data and network messages must be identical in all locales.
import {readFileSync, writeFileSync, existsSync, readdirSync, mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import assert from 'node:assert/strict';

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
    add(context,row);
    // The neutral wire text is positional. The localized version can reorder
    // slots. Values are always data, never additional format expressions.
    const slots=[...row[0].matchAll(/\{[0-9]+\}/g)].map(m=>m[0]);
    assert.deepEqual(slots,params.map((_,n)=>'{'+n+'}'),context+' / parameters');
    if(params.length){
      const chunks=row[0].split(/\{[0-9]+\}/g);
      assert(chunks.some(Boolean)&&chunks.slice(1,-1).every(Boolean),context+' / delimiters');
      assert(params.every(p=>['raw','num','label','zone','coin'].includes(p)),context+' / kind');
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
  for(const row of [...entries.values(),...Object.values(cards.phrases)])for(const c of row[locales.indexOf(code)])if(c>' '&&!held.has(c.codePointAt(0)))missing.add(c);
  assert(!missing.size,code+' font lacks '+[...missing].join('')+'. Run scripts/arena/fonts/prepare.py');
}
if(args.includes('--unity')){
  mkdirSync(output,{recursive:true});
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
    const text=JSON.stringify({code,lines,formats,words})+'\n';
    if(!existsSync(path)||readFileSync(path,'utf8')!==text)writeFileSync(path,text);
  }
}
console.log(locales.length+' languages · '+entries.size+' phrases · '+Object.keys(cards.phrases).length+' card phrases · '+steps+' practice steps');
