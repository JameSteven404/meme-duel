import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import test from 'node:test'

const helper = fileURLToPath(new URL('./unity.ps1', import.meta.url))

test('Chạy Unity xong thì che mã đăng nhập trong nhật ký và trả đúng mã thoát', { skip: process.platform !== 'win32' }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'duel unity '))
  try {
    const log = join(dir, 'unity log.txt')
    const fake = join(dir, 'fake.cmd')
    writeFileSync(log, '-accessToken\r\nBi-Mat.123_x\r\n-quit\r\nKết quả\r\n')
    writeFileSync(fake, '@exit /b 7\r\n')
    const run = spawnSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command',
      `. '${helper}'; Invoke-DuelUnity 'E' 'P' '${log}' @('-executeMethod','X')`],
    { encoding: 'utf8', env: { ...process.env, UNITY_CLI: fake } })
    assert.equal(run.stdout.trim(), '7', run.stderr)
    const text = readFileSync(log, 'utf8')
    assert.ok(!text.includes('Bi-Mat'), 'mã đăng nhập vẫn còn trong nhật ký')
    assert.match(text, /-accessToken\r\n\*\*\*\r\n-quit\r\nKết quả/)
  } finally { rmSync(dir, { recursive: true, force: true }) }
})
