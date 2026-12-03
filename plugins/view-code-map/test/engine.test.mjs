import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createEngine, repositoryOf, trackedFilesOf } from '../lib/engine.js'

const executable = process.env.DSH_CODE_MAP_TEST_ENGINE

test('공식 바이너리로 검색, 호출 경로 및 변경 영향을 읽는다', { skip: !executable }, async () => {
  const temp = await mkdtemp(join(process.platform === 'darwin' ? '/private/tmp' : tmpdir(), 'cbm-test-'))
  const runtimeDir = join(temp, 'rt')
  const cacheDir = join(temp, 'engine')
  let engine
  try {
    await mkdir(runtimeDir, { mode: 0o700 })
    const source = join(temp, 'repo')
    await mkdir(source)
    const git = (...args) => execFileSync('git', ['-c', 'core.hooksPath=/dev/null', ...args], { cwd: source, stdio: 'ignore' })
    git('init', '-q')
    const exported = 'export function readCache(key) { return key }\n'
    await writeFile(join(source, 'cache.js'), exported)
    await writeFile(join(source, 'user.js'), [
      'import { readCache } from "./cache.js"',
      'export function loadUser(key) { return readCache(key) }',
      '',
    ].join('\n'))
    await writeFile(join(source, 'other.js'), 'export function unrelated(key) { return key }\n')
    await writeFile(join(source, 'sheet.gs'), 'function onOpen() { return 1 }\n')
    await writeFile(join(source, 'notes.xyz'), 'plain text the engine cannot read\n')
    await writeFile(join(source, 'otherUser.js'), [
      'import { unrelated } from "./other.js"',
      'export function otherCaller(key) { return unrelated(key) }',
      '',
    ].join('\n'))
    git('add', 'cache.js', 'user.js', 'other.js', 'otherUser.js', 'sheet.gs', 'notes.xyz')
    git('-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.test', '-c', 'commit.gpgsign=false',
      'commit', '-qm', 'fixture')

    const root = await repositoryOf(source)
    engine = createEngine({ executable, cacheDir, runtimeDir })
    const { project, coverage } = await engine.index(root)
    for (const key of ['notIndexed', 'partial', 'unusable', 'skipped']) assert.equal(coverage[key], 0, key)
    assert.deepEqual(await engine.impact(root, project), { files: [], candidates: [], changed: 0, total: 0, more: false })

    // Apps Script files are read as JavaScript; a type the engine still cannot read is reported by name.
    const gs = await engine.search(root, project, 'onOpen', { auto: true })
    assert.equal(gs[0]?.file, 'sheet.gs')
    assert.deepEqual(await engine.unknownFormats(root, project), [{ ext: '.xyz', files: 1 }])
    // What the agent sees right after it reads a file: mapped, or not mapped at all.
    assert.deepEqual(await engine.fileStatus(root, project, 'cache.js'), { status: 'no_recorded_issue', freshness: 'metadata_match', ranges: [] })
    assert.equal((await engine.fileStatus(root, project, 'notes.xyz')).freshness, 'not_tracked')
    const named = await engine.search(root, project, 'loadUser', { auto: true, limit: 5 })
    assert.equal(named[0].file, 'user.js')
    assert.equal(typeof named[0].callers, 'number')

    const hits = await engine.search(root, project, 'readCache 함수를 확인해 줘', { auto: true })
    assert.equal(hits[0].file, 'cache.js')
    assert.equal(hits[0].kind, 'Function')
    assert.equal(hits[0].line, 1)
    const callers = await engine.callers(root, project, hits[0].id)
    assert.deepEqual(callers.candidates.map(({ name, file, line }) => ({ name, file, line })),
      [{ name: 'loadUser', file: 'user.js', line: 2 }])

    await writeFile(join(source, 'cache.js'), exported.replace('return key', 'return String(key)'))
    await writeFile(join(source, 'other.js'), 'export function unrelated(key) { return Number(key) }\n')
    await engine.index(root)
    const impact = await engine.impact(root, project)
    assert.deepEqual([...impact.files].sort(), ['cache.js', 'other.js'])
    assert.deepEqual(impact.candidates.map(row => row.file).sort(), ['otherUser.js', 'user.js'])
    const scoped = await engine.scopedImpact(root, project, ['cache.js'])
    assert.deepEqual(scoped.candidates.map(({ name, file, line }) => ({ name, file, line })),
      [{ name: 'loadUser', file: 'user.js', line: 2 }])
  } finally {
    engine?.dispose()
    if (engine) {
      // Only stop the daemon attached to this fixture's private socket.
      try {
        execFileSync(executable, ['daemon', 'stop'], {
          env: { ...process.env, CBM_RUNTIME_DIR: runtimeDir, CBM_CACHE_DIR: cacheDir }, stdio: 'ignore', timeout: 3000,
        })
      } catch { /* The fixture's last client may already have stopped it. */ }
    }
    await rm(temp, { recursive: true, force: true, maxRetries: 5, retryDelay: 120 })
  }
})

