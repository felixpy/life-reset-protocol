import { Suspense, lazy, useEffect, useState } from 'react'
import { flushSync } from 'react-dom'
import { Download, Pencil } from 'lucide-react'
import { navigate, replaceUrlLocale, useRoute, useUrlLocale, type Route } from './navigation'
import { useSeo } from './seo'
import {
  changeLevers,
  createSession,
  hasEntries,
  localDay,
  removeArchive,
  sortLevers,
  toggleLever,
  writeNote,
  type Session,
} from '../domain/session'
import { prompts, type NoteId } from '../domain/protocol'
import { useWorkspace, updateWorkspace } from '../storage/workspace'
import { useMessages } from '../i18n'
import { getVisuals } from '../i18n/messages/visuals'
import { locales } from '../i18n/locales'
import { Home } from '../features/home/home'
import { Footer, Header, MobileNav } from '../ui/chrome'
import { DataMenu } from '../ui/data-menu'

const Mind = lazy(() => import('../features/mind/mind').then((mod) => ({ default: mod.Mind })))
const Protocol = lazy(() =>
  import('../features/protocol/protocol').then((mod) => ({ default: mod.Protocol })),
)
const Game = lazy(() => import('../features/game/game').then((mod) => ({ default: mod.Game })))

export function App() {
  const { workspace, status } = useWorkspace()
  const { current } = workspace
  const urlLocale = useUrlLocale()
  const locale = urlLocale ?? workspace.locale
  const m = useMessages(locale)
  const visual = getVisuals(locale)
  const route = useRoute()
  useSeo(route, locale, urlLocale, m)
  const [notice, setNotice] = useState<{ message: string; error?: boolean } | null>(null)
  const [day, setDay] = useState(() => new Date())
  const [editingSheet, setEditingSheet] = useState(false)
  const dayKey = localDay(day)
  const resume: Route = { act: 'protocol', phase: current?.cursor.phase ?? 'morning' }
  const isSample = route.act === 'game' && Boolean(route.sample)
  const archiveId = route.act === 'game' ? route.archiveId : undefined
  const archive = archiveId ? workspace.archives.find(({ id }) => id === archiveId) : undefined
  const preview = isSample ? m.ui.demo : archive ? m.ui.archive : undefined
  const sheet = archive ?? current
  const phase = route.act === 'protocol' ? route.phase : null
  const mode =
    route.act === 'home' ? 'hero' : route.act === 'game' || phase === 'evening' ? 'dark' : 'light'

  useEffect(() => {
    const sync = () =>
      setDay((old) => {
        const now = new Date()
        return localDay(now) === localDay(old) ? old : now
      })
    const interval = window.setInterval(sync, 30_000)
    window.addEventListener('focus', sync)
    return () => {
      window.clearInterval(interval)
      window.removeEventListener('focus', sync)
    }
  }, [])

  useEffect(() => {
    if (!phase) return
    updateWorkspace((previous) => {
      if (!previous.current || previous.current.cursor.phase === phase) return previous
      return {
        ...previous,
        current: { ...previous.current, cursor: { ...previous.current.cursor, phase } },
      }
    })
  }, [phase])

  function mutate(update: (session: Session) => Session) {
    updateWorkspace((previous) => {
      const fresh = createSession(dayKey)
      if (phase) fresh.cursor.phase = phase
      return { ...previous, current: update(previous.current ?? fresh) }
    })
  }
  function note(id: NoteId, text: string) {
    setNotice(null)
    mutate((session) => writeNote(session, id, text))
  }

  function setSheetEditing(next: boolean) {
    if (editingSheet && !next && current && current.levers.length > 1) {
      const sorted = sortLevers(current.levers)
      if (sorted.some((item, index) => item.id !== current.levers[index]?.id)) {
        mutate((session) => changeLevers(session, sortLevers(session.levers), dayKey))
      }
    }
    setEditingSheet(next)
  }

  function printSheet() {
    flushSync(() => setSheetEditing(false))
    window.print()
  }

  const dataMenu = (
    <DataMenu
      workspace={workspace}
      session={route.act === 'game' ? sheet : current}
      m={m}
      labels={visual.game}
      reset={() => {
        updateWorkspace((previous) => ({
          ...previous,
          current: null,
          archives: hasEntries(previous.current)
            ? [previous.current, ...previous.archives]
            : previous.archives,
        }))
        setNotice(null)
        navigate({ act: 'protocol', phase: 'morning' })
      }}
      restore={(next) => {
        updateWorkspace(() => next, true)
        navigate({ act: 'protocol', phase: next.current?.cursor.phase ?? 'morning' })
      }}
      showArchive={(session) => navigate({ act: 'game', archiveId: session.id })}
      deleteArchive={(id) => {
        updateWorkspace((previous) => removeArchive(previous, id))
        if (archiveId === id) {
          navigate({ act: 'game' })
        }
      }}
      notify={(message, error) => setNotice({ message, error })}
    />
  )
  const header = (
    <Header
      route={route}
      resume={resume}
      m={m}
      locale={locale}
      setLocale={(selection) => {
        replaceUrlLocale(selection)
        updateWorkspace((previous) => ({ ...previous, locale: selection }))
      }}
      mode={mode}
      extras={dataMenu}
      pageTools={
        route.act === 'game' && (
          <>
            {!preview && (
              <button
                type="button"
                className="pill pill--outline small"
                aria-pressed={editingSheet}
                onClick={() => setSheetEditing(!editingSheet)}
              >
                <Pencil size={14} /> {editingSheet ? m.ui.done : m.ui.edit}
              </button>
            )}
            <button type="button" className="pill small" onClick={printSheet}>
              <Download size={15} /> {m.ui.print}
            </button>
          </>
        )
      }
    />
  )

  return (
    <div className={`app app--${mode}`} data-act={route.act} data-phase={phase ?? undefined}>
      {header}
      {(status !== 'ready' || notice) && (
        <p
          className="notice no-print"
          role={status !== 'ready' || notice?.error ? 'alert' : 'status'}
        >
          {status === 'invalid'
            ? m.ui.invalidStorage
            : status === 'writeFailed'
              ? m.ui.storageError
              : notice?.message}
        </p>
      )}
      {route.act === 'home' && (
        <Home
          m={m}
          resume={resume}
          answered={prompts.filter((id) => current?.notes[id]?.trim()).length}
        />
      )}
      {route.act !== 'home' && (
        <Suspense fallback={<main id="content" className="route-fallback" aria-busy="true" />}>
          {route.act === 'mind' && (
            <Mind
              chapter={route.chapter}
              m={m}
              visual={visual}
              current={current}
              note={note}
              select={(egoStage) => mutate((session) => ({ ...session, egoStage }))}
              resume={resume}
            />
          )}
          {route.act === 'protocol' && (
            <Protocol
              phase={route.phase}
              m={m}
              current={current}
              note={note}
              selectPrompt={(prompt) =>
                mutate((session) => ({ ...session, cursor: { phase: 'morning', prompt } }))
              }
              updateLevers={(items) => mutate((session) => changeLevers(session, items, dayKey))}
              compile={() => {
                if (current?.notes.q13 && !current.notes.identityStatement)
                  note('identityStatement', current.notes.q13)
                navigate({ act: 'game' })
              }}
            />
          )}
          {route.act === 'game' && (
            <Game
              key={isSample ? 'sample' : (archive?.id ?? 'active')}
              m={m}
              labels={visual.game}
              locale={locales[locale].tag}
              editing={editingSheet}
              setEditing={setSheetEditing}
              printSheet={printSheet}
              session={sheet}
              isSample={isSample}
              day={day}
              preview={preview}
              note={note}
              levers={(items) => mutate((session) => changeLevers(session, items, dayKey))}
              rules={(rules) => mutate((session) => ({ ...session, rules }))}
              toggle={(id, date) => mutate((session) => toggleLever(session, id, date))}
            />
          )}
        </Suspense>
      )}
      <Footer m={m} full={route.act === 'home'} />
      <MobileNav route={route} resume={resume} m={m} />
    </div>
  )
}
