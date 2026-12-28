// Soát lỗi một lệnh: chạy song song, chỉ in phần hỏng. Nhật ký đủ ở arena/out/check/<việc>.log.
//   node scripts/check.mjs           việc của bản Windows (giống CI, trừ phần web)
//   node scripts/check.mjs full      thêm bản web cũ
//   node scripts/check.mjs rust memes  chỉ vài việc
import {spawn} from 'node:child_process';
import {existsSync,mkdirSync,writeFileSync} from 'node:fs';
import {delimiter,join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

const root=fileURLToPath(new URL('..',import.meta.url));
const tools=process.env.MEME_TOOLS||'E:/MemeDuel/tools';
const python=existsSync(join(tools,'venv-cutout/Scripts/python.exe'))?join(tools,'venv-cutout/Scripts/python.exe'):'python';
// Mỗi việc là một chuỗi lệnh chạy lần lượt; các việc chạy cùng lúc. Lệnh cargo dùng chung một khoá nên gom một việc.
export const jobs={
  rust:[['cargo','fmt','--all','--check'],['cargo','clippy','--workspace','--all-targets','--locked','--quiet','--','-D','warnings'],
    ['cargo','nextest','run','--workspace','--locked','--release','--no-fail-fast','--status-level','fail','--final-status-level','fail','--cargo-quiet'],
    ['cargo','run','--release','--locked','--quiet','-p','meme-duel-core','--example','samples','--','--check']],
  'du-lieu':[['titles.mjs','--check'],['export.mjs','--check'],['effects.mjs','--check'],['sources.mjs','--inputs-only'],['foil/pack.mjs'],['web-frames.mjs'],['balance-book.mjs']].map(([f,...a])=>['node','scripts/arena/'+f,...a]),
  'kich-ban':[['node','--test',...['review','performance','balance-book','names','motion'].map(n=>`scripts/arena/${n}.test.mjs`)],['node','--test','scripts/check.test.mjs','scripts/tools/unity.test.mjs']],
  memes:[[python,'-X','utf8','-B','-m','unittest','discover','-s','scripts/memes']],
  // So lõi với ocgcore. Tệp wasm không nằm trong git: chưa dựng (experiments/ocgcore/README.md) thì không có việc này.
  ...(existsSync(join(root,'experiments/ocgcore/generated/ocgcore.wasm'))&&{ocgcore:[['node','node_modules/vitest/vitest.mjs','run','--config','experiments/ocgcore/vitest.config.mjs','--reporter=dot']]}),
  web:[['node','node_modules/typescript/bin/tsc','--noEmit'],['node','node_modules/vitest/vitest.mjs','run','--reporter=dot']],
};

/** Giữ những dòng nói lên lỗi, tối đa `most` dòng. */
export function brief(log,most=25){
  const lines=log.replace(/\x1b\[[0-9;]*m/g,'').split(/\r?\n/).map(l=>l.trimEnd()).filter(Boolean);
  const hit=lines.flatMap((l,i)=>/\berror\b|\bFAIL|✖|panicked|not ok|Error:|Traceback|^Diff in|THIẾU|Assertion/i.test(l)&&!/\b0 (errors|failed)|fail 0\b/.test(l)?[i]:[]);
  const keep=new Set(hit.flatMap(i=>[i,i+1,i+2,i+3]));
  const out=lines.filter((_,i)=>keep.has(i));
  const pick=out.length?out:lines.slice(-most);
  return pick.length>most?[...pick.slice(0,most),`… còn ${pick.length-most} dòng trong nhật ký`]:pick;
}

function step([file,...args],env){
  return new Promise(done=>{
    let log=`$ ${file} ${args.join(' ')}\n`;
    const run=spawn(file,args,{cwd:root,env,windowsHide:true});
    for(const s of [run.stdout,run.stderr])s.setEncoding('utf8').on('data',d=>log+=d);
    run.on('error',e=>done({code:1,log:log+'Error: '+e.message}));
    run.on('close',code=>done({code:code??1,log}));
  });
}

async function main(names){
  const all=Object.keys(jobs);
  const pick=names.length===0?all.filter(n=>n!=='web'):names.includes('full')?all:names;
  const wrong=pick.filter(n=>!jobs[n]);
  if(wrong.length){console.error('Không có việc '+wrong.join(', ')+'. Chọn: '+all.join(', ')+', full');return 2;}
  const path=[join(tools,'winlibs/mingw64/bin'),join(tools,'bin'),process.env.PATH??process.env.Path].join(delimiter);
  const env={...process.env,CARGO_TERM_COLOR:'never',NO_COLOR:'1'};
  for(const k of Object.keys(env))if(k.toLowerCase()==='path')delete env[k];
  env.PATH=path;
  const out=join(root,'arena/out/check');mkdirSync(out,{recursive:true});
  const start=Date.now();
  const results=await Promise.all(pick.map(async name=>{
    const from=Date.now();let log='',code=0;
    for(const cmd of jobs[name]){const r=await step(cmd,env);log+=r.log+'\n';if(r.code){code=r.code;break;}}
    writeFileSync(join(out,name+'.log'),log);
    return {name,code,log,secs:Math.round((Date.now()-from)/1000)};
  }));
  const bad=results.filter(r=>r.code);
  for(const r of bad)console.log(`HỎNG ${r.name} (${r.secs}s) · arena/out/check/${r.name}.log\n  `+brief(r.log).join('\n  '));
  console.log(`${results.length-bad.length}/${results.length} việc đạt trong ${Math.round((Date.now()-start)/1000)}s: `+results.map(r=>`${r.name} ${r.code?'✖':'✔'}`).join(', '));
  return bad.length?1:0;
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)process.exitCode=await main(process.argv.slice(2));
