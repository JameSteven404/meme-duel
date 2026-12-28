import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const script=fileURLToPath(new URL('./build.ps1',import.meta.url));
// The log name is wrong on purpose. The script stops there at the latest, before it builds or writes anything.
const build=runtime=>spawnSync('powershell',['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',script,
  '-ReleaseZip','-VCRuntime',runtime,'-LogName','!'],{encoding:'utf8'}).stderr.replace(/\s+/g,' ');

test('a release only takes a C runtime signed by Microsoft', {skip:process.platform!=='win32'}, () => {
  const dir=mkdtempSync(join(tmpdir(),'duel-runtime-'));
  try{
    const fake=join(dir,'vcruntime140.dll');
    writeFileSync(fake,'MZ');
    assert.match(build(fake),/Microsoft signature/);
    // Every Windows has this one. Its signer is not named like the one of the redistributable, but the owner is the same.
    assert.match(build(join(process.env.SystemRoot,'System32/kernel32.dll')),/Invalid log name/);
  }finally{rmSync(dir,{recursive:true,force:true})}
});
