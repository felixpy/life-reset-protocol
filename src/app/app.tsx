import { useEffect, useMemo, useState } from 'react'
import { navigate, useRoute, type Route } from './navigation'
import {
  changeLevers,
  createSession,
  hasEntries,
  localDay,
  toggleLever,
  writeNote,
  type Session,
} from '../domain/session'
import { prompts, type NoteId } from '../domain/protocol'
import { useWorkspace, updateWorkspace } from '../storage/workspace'
import { useMessages } from '../i18n'
import { Home } from '../features/home/home'
import { Mind } from '../features/mind/mind'
import { Protocol } from '../features/protocol/protocol'
import { Game } from '../features/game/game'
import { makeSample } from '../features/game/sample'
import { Footer, Header, MobileNav } from '../ui/chrome'
import { DataMenu } from '../ui/data-menu'

export function App() {
  const { workspace, status } = useWorkspace()
  const { locale, current } = workspace
  const m = useMessages(locale)
  const route = useRoute()
  const [notice, setNotice] = useState<{ message: string; error?: boolean } | null>(null)
  const [day, setDay] = useState(() => new Date())
  const dayKey = localDay(day)
  const resume: Route = { act: 'protocol', phase: current?.cursor.phase ?? 'morning' }
  const sample = useMemo(() => makeSample(m, new Date(`${dayKey}T12:00:00`)), [m, dayKey])
  const isSample = route.act === 'game' && route.sample
  const archiveId = route.act === 'game' ? route.archiveId : undefined
  const archive = archiveId ? workspace.archives.find(({ id }) => id === archiveId) : undefined
  const preview = isSample ? m.ui.demo : archive ? m.ui.archive : undefined
  const sheet = isSample ? sample : (archive ?? current)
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

  const dataMenu = (
    <DataMenu
      workspace={workspace}
      session={route.act === 'game' ? sheet : current}
      m={m}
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
      notify={(message, error) => setNotice({ message, error })}
    />
  )
  const header = (
    <Header
      route={route}
      resume={resume}
      m={m}
      locale={locale}
      setLocale={(selection) => updateWorkspace((previous) => ({ ...previous, locale: selection }))}
      mode={mode}
      extras={route.act === 'protocol' || route.act === 'game' ? dataMenu : undefined}
    />
  )

  return (
    <div className={`app app--${mode}`} data-act={route.act} data-phase={phase ?? undefined}>
      {route.act !== 'home' && header}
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
          header={header}
        />
      )}
      {route.act === 'mind' && (
        <Mind
          chapter={route.chapter}
          m={m}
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
          session={sheet}
          day={day}
          preview={preview}
          note={note}
          levers={(items) => mutate((session) => changeLevers(session, items, dayKey))}
          rules={(rules) => mutate((session) => ({ ...session, rules }))}
          toggle={(id) => mutate((session) => toggleLever(session, id, dayKey))}
        />
      )}
      {(route.act === 'home' ||
        route.act === 'mind' ||
        route.act === 'game' ||
        phase !== 'morning') && <Footer m={m} full={route.act === 'home'} />}
      <MobileNav route={route} resume={resume} m={m} />
    </div>
  )
}
