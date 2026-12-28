import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {matchesGlob} from 'node:path';
import {fileURLToPath} from 'node:url';
import {brief,jobs,skips} from './check.mjs';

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

test('skipped tests are counted, not hidden', () => {
  assert.equal(skips('ℹ pass 4\nℹ skipped 0\n'),0);
  assert.equal(skips('ℹ skipped 2\n# skipped 1\nOK (skipped=3)\n     Summary [  19.9s] 447 tests run: 447 passed, 8 skipped\n'),14);
});

test('every check has a caller or a reason', () => {
  // These need a running game, a browser, new files to compare, or a person to look.
  const byHand=['scripts/arena/check-film.ps1','scripts/arena/check-guest.ps1','scripts/arena/check-guide.mjs','scripts/arena/check-identify.mjs',
    'scripts/arena/check-player.ps1','scripts/arena/check-prints.mjs','scripts/arena/familiars/check-gallery.mjs'];
  const root=fileURLToPath(new URL('..',import.meta.url)),text=file=>readFileSync(root+file,'utf8');
  const files=spawnSync('git',['ls-files','--','scripts','community'],{cwd:root,encoding:'utf8'}).stdout.split('\n')
    .filter(f=>/\.test\.(mjs|ps1)$|(^|\/)(test_[^/]*\.py|check-[^/]*\.(mjs|ps1))$/.test(f));
  assert.ok(files.length>30,'git lists the files');
  const words=[...Object.values(jobs).flat(2),...(text('.github/workflows/arena.yml')+text('scripts/arena/build.ps1')).replaceAll('\\','/').split(/[\s"']+/)];
  const called=f=>words.some(w=>w.replace(/^\.\//,'')===f||w.includes('*')&&matchesGlob(f,w)||f===w+'/'+f.split('/').at(-1)&&f.endsWith('.py'));
  assert.deepEqual(files.filter(f=>!byHand.includes(f)&&!called(f)),[]);
  assert.deepEqual(byHand.filter(f=>!files.includes(f)||called(f)),[],'an entry that is no longer needed');
});