test('지도에 없는 파일을 코드 후보, 테스트, 문서·이미지로 나눠 센다', { skip: !executable }, async () => {
  const temp = await mkdtemp(join(process.platform === 'darwin' ? '/private/tmp' : tmpdir(), 'cbm-test-'))
  let engine
  try {
    await mkdir(join(temp, 'rt'), { mode: 0o700 })
    const source = join(temp, 'repo')
    await mkdir(join(source, 'tests'), { recursive: true })
    const git = (...args) => execFileSync('git', ['-c', 'core.hooksPath=/dev/null', ...args], { cwd: source, stdio: 'ignore' })
    git('init', '-q')
    await writeFile(join(source, 'a.js'), 'export function a() { return 1 }\n')
    await writeFile(join(source, 'notes.xyz'), 'plain text the engine cannot read\n')
    await writeFile(join(source, 'tests', 'a.test.js'), 'test("a", () => {})\n')
    await writeFile(join(source, 'logo.png'), 'not really a picture\n')
    await writeFile(join(source, '.hiddenrc'), 'setting=1\n')
    await writeFile(join(source, 'LICENSE'), 'text\n')
    git('add', '-A')
    git('-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.test', '-c', 'commit.gpgsign=false', 'commit', '-qm', 'fixture')
    const root = await repositoryOf(source)
    engine = createEngine({ executable, cacheDir: join(temp, 'engine'), runtimeDir: join(temp, 'rt') })
    const { project } = await engine.index(root)
    const { unknownFormats, unmapped } = await engine.gaps(root, project)
    assert.deepEqual(await engine.gaps(root, project, undefined, { trackedFiles: await trackedFilesOf(root) }), { unknownFormats, unmapped },
      '이미 읽은 파일 목록을 넘겨도 같은 결과다')
    // An unreadable format might be code, so it needs a look; the engine's own test-folder skip and media are filed apart.
    assert.deepEqual(unknownFormats, [{ ext: '.xyz', files: 1 }])
    // Dotfiles and extensionless prose count as quiet; only the unreadable format needs a look, and its name is listed.
    assert.deepEqual(unmapped, { look: 1, tests: 1, quiet: 3, lookFiles: ['notes.xyz'], lookTop: [{ ext: '.xyz', files: 1 }] })
    assert.deepEqual(await engine.unmapped(root, project), unmapped)
  } finally {
    engine?.dispose()
    await rm(temp, { recursive: true, force: true })
  }
})

test('한국어로만 말한 요청은 영어 이름의 코드를 찾고, 무관한 말에는 아무 위치도 붙이지 않는다', { skip: !executable }, async () => {
  const temp = await mkdtemp(join(process.platform === 'darwin' ? '/private/tmp' : tmpdir(), 'cbm-test-'))
  const runtimeDir = join(temp, 'rt')
  const cacheDir = join(temp, 'engine')
  let engine
  try {
    await mkdir(runtimeDir, { mode: 0o700 })
    const source = join(temp, 'repo')
    await mkdir(join(source, 'src/auth'), { recursive: true })
    await mkdir(join(source, 'src/pay'), { recursive: true })
    const git = (...args) => execFileSync('git', ['-c', 'core.hooksPath=/dev/null', ...args], { cwd: source, stdio: 'ignore' })
    git('init', '-q')
    await writeFile(join(source, 'src/auth/login.js'), 'export function handleLogin(user) { return !!user }\n')
    await writeFile(join(source, 'src/auth/LoginButton.js'), [
      'import { handleLogin } from "./login.js"',
      'export function LoginButton() { return handleLogin({}) }',
      '',
    ].join('\n'))
    await writeFile(join(source, 'src/pay/checkout.js'), 'export function submitPayment(order) { return order }\n')
    git('add', '.')
    git('-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.test', '-c', 'commit.gpgsign=false',
      'commit', '-qm', 'fixture')
    const root = await repositoryOf(source)
    engine = createEngine({ executable, cacheDir, runtimeDir })
    const { project } = await engine.index(root)

    const login = await engine.search(root, project, '로그인 버튼 눌러도 반응이 없어', { auto: true })
    assert.ok(login.length > 0)
    assert.ok(login.every(row => row.file.startsWith('src/auth/')), JSON.stringify(login))
    const pay = await engine.search(root, project, '결제가 안 돼요', { auto: true })
    assert.equal(pay[0]?.name, 'submitPayment')
    assert.ok(pay.every(row => row.file === 'src/pay/checkout.js'), JSON.stringify(pay))
    const named = await engine.search(root, project, 'login.js 고쳐 줘', { auto: true })
    assert.ok(named.length > 0, '파일 이름으로 찾는다')
    assert.ok(named.every(row => row.file === 'src/auth/login.js'), JSON.stringify(named))
    const pathed = await engine.search(root, project, 'src/pay/checkout.js 확인해 줘', { auto: true })
    assert.ok(pathed.length > 0 && pathed.every(row => row.file === 'src/pay/checkout.js'), JSON.stringify(pathed))
    assert.deepEqual(await engine.search(root, project, '오늘 날씨가 좋네요', { auto: true }), [])
    assert.deepEqual(await engine.search(root, project, '눌러도 반응이 없어'), [])
  } finally {
    engine?.dispose()
    if (engine) {
      try {
        execFileSync(executable, ['daemon', 'stop'], {
          env: { ...process.env, CBM_RUNTIME_DIR: runtimeDir, CBM_CACHE_DIR: cacheDir }, stdio: 'ignore', timeout: 3000,
        })
      } catch { /* The fixture's last client may already have stopped it. */ }
    }
    await rm(temp, { recursive: true, force: true, maxRetries: 5, retryDelay: 120 })
  }
})
