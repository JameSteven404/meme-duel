import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {writeCredits} from './credits.mjs';

test('every link out of the credits page is a web page', () => {
  const dir=mkdtempSync(join(tmpdir(),'credits-'));
  try{
    const links=terms=>{
      const clip={title:'Clip',author:'A',source:'https://example.org/clip',license:'CC0',terms};
      writeCredits(dir,{cards:[{original:{code:'MM-01',name:'Lá'}}],pictures:{'MM-01':{mode:'print',label:'Bản vuông',clip}}},'');
      // A link inside the guide has no scheme.
      return [...readFileSync(join(dir,'Nguon-anh.html'),'utf8').matchAll(/href="([a-z][a-z0-9+.-]*:[^"]*)"/gi)].map(m=>m[1]);
    };
    for(const terms of ['file:///giay-phep.txt','ung-dung:mo',undefined])
      assert.deepEqual(links(terms),['https://example.org/clip'],String(terms));
    assert.deepEqual(links('https://example.org/terms'),['https://example.org/clip','https://example.org/terms']);
  }finally{rmSync(dir,{recursive:true,force:true})}
});
