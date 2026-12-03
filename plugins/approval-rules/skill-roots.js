/**
 * The folders a skill needs to write while it runs, so the `workspace-write`
 * sandbox does not stop it and ask for an escalation:
 *   - skill record folders: ~/.gstack, ~/.impeccable
 *   - the folders skills live in: ~/.agents (skills, sources, bin), ~/.dsh/skills
 *   - the real folder behind every linked skill on those two shelves; when its
 *     path has a `/skills/` part, the whole `skills` folder.
 *
 * DSH accepts only real directories and refuses every sandboxed call while a
 * granted folder is missing, so this list is rebuilt from the disk each time:
 * links are resolved, and anything that is gone is left out.
 * Agent instruction and settings folders (~/.claude, ~/.codex, the rest of
 * ~/.dsh) are never on it.
 */
import fs from 'node:fs'
import os from 'node:os'

const HOME_FOLDERS = ['.gstack', '.impeccable', '.agents', '.dsh/skills']
const SHELVES = ['.dsh/skills', '.agents/skills']
const SENSITIVE_HOME_FOLDERS = [
  '.ssh', '.aws', '.gnupg', '.kube', '.docker',
  '.dsh/dsh-approval-rules', '.dsh/profiles', '.dsh/backups', '.dsh/sessions', '.dsh/storages',
  '.claude', '.codex', '.gemini', '.config'
]

function isSensitiveTarget(home, dir) {
  for (const name of SENSITIVE_HOME_FOLDERS) {
    const blocked = `${home}/${name}`
    if (dir === blocked || dir.startsWith(`${blocked}/`)) return true
  }
  return dir === `${home}/.dsh`
}

/** @returns sorted absolute paths of real directories, none inside another. */
export function skillRoots({ home = os.homedir(), files = fs } = {}) {
  if (typeof home !== 'string' || !home.startsWith('/') || home === '/') return []
  const isRealDir = (dir) => {
    try {
      return files.lstatSync(dir).isDirectory()
    } catch {
      return false
    }
  }
  const roots = new Set()
  for (const name of HOME_FOLDERS) {
    if (isRealDir(`${home}/${name}`)) roots.add(`${home}/${name}`)
  }
  for (const shelf of SHELVES) {
    let names = []
    try {
      names = files.readdirSync(`${home}/${shelf}`)
    } catch {
      // A missing shelf simply has no linked skills.
    }
    for (const name of names) {
      try {
        const link = `${home}/${shelf}/${name}`
        if (!files.lstatSync(link).isSymbolicLink()) continue
        const target = files.realpathSync(link)
        const cut = target.lastIndexOf('/skills/')
        const root = cut > 0 ? target.slice(0, cut + '/skills'.length) : target
        if (root.startsWith(`${home}/`) && !isSensitiveTarget(home, root) && !isSensitiveTarget(home, target) && isRealDir(root)) roots.add(root)
      } catch {
        // A broken link grants nothing.
      }
    }
  }
  const all = [...roots]
  return all.filter((dir) => !all.some((other) => other !== dir && dir.startsWith(`${other}/`))).sort()
}

const READ_ONLY_HOME_FOLDERS = ['.dsh/plugins', '.claude/skills', '.codex/skills']

/**
 * Folders that plugins and skills need to READ (never write) without nagging
 * for approval: all `skillRoots` plus read-only plugin/skill shelves.
 */
export function readOnlySkillRoots({ home = os.homedir(), files = fs } = {}) {
  if (typeof home !== 'string' || !home.startsWith('/') || home === '/') return []
  const isRealDir = (dir) => {
    try {
      return files.lstatSync(dir).isDirectory()
    } catch {
      return false
    }
  }
  const roots = new Set(skillRoots({ home, files }))
  for (const name of READ_ONLY_HOME_FOLDERS) {
    const dir = `${home}/${name}`
    if (isRealDir(dir)) roots.add(dir)
  }
  const pluginDir = `${home}/.dsh/plugins`
  if (isRealDir(pluginDir)) {
    let names = []
    try {
      names = files.readdirSync(pluginDir)
    } catch {
      // Unreadable plugin directory simply adds no linked targets.
    }
    for (const name of names) {
      try {
        const link = `${pluginDir}/${name}`
        if (!files.lstatSync(link).isSymbolicLink()) continue
        const target = files.realpathSync(link)
        if (target.startsWith(`${home}/`) && !isSensitiveTarget(home, target) && isRealDir(target)) roots.add(target)
      } catch {
        // Broken symlink is ignored.
      }
    }
  }
  const all = [...roots]
  return all.filter((dir) => !all.some((other) => other !== dir && dir.startsWith(`${other}/`))).sort()
}

/**
 * Keep each live session's writable grants equal to the folders that exist
 * right now. `register(session, dir)` returns the disposer of one grant.
 * The disk is read at most once per `ttlMs`.
 */
export function createRootSync({ register, list = skillRoots, ttlMs = 15_000, now = Date.now }) {
  const granted = new WeakMap()
  let cached = []
  let readAt = -Infinity

  return function sync(session) {
    if (session === null || typeof session !== 'object') return
    if (now() - readAt >= ttlMs) {
      cached = list()
      readAt = now()
    }
    let mine = granted.get(session)
    if (mine === undefined) {
      mine = new Map()
      granted.set(session, mine)
    }
    for (const [dir, dispose] of mine) {
      if (cached.includes(dir)) continue
      mine.delete(dir)
      try {
        dispose()
      } catch {
        // Already gone with its session.
      }
    }
    for (const dir of cached) {
      if (mine.has(dir)) continue
      try {
        const dispose = register(session, dir)
        if (typeof dispose === 'function') mine.set(dir, dispose)
      } catch {
        // A folder DSH refuses is skipped; the call then runs under the plain sandbox.
      }
    }
  }
}
