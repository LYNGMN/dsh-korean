/** Convert a Markdown document link to a path in the current DSH session's namespace. */
export function documentLink(href, sessionId) {
  if (typeof href !== 'string' || href.length > 4096 || href.startsWith('//')) return null
  let raw = href.split('#', 1)[0]
  if (raw.startsWith('dsh-resource://file/')) {
    const address = /^dsh-resource:\/\/file\/(absolute|session\/([^/]+))\/(.+)$/.exec(raw)
    if (!address) return null
    const subagent = /^sub~([^~]+)~([^~]+)~(?:one-shot|continuable|unknown)$/.exec(sessionId)
    const scopes = subagent ? subagent.slice(1) : [sessionId]
    if (address[2] && !scopes.some((scope) => address[2] === encodeURIComponent(scope))) return null
    raw = address[3]
    if (address[1] === 'absolute' && !raw.startsWith('/') && !/^%2f/i.test(raw)) raw = '/' + raw
  } else if (raw.startsWith('file:///')) {
    raw = raw.slice('file://'.length)
  } else if (/^[a-z][a-z0-9+.-]*:/i.test(raw)) {
    return null
  }

  let path
  try { path = decodeURIComponent(raw) } catch { return null }
  return !/[\\\u0000-\u001f\u007f]/.test(path) && /\.(?:md|markdown)$/i.test(path) ? path : null
}
