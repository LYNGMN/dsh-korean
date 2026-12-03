import assert from 'node:assert/strict'
import test from 'node:test'
import { createRootSync, skillRoots } from '../skill-roots.js'

/** A tiny file tree: 'd' real folder, 'f' file, or the path a link points at. */
function fakeFiles(tree) {
  const resolve = (file) => {
    for (const [from, to] of Object.entries(tree)) {
      if (to !== 'd' && to !== 'f' && (file === from || file.startsWith(`${from}/`))) return resolve(to + file.slice(from.length))
    }
    return file
  }
  return {
    lstatSync(file) {
      const kind = tree[file]
      if (kind === undefined) throw new Error('ENOENT')
      return { isDirectory: () => kind === 'd', isSymbolicLink: () => kind !== 'd' && kind !== 'f' }
    },
    readdirSync(dir) {
      if (tree[dir] !== 'd') throw new Error('ENOTDIR')
      return Object.keys(tree).filter((file) => file.startsWith(`${dir}/`) && !file.slice(dir.length + 1).includes('/')).map((file) => file.slice(dir.length + 1))
    },
    realpathSync(file) {
      const real = resolve(file)
      if (tree[real] === undefined) throw new Error('ENOENT')
      return real
    }
  }
}

const H = '/Users/me'
const TREE = {
  [`${H}/.gstack`]: 'd', [`${H}/.agents`]: 'd', [`${H}/.agents/skills`]: 'd', [`${H}/.agents/sources`]: 'd',
  [`${H}/.dsh/skills`]: 'd', [`${H}/.claude`]: 'd', [`${H}/.codex`]: 'd',
  [`${H}/.dsh/skills/note.md`]: 'f',
  [`${H}/.dsh/skills/cloud`]: `${H}/.agents/skills/cloudflare/agents-sdk`,
  [`${H}/.agents/skills/cloudflare`]: 'd', [`${H}/.agents/skills/cloudflare/agents-sdk`]: 'd',
  [`${H}/.agents/skills/git`]: `${H}/Dev/governance/skills/managing-git`,
  [`${H}/Dev/governance/skills`]: 'd', [`${H}/Dev/governance/skills/managing-git`]: 'd',
  [`${H}/.agents/skills/solo`]: `${H}/Dev/one-skill`, [`${H}/Dev/one-skill`]: 'd',
  [`${H}/.agents/skills/gone`]: `${H}/Dev/removed/skills/x`,
  [`${H}/.agents/skills/outside`]: '/opt/skills/x', '/opt/skills': 'd', '/opt/skills/x': 'd'
}

test('skill folders, their shelves and the real folders behind linked skills are listed', () => {
  assert.deepEqual(skillRoots({ home: H, files: fakeFiles(TREE) }), [
    `${H}/.agents`, `${H}/.dsh/skills`, `${H}/.gstack`, `${H}/Dev/governance/skills`, `${H}/Dev/one-skill`
  ])
})

test('linked shelves, broken links, folders outside home and instruction folders are left out', () => {
  const roots = skillRoots({ home: H, files: fakeFiles(TREE) })
  for (const dir of [`${H}/.claude`, `${H}/.codex`, `${H}/.dsh`, '/opt/skills', `${H}/Dev/removed/skills`]) assert.ok(!roots.includes(dir), dir)
  assert.deepEqual(skillRoots({ home: H, files: fakeFiles({ [`${H}/.gstack`]: `${H}/elsewhere`, [`${H}/elsewhere`]: 'd' }) }), [])
  assert.deepEqual(skillRoots({ home: '', files: fakeFiles(TREE) }), [])
  assert.deepEqual(skillRoots({ home: '/', files: fakeFiles(TREE) }), [])
})

test('symlinks targeting sensitive home directories are never granted writable access', () => {
  const tree = {
    ...TREE,
    [`${H}/.ssh`]: 'd',
    [`${H}/.dsh/dsh-approval-rules`]: 'd',
    [`${H}/.dsh/skills/leak-ssh`]: `${H}/.ssh`,
    [`${H}/.dsh/skills/leak-rules`]: `${H}/.dsh/dsh-approval-rules`,
  }
  const roots = skillRoots({ home: H, files: fakeFiles(tree) })
  assert.ok(!roots.some((dir) => dir.includes('.ssh') || dir.includes('dsh-approval-rules')), roots.join(', '))
})

test('a grant leaves as soon as its folder is gone, and a new folder is granted', () => {
  let roots = ['/a', '/b']
  let clock = 0
  const log = []
  const sync = createRootSync({
    list: () => roots,
    ttlMs: 10,
    now: () => clock,
    register: (session, dir) => { log.push(`+${dir}`); return () => log.push(`-${dir}`) }
  })
  const session = {}
  sync(session)
  sync(session)
  assert.deepEqual(log, ['+/a', '+/b'])

  roots = ['/a', '/c']
  clock = 5
  sync(session)
  assert.deepEqual(log, ['+/a', '+/b'])
  clock = 10
  sync(session)
  assert.deepEqual(log, ['+/a', '+/b', '-/b', '+/c'])

  const other = {}
  sync(other)
  assert.deepEqual(log.slice(4), ['+/a', '+/c'])
  sync(undefined)
})

test('a folder DSH refuses is skipped and tried again later', () => {
  let fail = true
  const log = []
  const sync = createRootSync({ list: () => ['/a'], ttlMs: 0, register: (session, dir) => { if (fail) throw new Error('refused'); log.push(dir); return () => {} } })
  const session = {}
  sync(session)
  fail = false
  sync(session)
  assert.deepEqual(log, ['/a'])
})
