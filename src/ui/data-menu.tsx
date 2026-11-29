import { useRef, useState } from 'react'
import { Archive, Ellipsis, FileDown, FileUp, Sparkles, Trash2 } from 'lucide-react'
import { Link } from '../app/navigation'
import { exportMarkdown, exportWorkspace } from '../domain/exports'
import { parseWorkspace, type Session, type Workspace } from '../domain/session'
import type { Messages } from '../i18n'
import type { VisualCopy } from '../i18n/messages/visuals'
import { Sheet } from './dialog'

export function DataMenu({
  workspace,
  session,
  m,
  labels,
  reset,
  restore,
  showArchive,
  notify,
}: {
  workspace: Workspace
  session: Session | null
  m: Messages
  labels: VisualCopy['game']
  reset: () => void
  restore: (value: Workspace) => void
  showArchive: (session: Session) => void
  notify: (message: string, error?: boolean) => void
}) {
  const [open, setOpen] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  async function importFile(file: File) {
    let next: Workspace
    try {
      if (file.size > 12_000_000) throw new Error('Backup too large')
      next = parseWorkspace(await file.text())
    } catch {
      notify(m.ui.importError, true)
      return
    }
    if (window.confirm(m.ui.restoreConfirm)) {
      restore(next)
      notify(m.ui.importSuccess)
    }
  }

  return (
    <>
      <input
        hidden
        type="file"
        accept="application/json,.json"
        ref={input}
        onChange={(event) => {
          const file = event.target.files?.[0]
          event.target.value = ''
          if (file) void importFile(file)
        }}
      />
      <button
        className="icon-button data-trigger"
        type="button"
        aria-expanded={open}
        aria-label={m.ui.data}
        onClick={() => setOpen(true)}
      >
        <Ellipsis size={19} />
      </button>
      {open && (
        <Sheet
          title={labels.data}
          badge={labels.local}
          closeLabel={m.ui.close}
          onClose={() => setOpen(false)}
        >
          <div className="data-actions">
            <button
              type="button"
              aria-label={m.ui.markdown}
              onClick={() => {
                exportMarkdown(m, session)
                setOpen(false)
              }}
            >
              <FileDown size={17} /> {labels.markdown}
            </button>
            <button
              type="button"
              aria-label={m.ui.backup}
              onClick={() => {
                exportWorkspace(workspace)
                setOpen(false)
              }}
            >
              <FileDown size={17} /> {labels.backup}
            </button>
            <button
              type="button"
              aria-label={m.ui.restore}
              onClick={() => {
                input.current?.click()
                setOpen(false)
              }}
            >
              <FileUp size={17} /> {labels.restore}
            </button>
            <Link to={{ act: 'game', sample: true }} onClick={() => setOpen(false)}>
              <Sparkles size={17} /> {labels.sample}
            </Link>
            <button
              type="button"
              className="data-reset"
              aria-label={m.ui.newSession}
              onClick={() => {
                setOpen(false)
                if (!workspace.current || window.confirm(m.ui.resetConfirm)) reset()
              }}
            >
              <Trash2 size={17} /> {labels.reset}
            </button>
          </div>
          {workspace.archives.length > 0 && (
            <div className="archives">
              <h2 className="meta">
                <Archive size={16} />
                {m.ui.archive}
              </h2>
              {workspace.archives.map((entry) => (
                <button
                  type="button"
                  key={entry.id}
                  onClick={() => {
                    setOpen(false)
                    showArchive(entry)
                  }}
                >
                  <time dateTime={entry.startedOn}>{entry.startedOn}</time>
                  <span>{entry.notes.vision || entry.notes.yearGoal || m.ui.gameSheet}</span>
                </button>
              ))}
            </div>
          )}
        </Sheet>
      )}
    </>
  )
}
