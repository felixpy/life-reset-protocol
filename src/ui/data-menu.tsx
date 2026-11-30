import { Suspense, lazy, useRef, useState } from 'react'
import { Archive, Ellipsis, FileDown, FileUp, Sparkles, Trash2 } from 'lucide-react'
import { Link } from '../app/navigation'
import { parseWorkspace, type Session, type Workspace } from '../domain/session'
import type { Messages } from '../i18n'
import type { VisualCopy } from '../i18n/messages/visuals'

const loadDialog = () => import('./dialog')
const Sheet = lazy(() => loadDialog().then((mod) => ({ default: mod.Sheet })))
const ConfirmDialog = lazy(() => loadDialog().then((mod) => ({ default: mod.ConfirmDialog })))

type PendingAction =
  | { kind: 'reset' }
  | { kind: 'restore'; next: Workspace }
  | { kind: 'deleteArchive'; session: Session }
  | null

export function DataMenu({
  workspace,
  session,
  m,
  labels,
  reset,
  restore,
  showArchive,
  deleteArchive,
  notify,
}: {
  workspace: Workspace
  session: Session | null
  m: Messages
  labels: VisualCopy['game']
  reset: () => void
  restore: (value: Workspace) => void
  showArchive: (session: Session) => void
  deleteArchive: (id: string) => void
  notify: (message: string, error?: boolean) => void
}) {
  const [open, setOpen] = useState(false)
  const [pending, setPending] = useState<PendingAction>(null)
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
    setPending({ kind: 'restore', next })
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
        aria-haspopup="dialog"
        aria-label={m.ui.data}
        onPointerEnter={() => void loadDialog()}
        onFocus={() => void loadDialog()}
        onClick={() => setOpen(true)}
      >
        <Ellipsis size={19} />
      </button>
      {open && (
        <Suspense fallback={null}>
          <Sheet
            open={open}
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
                  setOpen(false)
                  void import('../domain/exports').then(({ exportMarkdown }) =>
                    exportMarkdown(m, session),
                  )
                }}
              >
                <FileDown size={17} /> {labels.markdown}
              </button>
              <button
                type="button"
                aria-label={m.ui.backup}
                onClick={() => {
                  setOpen(false)
                  void import('../domain/exports').then(({ exportWorkspace }) =>
                    exportWorkspace(workspace),
                  )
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
                  if (!workspace.current) {
                    reset()
                  } else {
                    setPending({ kind: 'reset' })
                  }
                }}
              >
                <Trash2 size={17} /> {labels.reset}
              </button>
            </div>
            {workspace.archives.length > 0 && (
              <div className="archives">
                <h2 className="meta">
                  <Archive size={17} />
                  {m.ui.archive}
                </h2>
                {workspace.archives.map((entry) => (
                  <div className="archive-item" key={entry.id}>
                    <button
                      type="button"
                      className="archive-open"
                      onClick={() => {
                        setOpen(false)
                        showArchive(entry)
                      }}
                    >
                      <time dateTime={entry.startedOn}>{entry.startedOn}</time>
                      <span>{entry.notes.vision || entry.notes.yearGoal || m.ui.gameSheet}</span>
                    </button>
                    <button
                      type="button"
                      className="archive-delete"
                      aria-label={`${m.ui.deleteArchive}: ${entry.startedOn}`}
                      onClick={() => {
                        setOpen(false)
                        setPending({ kind: 'deleteArchive', session: entry })
                      }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Sheet>
        </Suspense>
      )}
      {pending && (
        <Suspense fallback={null}>
          <ConfirmDialog
            open={Boolean(pending)}
            title={
              pending.kind === 'reset'
                ? m.ui.newSession
                : pending.kind === 'deleteArchive'
                  ? m.ui.deleteArchive
                  : m.ui.restore
            }
            description={
              pending.kind === 'reset'
                ? m.ui.resetConfirm
                : pending.kind === 'deleteArchive'
                  ? m.ui.deleteArchiveConfirm
                  : m.ui.restoreConfirm
            }
            cancelLabel={m.ui.cancel}
            confirmLabel={m.ui.confirm}
            destructive={pending.kind === 'reset' || pending.kind === 'deleteArchive'}
            onCancel={() => setPending(null)}
            onConfirm={() => {
              const action = pending
              setPending(null)
              if (action.kind === 'reset') {
                reset()
              } else if (action.kind === 'deleteArchive') {
                deleteArchive(action.session.id)
              } else {
                restore(action.next)
                notify(m.ui.importSuccess)
              }
            }}
          />
        </Suspense>
      )}
    </>
  )
}
