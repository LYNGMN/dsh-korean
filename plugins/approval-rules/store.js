/**
 * Where approval rules are kept: $DSH_HOME/dsh-approval-rules/rules.json.
 * The folder is owner-only (0700) and the file is written owner-only (0600)
 * through a temporary file, so a crash never leaves half a file.
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { normalizeRules } from './core.js'

export function rulesFile(env = process.env) {
  const home = env.DSH_HOME && env.DSH_HOME.length > 0 ? env.DSH_HOME : path.join(os.homedir(), '.dsh')
  return path.join(home, 'dsh-approval-rules', 'rules.json')
}

/** Read the stored state; a missing or broken file is an empty state. */
export function loadState(file) {
  try {
    const raw = JSON.parse(fs.readFileSync(file, 'utf8'))
    return { paused: raw?.paused === true, rules: normalizeRules(raw?.rules) }
  } catch {
    return { paused: false, rules: [] }
  }
}

export function saveState(file, state) {
  fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 })
  const tmp = `${file}.${process.pid}.tmp`
  const body = { version: 1, paused: state.paused === true, rules: normalizeRules(state.rules) }
  fs.writeFileSync(tmp, `${JSON.stringify(body, null, 2)}\n`, { mode: 0o600 })
  fs.renameSync(tmp, file)
}
