// node draw.mjs [name…]: every art/<name>.svg becomes art/<name>.png, one pixel per viewBox unit, clear where nothing is drawn.
import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath} from 'node:url';
import {chromium} from '@playwright/test';
const dir=path.join(path.dirname(fileURLToPath(import.meta.url)),'art'),pick=process.argv.slice(2);
const names=fs.readdirSync(dir).filter(f=>f.endsWith('.svg')).map(f=>f.slice(0,-4)).filter(n=>!pick.length||pick.includes(n));
const browser=await chromium.launch({channel:'msedge'}).catch(()=>chromium.launch()),page=await browser.newPage();
for(const n of names){
  const svg=fs.readFileSync(path.join(dir,n+'.svg'),'utf8'),[,,,w,h]=/viewBox="([-\d.]+) ([-\d.]+) ([\d.]+) ([\d.]+)"/.exec(svg)?.map(Number)??[];
  if(!w)throw Error(n+': needs viewBox="0 0 w h"');
  await page.setViewportSize({width:Math.ceil(w),height:Math.ceil(h)});
  await page.setContent(`<body style="margin:0;background:transparent">${svg.replace(/<svg /,`<svg width="${w}" height="${h}" style="display:block" `)}`);
  await page.screenshot({path:path.join(dir,n+'.png'),omitBackground:true}); console.log(n,w,h);
}
await browser.close();
