// The names the player reads. SummonNames.cs is the only table; this reads its Vietnamese rules.
import {readFileSync} from 'node:fs';
const table=readFileSync(new URL('../../unity/MemeDuel/Assets/Scripts/Client/SummonNames.cs',import.meta.url),'utf8');
// \b in JavaScript only knows ASCII letters, so "thủ" would end before its last letter.
const word='[\\p{L}\\p{N}_]',edge=`(?:(?<=${word})(?!${word})|(?<!${word})(?=${word}))`;
const rules=table.match(/\/\/ vi\r?\n@"([^"]+)"/)[1].split(/\r?\n/).filter(Boolean).map(line=>{
  if(line.startsWith('@'))throw Error('Luật tiếng Việt không dùng cổng: '+line);
  const cut=line.indexOf('|=>|'),at=cut<0?line.lastIndexOf('|'):cut;
  return [new RegExp(line.slice(0,at).replaceAll('\\b',edge),'gu'),line.slice(at+(cut<0?1:4)).replaceAll('␠',' ')];
});
export const renamed=text=>text&&rules.reduce((value,[find,put])=>value.replace(find,put),text);
// Korean endings follow the last sound of the word before them, also past a closing quote or the \u0002 of languages.mjs.
export function ending(before,rest){
  const last=before.match(/[\p{L}\p{N}](?=[^\p{L}\p{N}]*$)/u)?.[0];
  if(!/[가-힣]/.test(last??''))return rest;
  const sound=(last.charCodeAt(0)-0xac00)%28;
  return rest.replace(/^([\p{Pe}\p{Pf}"'\u0002]*)(은|는|이|가|을|를|과|와|으로|로)(?![가-힣])/u,(all,close,now)=>{
    const [closed,open]=[['은','는'],['이','가'],['을','를'],['과','와'],['으로','로']].find(e=>e.includes(now));
    return close+(sound&&!(closed==='으로'&&sound===8)?closed:open);
  });
}
export const search=table.match(/Search=([^;]+);/)[1].replace(/"\+\s*"/g,'').slice(1,-1).split('\\n');
// Fusion, synchro, xyz, ritual, link, pendulum, as #rrggbb.
export const bands=table.match(/Band=\{([^}]+)\}/)[1].split(',').map(value=>value.trim().replace('0x','#'));
// The codes of the GIF memes. Clans.cs is the only list. Every other meme is a still one.
const clanTable=readFileSync(new URL('../../unity/MemeDuel/Assets/Scripts/Client/Clans.cs',import.meta.url),'utf8');
export const clans=new Set([...clanTable.match(/codes=([^;]+);/)[1].matchAll(/"([^"]*)"/g)].map(found=>found[1]).join('').split(' '));
const clanNames=clanTable.match(/Moving="([^"]+)",Still="([^"]+)"/);
export const clan=card=>card.kind==='monster'?clanNames[clans.has(card.original.code)?1:2]:'';
