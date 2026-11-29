import { useEffect, useState } from 'react'
import { ArrowRight, Circle, CircleCheck, Download, Pencil, Printer } from 'lucide-react'
import { Link } from '../../app/navigation'
import { localDay, progress, type Lever, type Rule, type Session } from '../../domain/session'
import { exportPoster } from '../../domain/exports'
import type { NoteId } from '../../domain/protocol'
import type { Messages } from '../../i18n'
import { LeverEditor, RuleEditor } from './editors'

const cards = ['vision', 'antiVision', 'yearGoal', 'monthProject'] as const

export function Game({
  m,
  session,
  day,
  preview,
  note,
  levers,
  toggle,
  rules,
}: {
  m: Messages
  session: Session | null
  day: Date
  preview?: string
  note: (id: NoteId, text: string) => void
  levers: (items: Lever[]) => void
  toggle: (id: string) => void
  rules: (items: Rule[]) => void
}) {
  const [editing, setEditing] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [exportFailed, setExportFailed] = useState(false)
  const canEdit = editing && !preview
  const today = localDay(day)
  const weekly = Array.from({ length: 7 }, (_, index) => {
    const date = localDay(day, index - 6)
    const entry = date === today ? progress(session, date) : session?.attendance[date]
    return { date, planned: entry?.planned.length ?? 0, complete: entry?.completed.length ?? 0 }
  })
  const todayProgress = progress(session, today)
  const completed = weekly.reduce((total, entry) => total + entry.complete, 0)
  const planned = weekly.reduce((total, entry) => total + entry.planned, 0)
  const ratio = planned ? Math.round((completed * 100) / planned) : 0

  useEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setEditing(false)
    }
    window.addEventListener('keydown', keydown)
    return () => window.removeEventListener('keydown', keydown)
  }, [])

  async function poster() {
    setExportFailed(false)
    setExporting(true)
    try {
      await exportPoster(m, session)
    } catch {
      setExportFailed(true)
    } finally {
      setExporting(false)
    }
  }

  return (
    <main id="content" className="game-layout shell" tabIndex={-1}>
      <div className="game-main">
        <div className="game-heading">
          <div>
            <p className="eyebrow">{m.ui.panel}</p>
            <h1>
              <span className="desktop-only">{m.game.title}</span>
              <span className="mobile-only">{m.game.mobileTitle}</span>
            </h1>
          </div>
          {!preview && (
            <button
              type="button"
              className={`pill small no-print ${canEdit ? 'pill--signal' : ''}`}
              aria-pressed={canEdit}
              onClick={() => setEditing(!editing)}
            >
              <Pencil size={14} /> {canEdit ? m.ui.done : m.ui.edit}
            </button>
          )}
        </div>
        {preview && (
          <div className="preview-note no-print">
            <span className="meta">{preview}</span>
            <Link to={{ act: 'game' }}>
              {m.ui.mySheet} <ArrowRight size={14} />
            </Link>
          </div>
        )}
        {session?.notes.enemy && (
          <div className="game-enemy">
            <p>{session.notes.enemy}</p>
          </div>
        )}
        <div className="game-cards">
          {cards.map((id, index) => (
            <section className={`dark-card game-card game-card--${id}`} key={id}>
              <h2 className="meta">
                {String(index + 1).padStart(2, '0')} · {m.game.cards[index]}
              </h2>
              {canEdit ? (
                <textarea
                  aria-label={m.game.cards[index]}
                  rows={3}
                  value={session?.notes[id] ?? ''}
                  placeholder={m.protocol.synthesis[id]}
                  maxLength={12000}
                  onChange={(event) => note(id, event.target.value)}
                />
              ) : (
                <p>{session?.notes[id] || m.ui.empty}</p>
              )}
              {id === 'vision' &&
                (canEdit ? (
                  <textarea
                    aria-label={m.protocol.synthesis.identityStatement}
                    rows={1}
                    value={session?.notes.identityStatement ?? ''}
                    maxLength={12000}
                    placeholder={m.protocol.synthesis.identityStatement}
                    onChange={(event) => note('identityStatement', event.target.value)}
                  />
                ) : (
                  session?.notes.identityStatement && (
                    <p className="identity-statement">{session.notes.identityStatement}</p>
                  )
                ))}
            </section>
          ))}
        </div>
        <section className="dark-card quests">
          <div className="section-line">
            <h2 className="meta">05 · {m.ui.daily}</h2>
            <span className="meta">
              {todayProgress.completed.length}/{todayProgress.planned.length} {m.ui.completed}
            </span>
          </div>
          {canEdit ? (
            <LeverEditor items={session?.levers ?? []} onChange={levers} m={m} />
          ) : session?.levers.some(({ action }) => action.trim()) ? (
            <ul>
              {session.levers
                .filter(({ action }) => action.trim())
                .map(({ id, action, start, end }) => {
                  const complete = todayProgress.completed.includes(id)
                  const Icon = complete ? CircleCheck : Circle
                  return (
                    <li key={id}>
                      <button
                        type="button"
                        className="quest-line"
                        disabled={Boolean(preview)}
                        aria-pressed={complete}
                        onClick={() => toggle(id)}
                      >
                        <Icon size={17} />
                        <span className="meta">{[start, end].filter(Boolean).join('–')}</span>
                        <span>{action}</span>
                      </button>
                    </li>
                  )
                })}
            </ul>
          ) : (
            <p className="subtle">{m.ui.noLevers}</p>
          )}
        </section>
        <div className="game-actions no-print">
          <button type="button" className="pill small" onClick={() => window.print()}>
            <Printer size={15} /> {m.ui.print}
          </button>
          <button
            type="button"
            className="pill pill--outline small"
            disabled={exporting}
            onClick={() => void poster()}
          >
            <Download size={15} /> {m.ui.poster}
          </button>
        </div>
        {exportFailed && (
          <p role="alert" className="subtle">
            {m.ui.storageError}
          </p>
        )}
      </div>
      <aside className="game-aside">
        <section className="dark-card radar">
          <div className="section-line">
            <h2 className="meta">{m.ui.radar}</h2>
            <span className="eyebrow">{ratio}%</span>
          </div>
          <div className="radar-graphic" aria-hidden="true">
            <svg viewBox="0 0 300 250" aria-hidden="true">
              {[98, 76, 54].map((radius) => (
                <circle key={radius} cx="150" cy="125" r={radius} className="radar-ring" />
              ))}
              <circle
                cx="150"
                cy="125"
                r="98"
                pathLength="100"
                strokeDasharray={`${ratio} 100`}
                className="radar-progress"
              />
              <circle cx="150" cy="125" r="34" className="radar-core" />
              <text x="150" y="119" textAnchor="middle">
                {m.ui.daily}
              </text>
              <text x="150" y="139" textAnchor="middle">
                {todayProgress.completed.length}/{todayProgress.planned.length}
              </text>
            </svg>
          </div>
        </section>
        <section className="dark-card cadence">
          <div className="section-line">
            <h2 className="meta">{m.ui.cadence}</h2>
            <strong>{ratio}%</strong>
          </div>
          <ol>
            {weekly.map(({ date, planned: amount, complete }) => (
              <li key={date} aria-label={`${date} · ${complete}/${amount}`}>
                <div aria-hidden="true">
                  {[0, 1, 2].map((part) => (
                    <span key={part} data-done={part < complete} data-today={date === today} />
                  ))}
                </div>
                <time dateTime={date}>
                  {new Intl.DateTimeFormat(document.documentElement.lang, {
                    weekday: 'short',
                  }).format(new Date(`${date}T12:00:00`))}
                </time>
              </li>
            ))}
          </ol>
        </section>
        <section className="dark-card game-rules">
          <h2 className="meta">06 · {m.ui.constraints}</h2>
          {canEdit ? (
            <RuleEditor items={session?.rules ?? []} onChange={rules} m={m} />
          ) : session?.rules.some(({ text }) => text.trim()) ? (
            <ol>
              {session.rules
                .filter(({ text }) => text.trim())
                .map(({ id, text }, index) => (
                  <li key={id}>
                    <span className="eyebrow">{String(index + 1).padStart(2, '0')}</span>
                    {text}
                  </li>
                ))}
            </ol>
          ) : (
            <p className="subtle">{m.ui.noRules}</p>
          )}
        </section>
      </aside>
    </main>
  )
}
