import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import test from 'node:test'

const helper = fileURLToPath(new URL('./unity.ps1', import.meta.url))
const skip = process.platform !== 'win32'

/** Unity giả: chép nhật ký mẫu vào tệp đứng sau --log-file, đứng chờ nếu có tệp `cho`, rồi thoát với mã 7. */
function stage() {
  const dir = mkdtempSync(join(tmpdir(), 'duel unity '))
  const logs = join(dir, 'Logs')
  mkdirSync(logs)
  writeFileSync(join(dir, 'mau.txt'), '-hubSessionId\r\nBi-Mat-phien\r\n-accessToken\r\nBi-Mat.123_x\r\n-quit\r\nKết quả\r\n')
  writeFileSync(join(dir, 'fake.cmd'), '@copy /b /y "%~dp0mau.txt" "%~6" >nul\r\n' +
    '@if exist "%~dp0cho" ping -n 60 127.0.0.1 >nul\r\n@exit /b 7\r\n')
  const command = name => ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command',
    `. '${helper}'; Invoke-DuelUnity 'E' 'P' '${join(logs, name)}' @('-executeMethod','X')`]
  const env = { ...process.env, UNITY_CLI: join(dir, 'fake.cmd') }
  const leaks = () => readdirSync(logs).filter(name => {
    try { return readFileSync(join(logs, name), 'utf8').includes('Bi-Mat') } catch { return false } // đang ghi dở
  })
  return { dir, logs, command, env, leaks }
}

test('Chạy Unity xong thì che mã đăng nhập trong nhật ký và trả đúng mã thoát', { skip }, () => {
  const { dir, logs, command, env, leaks } = stage()
  try {
    const run = spawnSync('powershell', command('unity log.txt'), { encoding: 'utf8', env })
    assert.equal(run.stdout.trim(), '7', run.stderr)
    assert.deepEqual(leaks(), [], 'mã đăng nhập vẫn còn trong nhật ký')
    assert.match(readFileSync(join(logs, 'unity log.txt'), 'utf8'), /-accessToken\r\n\*\*\*\r\n-quit\r\nKết quả/)
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('Bị giết lúc đang dựng thì nhật ký không có mã đăng nhập, và lượt sau dọn nốt', { skip }, async () => {
  const { dir, logs, command, env, leaks } = stage()
  try {
    writeFileSync(join(dir, 'cho'), '')
    const run = spawn('powershell', command('lan-1.log'), { env, stdio: 'ignore' })
    try {
      for (const until = Date.now() + 120_000; !leaks().length; await delay(50))
        assert.ok(run.exitCode === null && Date.now() < until, 'Unity giả chưa ghi nhật ký')
    } finally { spawnSync('taskkill', ['/pid', String(run.pid), '/t', '/f']) }
    assert.ok(!leaks().includes('lan-1.log'), 'mã đăng nhập nằm trong nhật ký của lượt bị giết')
    rmSync(join(dir, 'cho'))
    assert.equal(spawnSync('powershell', command('lan-2.log'), { encoding: 'utf8', env }).stdout.trim(), '7')
    // taskkill hạ Unity giả trước thì PowerShell kịp ghi lan-1.log đã che, nên chỉ xét tệp chưa che.
    assert.deepEqual(readdirSync(logs).filter(name => name.endsWith('.raw')), [])
    assert.deepEqual(leaks(), [])
  } finally { rmSync(dir, { recursive: true, force: true, maxRetries: 5 }) }
})
