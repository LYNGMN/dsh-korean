import { baseName } from '../lib/util.js'

export function WorkspaceLabel({ workspace, cwd }) {
  const folder = baseName(workspace?.path || cwd)
  const title = workspace?.title
  return (
    <span class="workspace-label" title={[title, folder].filter(Boolean).join(' · ')}>
      {title ? <span class="one-line" title={title}>{title}</span> : null}
      {title && folder ? <span class="workspace-separator" aria-hidden="true">·</span> : null}
      {folder ? <span class="one-line" title={folder}>{folder}</span> : null}
    </span>
  )
}
