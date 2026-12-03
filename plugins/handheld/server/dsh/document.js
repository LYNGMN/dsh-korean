import path from 'node:path'
import { realpath } from 'node:fs/promises'
import { DshError } from './errors.js'

const MAX_BYTES = 512 * 1024

function documentError(code, status) {
  return Object.assign(new DshError('document/' + code, '문서를 열 수 없습니다'), { status })
}

function inside(root, target) {
  if (!path.isAbsolute(target)) return false
  const relative = path.relative(root, target)
  return relative !== '' && relative !== '..' && !relative.startsWith('..' + path.sep) && !path.isAbsolute(relative)
}

export async function readDocument(client, sessionId, cwd, requested, workingDirectory) {
  if (!requested) throw documentError('invalid', 400)
  if (!cwd || !path.isAbsolute(cwd)) throw documentError('outside', 403)
  try {
    const root = await realpath(cwd)
    const base = workingDirectory && path.isAbsolute(workingDirectory) ? workingDirectory : cwd
    const target = path.resolve(base, requested)
    if (!inside(root, target) && !inside(cwd, target)) throw documentError('outside', 403)
    const canonical = await realpath(target)
    if (!inside(root, canonical) || !/\.(?:md|markdown)$/i.test(canonical)) throw documentError('outside', 403)

    const args = { workspaceFileScopeId: sessionId, path: canonical }
    const stat = await client.rpc('workspaceFiles/stat', args)
    if (stat.absolutePath !== canonical) throw documentError('outside', 403)
    if (stat.bytes > MAX_BYTES) throw documentError('large', 413)

    const pages = []
    let bytes = 0
    let offset = 1
    for (;;) {
      const page = await client.rpc('workspaceFiles/read', { ...args, range: { offset } })
      if (page.absolutePath !== canonical) throw documentError('outside', 403)
      if (page.version !== stat.version || page.offset !== offset || typeof page.text !== 'string') throw documentError('changed', 409)
      bytes += Buffer.byteLength(page.text) + (pages.length ? 1 : 0)
      if (bytes > MAX_BYTES) throw documentError('large', 413)
      pages.push(page.text)
      if (page.eof === true) return { text: pages.join('\n') }
      if (!Number.isSafeInteger(page.lines) || page.lines < 1) throw documentError('changed', 409)
      offset += page.lines
    }
  } catch (error) {
    if (error.code === 'ENOENT' || error.code === 'ENOTDIR' || error.code === 'workspace-file/not-found') throw documentError('missing', 404)
    if (error.code === 'workspace-file/too-large') throw documentError('large', 413)
    throw error
  }
}
