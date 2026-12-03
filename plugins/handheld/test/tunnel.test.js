import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { EventEmitter } from 'node:events'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { startTunnel } from '../server/tunnel.js'

const quiet = { info() {}, warn() {} }

function fakeSpawn(calls) {
  return (binary, args, options) => {
    calls.push({ binary, args, options })
    const child = new EventEmitter()
    child.stderr = new EventEmitter()
    child.kill = () => {}
    return child
  }
}

function dataDirWithToken(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-handheld-tunnel-'))
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  fs.writeFileSync(path.join(dir, 'tunnel-token'), 'secret-tunnel-token\n')
  return dir
}

test('터널은 게이트웨이 포트를 --url로 가리키고 토큰은 환경변수로만 넘긴다', (t) => {
  const calls = []
  const tunnel = startTunnel({ dataDir: dataDirWithToken(t), port: 3090, logger: quiet, spawn: fakeSpawn(calls), binary: '/bin/cloudflared' })
  t.after(() => tunnel.stop())
  assert.equal(calls.length, 1)
  assert.deepEqual(calls[0].args, ['tunnel', '--no-autoupdate', 'run', '--url', 'http://127.0.0.1:3090'])
  assert.equal(calls[0].options.env.TUNNEL_TOKEN, 'secret-tunnel-token')
  assert.ok(!calls[0].args.some((arg) => arg.includes('secret-tunnel-token')))
})

test('cloudflared가 없으면 터널을 띄우지 않는다', (t) => {
  const calls = []
  const tunnel = startTunnel({ dataDir: dataDirWithToken(t), port: 3090, logger: quiet, spawn: fakeSpawn(calls), binary: null })
  assert.equal(tunnel.state(), 'off')
  assert.equal(calls.length, 0)
})

function childWith(pid, kills) {
  return () => {
    const child = new EventEmitter()
    child.stderr = new EventEmitter()
    child.pid = pid
    child.kill = (signal) => { kills.push(signal) }
    return child
  }
}

test('멈출 때 실제로 뜬 cloudflared에만 종료 신호를 보낸다', (t) => {
  const started = []
  startTunnel({ dataDir: dataDirWithToken(t), port: 3090, logger: quiet, spawn: childWith(4321, started), binary: '/bin/cloudflared' }).stop()
  assert.deepEqual(started, ['SIGTERM'])

  // A program that failed to start has no process id yet; a signal sent then goes to this process's own group.
  for (const pid of [0, undefined]) {
    const failed = []
    startTunnel({ dataDir: dataDirWithToken(t), port: 3090, logger: quiet, spawn: childWith(pid, failed), binary: '/bin/cloudflared' }).stop()
    assert.deepEqual(failed, [], String(pid))
  }
})

test('없는 cloudflared를 띄우자마자 멈춰도 자기 프로세스 묶음을 죽이지 않는다', async (t) => {
  const tunnelUrl = new URL('../server/tunnel.js', import.meta.url).href
  const script = `
    import { startTunnel } from ${JSON.stringify(tunnelUrl)}
    const quiet = { info() {}, warn() {} }
    startTunnel({ dataDir: ${JSON.stringify(dataDirWithToken(t))}, port: 3090, logger: quiet, binary: '/no/such/cloudflared-for-test' }).stop()
    await new Promise((resolve) => setTimeout(resolve, 50))
    console.log('alive')
  `
  // Its own process group: before the fix this sent SIGTERM to the whole group it ran in.
  const result = await new Promise((resolve) => {
    const child = spawn(process.execPath, ['--input-type=module', '-e', script], { detached: true, stdio: ['ignore', 'pipe', 'ignore'] })
    let out = ''
    child.stdout.on('data', (chunk) => { out += chunk })
    child.on('close', (code, signal) => resolve({ code, signal, out }))
  })
  assert.deepEqual(result, { code: 0, signal: null, out: 'alive\n' })
})
