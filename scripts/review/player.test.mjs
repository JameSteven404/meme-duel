import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';

// Run just the log check with a completed QA folder. Never launch a player in this test.
test('Một WAV thiếu ở máy chủ hoặc máy khách làm hỏng cả lượt kiểm dù đã ghi PASS',
  {skip:process.platform!=='win32'},()=>{
  const script=readFileSync(new URL('../arena/check-player.ps1',import.meta.url),'utf8');
  const at=script.lastIndexOf("$done=Join-Path $folder 'done.txt'");
  assert.ok(at>0);
  const code=[
    "$ErrorActionPreference='Stop'",
    "$folder=$env:DUEL_TEST_DIR; $guestFolder=Join-Path $folder 'guest'",
    "$log=Join-Path $folder 'player.log'; $job=@{ExitCode=0}; $duo=$true",
    script.slice(at),
  ].join('\r\n');
  const folder=mkdtempSync(join(tmpdir(),'duel sounds '));
  try{
    mkdirSync(join(folder,'guest'));
    writeFileSync(join(folder,'done.txt'),'PASS lan');
    for(const bad of ['none','host','guest']){
      const output=side=>'Meme Duel - Rust\nLAN round 1\nLAN PASS\n'+(side===bad?'Missing sound Sound/voice-1.wav\n':'');
      writeFileSync(join(folder,'player.log'),output('host'));
      writeFileSync(join(folder,'guest','player.log'),output('guest'));
      const run=spawnSync('powershell',['-NonInteractive','-NoProfile','-EncodedCommand',
        Buffer.from(code,'utf16le').toString('base64')],{
        windowsHide:true,encoding:'utf8',env:{...process.env,DUEL_TEST_DIR:folder}
      });
      assert.equal(run.status,bad==='none'?0:1,run.stderr);
      assert.match(run.stdout,bad==='none'?/PASS lan/:/Missing sound Sound\/voice-1\.wav/);
    }
  }finally{rmSync(folder,{recursive:true,force:true});}
});
