import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {brief} from './check.mjs';

test('the summary keeps the failure and drops the noise', () => {
  const noise=Array.from({length:400},(_,i)=>`   Compiling thing v${i}`);
  const log=[...noise,'\x1b[31merror[E0308]: mismatched types\x1b[0m','  --> core/src/lib.rs:9:5',...noise,'test result: 0 failed'].join('\n');
  const got=brief(log);
  assert.deepEqual(got.slice(0,2),['error[E0308]: mismatched types','  --> core/src/lib.rs:9:5']);
  assert.ok(got.length<=5);
  assert.ok(brief(noise.map(n=>'Error: '+n).join('\n')).length<=26);
  assert.equal(brief('một\nhai').at(-1),'hai');
});

test('an unknown job is refused instead of passing silently', () => {
  const run=spawnSync(process.execPath,[fileURLToPath(new URL('./check.mjs',import.meta.url)),'khong-co'],{encoding:'utf8'});
  assert.equal(run.status,2);
  assert.match(run.stderr,/Không có việc khong-co/);
});
