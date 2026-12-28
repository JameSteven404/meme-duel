// Soát lỗi một lệnh: chạy song song, chỉ in phần hỏng. Nhật ký đủ ở arena/out/check/<việc>.log.
//   node scripts/check.mjs           việc của bản Windows. CI còn kiểm studio và trang web
//   node scripts/check.mjs full      thêm bản web cũ
//   node scripts/check.mjs rust memes  chỉ vài việc
import {spawn} from 'node:child_process';
import {existsSync,mkdirSync,writeFileSync} from 'node:fs';
import {delimiter,join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

const root=fileURLToPath(new URL('..',import.meta.url));
const tools=process.env.MEME_TOOLS||'E:/MemeDuel/tools';
const python=existsSync(join(tools,'venv-cutout/Scripts/python.exe'))?join(tools,'venv-cutout/Scripts/python.exe'):'python';
const unity=process.env.UNITY_EDITOR||'D:/Unity/6000.3.30f1/Editor/Unity.exe';
const shell=file=>['powershell','-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',file];
// Mỗi việc là một chuỗi lệnh chạy lần lượt; các việc chạy cùng lúc. Lệnh cargo dùng chung một khoá nên gom một việc.
export const jobs={
  rust:[['cargo','fmt','--all','--check'],['cargo','clippy','--workspace','--all-targets','--locked','--quiet','--','-D','warnings'],
    ['cargo','nextest','run','--workspace','--locked','--release','--no-fail-fast','--status-level','fail','--final-status-level','fail','--cargo-quiet'],
    ['cargo','run','--release','--locked','--quiet','-p','meme-duel-core','--example','samples','--','--check']],
  'du-lieu':[['titles.mjs','--check'],['export.mjs','--check'],['effects.mjs','--check'],['sources.mjs','--inputs-only'],['foil/pack.mjs'],['web-frames.mjs'],['balance-book.mjs'],
    ['languages.mjs'],['community-docs.mjs'],['check-scenery.mjs'],['familiars/check-docks.mjs'],['check-tabletops.mjs']].map(([f,...a])=>['node','scripts/arena/'+f,...a]).concat([['node','experiments/rooms/cost/verify.mjs'],['node','scripts/images/check-lookup.mjs']]),
  // Lấy theo mẫu tên, để tệp thử mới tự được chạy.
  'kich-ban':[['node','--test','scripts/**/*.test.mjs'],shell('scripts/arena/pack-player.test.ps1'),shell('scripts/review/frames.test.ps1')],
  memes:['scripts/memes','scripts/arena','scripts/arena/inbox'].map(dir=>[python,'-X','utf8','-B','-m','unittest','discover','-s',dir]),
  csharp:['check-csharp','check-collection','check-arrivals'].map(n=>shell(`scripts/arena/${n}.ps1`)),
  'bot-discord':[['node','--test','community/bot/test/*.test.mjs']],
  // Kiểm kết quả luật viết tay với ocgcore. Việc này không chạy lõi Rust.
  ocgcore:[['node','node_modules/vitest/vitest.mjs','run','--config','experiments/ocgcore/vitest.config.mjs','--reporter=dot']],
  web:[['node','node_modules/typescript/bin/tsc','--noEmit'],['node','node_modules/vitest/vitest.mjs','run','--reporter=dot']],
};
// Đồ không nằm trong git. Thiếu thì phải nói ra, đừng im.
const needs={csharp:[unity,'Unity 6000.3.30f1'],'bot-discord':[join(root,'community/bot/node_modules'),'npm ci --prefix community/bot'],
  ocgcore:[join(root,'experiments/ocgcore/generated/ocgcore.wasm'),'ocgcore.wasm, xem experiments/ocgcore/README.md']};
const lacks=name=>needs[name]&&!existsSync(needs[name][0]);
/** Số phép thử tự bỏ qua, theo dòng tổng kết của node --test, unittest và nextest. */
export const skips=log=>[...log.matchAll(/^(?:#|ℹ) skipped (\d+)|^OK \(skipped=(\d+)\)|^ +Summary .*, (\d+) skipped/gm)].reduce((n,m)=>n+Number(m[1]??m[2]??m[3]),0);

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
  const asked=names.length===0?all.filter(n=>n!=='web'):names.includes('full')?all:names;
  const wrong=asked.filter(n=>!jobs[n]);
  if(wrong.length){console.error('Không có việc '+wrong.join(', ')+'. Chọn: '+all.join(', ')+', full');return 2;}
  const absent=asked.filter(lacks),pick=asked.filter(n=>!lacks(n));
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
  for(const n of absent)console.log(`BỎ QUA ${n}: thiếu ${needs[n][1]}`);
  for(const r of results)if(skips(r.log))console.log(`${r.name}: ${skips(r.log)} phép thử tự bỏ qua`);
  // Gọi đích danh một việc mà không chạy được thì không được tính là đạt.
  return bad.length||absent.some(n=>names.includes(n))?1:0;
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)process.exitCode=await main(process.argv.slice(2));
