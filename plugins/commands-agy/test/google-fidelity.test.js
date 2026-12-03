import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'

import { GOOGLE } from '../prompts.js'

const AGY = process.env.AGY_BINARY ?? join(homedir(), '.antigravity/antigravity/bin/agy')

test('every Google text is byte-for-byte in the installed Antigravity CLI', { skip: !existsSync(AGY) && 'Antigravity CLI not installed' }, () => {
  const binary = readFileSync(AGY)
  for (const [name, text] of Object.entries(GOOGLE)) {
    assert.ok(binary.includes(Buffer.from(text, 'utf8')), `${name} is not Antigravity's wording`)
  }
})
