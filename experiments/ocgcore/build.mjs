import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { availableParallelism, constants, setPriority } from 'node:os';
import { join } from 'node:path';

const root = import.meta.dirname;
const tools = join(root, '.tools');
const generated = join(root, 'generated');
const build = join(tools, 'build');
const sdk = join(tools, 'emsdk');
const core = join(tools, 'ygopro-core');
const lua = join(core, 'lua', 'src');
const sdkVersion = '4.0.23';
const windows = process.platform === 'win32';
const sdkPython = join(sdk, 'python', '3.13.3_64bit', 'python.exe');
const env = {
  ...process.env,
  EMSDK_ARCH: process.arch,
  PYTHONUTF8: '1',
  EM_CONFIG: join(sdk, '.emscripten'),
  EM_CACHE: join(tools, 'emscripten-cache'),
};

function run(program, args, { capture = false, quietPriority = false } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(program, args, {
      cwd: root, env, windowsHide: true, stdio: ['ignore', capture ? 'pipe' : 'inherit', 'inherit'],
    });
    let stdout = '';
    child.stdout?.setEncoding('utf8').on('data', value => { stdout += value; });
    if (quietPriority && child.pid !== undefined) {
      try { setPriority(child.pid, constants.priority.PRIORITY_BELOW_NORMAL); } catch { /* available on Windows */ }
    }
    child.on('error', reject);
    child.on('close', code => {
      if (code === 0) resolve(stdout.trim());
      else reject(new Error(`${program} ${args.join(' ')} exited with ${code}`));
    });
  });
}

const gitOptions = windows ? ['-c', 'http.sslBackend=openssl', '-c', 'core.longpaths=true'] : [];
const git = (...args) => run('git', [...gitOptions, ...args]);

async function pinnedCheckout(directory, url, sha) {
  if (!existsSync(join(directory, '.git'))) {
    await mkdir(directory, { recursive: true });
    await git('init', '--quiet', directory);
  }
  let head = await run('git', ['-C', directory, 'rev-parse', '--verify', '--quiet', 'HEAD'], { capture: true }).catch(() => '');
  if (!head) {
    await git('-C', directory, 'fetch', '--quiet', '--depth=1', url, sha);
    await git('-C', directory, 'checkout', '--quiet', '--detach', sha);
    head = await run('git', ['-C', directory, 'rev-parse', 'HEAD'], { capture: true });
  }
  const status = await run('git', ['-C', directory, 'status', '--porcelain', '--untracked-files=no'], { capture: true });
  if (head !== sha || status) throw new Error(`Expected clean checkout of ${sha} in ${directory}`);
}

async function prepareSDK() {
  await pinnedCheckout(sdk, 'https://github.com/emscripten-core/emsdk.git', 'c0bb220cb6e6f4e0fabb6f6db9efd53390ef5e56');
  const script = join(sdk, 'emsdk.py');
  const empp = join(sdk, 'upstream', 'emscripten', 'em++.py');
  const python = () => windows && existsSync(sdkPython) ? sdkPython : process.env.OCGCORE_PYTHON || (windows ? 'python' : 'python3');
  if (!existsSync(empp)) await run(python(), [script, 'install', sdkVersion]);
  if (!existsSync(env.EM_CONFIG)) await run(python(), [script, 'activate', sdkVersion]);
  return { python: python(), empp };
}

async function compile({ python, empp }) {
  const sources = (await readFile(join(core, 'meson.build'), 'utf8')).matchAll(/'([a-z_]+\.cpp)'/g);
  const luaSources = (await readFile(join(core, 'lua', 'meson.build'), 'utf8')).matchAll(/'src\/([a-z_]+\.c)'/g);
  const flags = ['-std=c++17', '-O2', '-DNDEBUG', '-fwasm-exceptions', '-fno-rtti', '-I', core, '-I', lua];
  const units = [
    { source: join(root, 'bridge.cpp'), name: 'bridge.cpp' },
    ...Array.from(sources, ([, name]) => ({ source: join(core, name), name })),
    ...Array.from(luaSources, ([, name]) => ({ source: join(lua, name), name, lua: true })),
  ];
  if (units.length !== 43) throw new Error(`Unexpected compiler input count ${units.length}`);

  async function compileUnit({ source, name, lua: luaUnit }) {
    const object = join(build, `${name}.o`);
    const extra = luaUnit ? ['-x', 'c++', '-include', join(core, 'lua', 'luaconf-customize.h')] : [];
    await run(python, [empp, ...flags, ...extra, '-c', source, '-o', object], { quietPriority: true });
    return object;
  }

  // Warm the local sysroot with one process before compiling in parallel.
  const bridge = await compileUnit(units.shift());
  const objects = [];
  const concurrency = Math.min(4, availableParallelism());
  for (let offset = 0; offset < units.length; offset += concurrency) {
    objects.push(...await Promise.all(units.slice(offset, offset + concurrency).map(compileUnit)));
  }
  await run(python, [empp, bridge, ...objects, '-O2', '-fwasm-exceptions', '--no-entry',
    '-sMODULARIZE=1', '-sEXPORT_ES6=1', '-sENVIRONMENT=web,worker,node', '-sFILESYSTEM=0',
    '-sALLOW_MEMORY_GROWTH=1', '-sSTACK_SIZE=1048576', '-sEXPORTED_FUNCTIONS=_malloc,_free', '-sEXPORTED_RUNTIME_METHODS=HEAPU8',
    '-o', join(generated, 'ocgcore.mjs')], { quietPriority: true });
}

await mkdir(generated, { recursive: true });
await mkdir(build, { recursive: true });
const corePin = 'e7f3e9b461c09c1aca63a291883bb33ac21d6f58';
const luaPin = '6e22fedb74cf0c9b6656e9fce8b7331db847c605';
async function prepareCore() {
  await pinnedCheckout(core, 'https://github.com/edo9300/ygopro-core.git', corePin);
  const luaLink = await run('git', ['-C', core, 'rev-parse', 'HEAD:lua/src'], { capture: true });
  if (luaLink !== luaPin) throw new Error(`Unexpected Lua gitlink ${luaLink}`);
  await pinnedCheckout(lua, 'https://github.com/lua/lua.git', luaPin);
}
const [compiler] = await Promise.all([prepareSDK(), prepareCore()]);
await compile(compiler);
await writeFile(join(generated, 'pins.json'), `${JSON.stringify({ core: corePin, lua: luaPin, emscripten: sdkVersion }, null, 2)}\n`);
console.log(`WASM and ES module written to ${generated}`);
