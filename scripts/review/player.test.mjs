import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';

// Run just the log check with a completed QA folder. Never launch a player in this test.
const logCheck=(scenario,logs)=>{
  const script=readFileSync(new URL('../arena/check-player.ps1',import.meta.url),'utf8');
  const at=script.lastIndexOf("$done=Join-Path $folder 'done.txt'");
  assert.ok(at>0);
  const code=[
    "$ErrorActionPreference='Stop'",
    "$folder=$env:DUEL_TEST_DIR; $Scenario=$env:DUEL_TEST_SCENARIO",
    "$log=Join-Path $folder 'player.log'; $job=@{ExitCode=0}",
    script.slice(at),
  ].join('\r\n');
  const folder=mkdtempSync(join(tmpdir(),'duel sounds '));
  try{
    writeFileSync(join(folder,'done.txt'),'PASS '+scenario);
    for(const [window,text] of Object.entries(logs)){
      mkdirSync(join(folder,window),{recursive:true});
      writeFileSync(join(folder,window,'player.log'),'Meme Duel - Rust\n'+text+'\n');
    }
    return spawnSync('powershell',['-NonInteractive','-NoProfile','-EncodedCommand',
      Buffer.from(code,'utf16le').toString('base64')],{
      windowsHide:true,encoding:'utf8',env:{...process.env,DUEL_TEST_DIR:folder,DUEL_TEST_SCENARIO:scenario}
    });
  }finally{rmSync(folder,{recursive:true,force:true});}
};
const windows={skip:process.platform!=='win32'};

test('Một WAV thiếu ở máy chủ hoặc máy khách làm hỏng cả lượt kiểm dù đã ghi PASS',windows,()=>{
  for(const bad of ['none','.','guest']){
    const text=side=>'LAN round 1\nLAN PASS'+(side===bad?'\nMissing sound Sound/voice-1.wav':'');
    const run=logCheck('lan',{'.':text('.'),guest:text('guest')});
    assert.equal(run.status,bad==='none'?0:1,run.stderr);
    assert.match(run.stdout,bad==='none'?/PASS lan/:/Missing sound Sound\/voice-1\.wav/);
  }
});

test('Cửa sổ thứ hai và lời báo tiếng Việt cũng làm hỏng lượt kiểm',windows,()=>{
  const clip='Không đọc được ảnh động C:\\MM-01.mjpg';
  for(const [ok,scenario,logs] of [
    [true,'windows',{'.':'',viewer:'',heir:''}],
    [false,'windows',{'.':'',viewer:'NullReferenceException',heir:''}],
    [false,'smoke',{'.':clip}],
    [true,'clan',{'.':clip+'\nBỏ qua ảnh động NOT-A-CARD. Chỉ quái Meme GIF mới có ảnh động.'}],
    [false,'clan',{'.':'Không đọc được ảnh thu nhỏ, dùng mặt bài đầy đủ. x'}],
    // A chapter title of a film is not a complaint.
    [true,'movie',{'.':'Movie • 0 • Không đọc được chữ'}],
  ]){
    const run=logCheck(scenario,logs);
    assert.equal(run.status,ok?0:1,scenario+' '+JSON.stringify(logs)+run.stderr);
  }
});
