import { useEffect, useMemo, useState } from 'react'
import { MotionConfig } from 'motion/react'
import { ArrowRight, Circle, CircleCheck, Download, Pencil, Printer } from 'lucide-react'
import { Link } from '../../app/navigation'
import {
  localDay,
  progress,
  sortLevers,
  type Lever,
  type Rule,
  type Session,
} from '../../domain/session'
import type { NoteId } from '../../domain/protocol'
import type { Messages } from '../../i18n'
import type { VisualCopy } from '../../i18n/messages/visuals'
import { Radar, SprintProgress, YearProgress } from './instruments'
import { LeverEditor, RuleEditor } from './editors'
import { makeSample } from './sample'
import './game.css'

const cards = ['vision', 'antiVision', 'yearGoal', 'monthProject'] as const

export function Game({
  m,
  session,
  isSample = false,
  labels,
  locale,
  editing,
  setEditing,
  printSheet,
  day,
  preview,
  note,
  levers,
  toggle,
  rules,
}: {
  m: Messages
  labels: VisualCopy['game']
  locale: string
  editing: boolean
  setEditing: (editing: boolean) => void
  printSheet: () => void
  session: Session | null
  isSample?: boolean
  day: Date
  preview?: string
  note: (id: NoteId, text: string) => void
  levers: (items: Lever[]) => void
  toggle: (id: string, date: string) => void
  rules: (items: Rule[]) => void
}) {
  const [exporting, setExporting] = useState(false)
  const [exportFailed, setExportFailed] = useState(false)
  const canEdit = editing && !preview
  const today = localDay(day)
  const [selectedDate, setSelectedDate] = useState(today)
  const activeSession = useMemo(
    () => (isSample ? makeSample(m, new Date(`${today}T12:00:00`)) : session),
    [isSample, m, today, session],
  )
  const weekly = Array.from({ length: 7 }, (_, index) => {
    const date = localDay(day, index - 6)
    const entry = date === today ? progress(activeSession, date) : activeSession?.attendance[date]
    return { date, planned: entry?.planned.length ?? 0, complete: entry?.completed.length ?? 0 }
  })
  const activeDate = weekly.some(({ date }) => date === selectedDate) ? selectedDate : today
  const activeProgress = progress(activeSession, activeDate)
  const completed = weekly.reduce((total, entry) => total + entry.complete, 0)
  const planned = weekly.reduce((total, entry) => total + entry.planned, 0)
  const ratio = planned ? Math.round((completed * 100) / planned) : 0

  useEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setEditing(false)
    }
    window.addEventListener('keydown', keydown)
    return () => window.removeEventListener('keydown', keydown)
  }, [setEditing])

  async function poster() {
    setExportFailed(false)
    setExporting(true)
    try {
      const { exportPoster } = await import('../../domain/exports')
      await exportPoster(m, activeSession)
    } catch {
      setExportFailed(true)
    } finally {
      setExporting(false)
    }
  }

  return (
    <MotionConfig reducedMotion="user">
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
            <p className="game-enemy meta desktop-only">
              <span className="signal-dot" />
              <span className="game-enemy-label">{labels.enemy}:</span>
              <span className="game-enemy-value" title={activeSession?.notes.enemy || undefined}>
                {activeSession?.notes.enemy || m.ui.empty}
              </span>
            </p>
            {!preview && (
              <button
                type="button"
                className={`pill small no-print game-compact-tools ${canEdit ? 'pill--signal' : ''}`}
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
          <div className="game-cards">
            {cards.map((id, index) => (
              <section className={`dark-card game-card game-card--${id}`} key={id}>
                <div className="game-card-header">
                  <h2 className="meta">
                    {String(index + 1).padStart(2, '0')} · {m.game.cards[index]}
                  </h2>
                  {index < 2 && <span aria-hidden="true">0{index + 1}</span>}
                </div>
                {canEdit ? (
                  <textarea
                    aria-label={m.game.cards[index]}
                    rows={3}
                    value={activeSession?.notes[id] ?? ''}
                    placeholder={m.protocol.synthesis[id]}
                    maxLength={12000}
                    onChange={(event) => note(id, event.target.value)}
                  />
                ) : (
                  <p>{activeSession?.notes[id] || m.ui.empty}</p>
                )}
                {id === 'vision' &&
                  (canEdit ? (
                    <textarea
                      aria-label={m.protocol.synthesis.identityStatement}
                      rows={1}
                      value={activeSession?.notes.identityStatement ?? ''}
                      maxLength={12000}
                      placeholder={m.protocol.synthesis.identityStatement}
                      onChange={(event) => note('identityStatement', event.target.value)}
                    />
                  ) : (
                    <p className="identity-statement">
                      “{activeSession?.notes.identityStatement || m.ui.empty}”
                    </p>
                  ))}
                {id === 'antiVision' && <p className="anti-floor meta">{labels.floor}</p>}
                {id === 'yearGoal' && <YearProgress labels={labels} date={day} />}
                {id === 'monthProject' && (
                  <div className="sprint-line">
                    <span className="meta">{labels.sprint}</span>
                    <SprintProgress value={ratio} title={labels.sprint} />
                  </div>
                )}
              </section>
            ))}
          </div>
          <section className="dark-card quests">
            <div className="section-line">
              <div className="quests-heading">
                <h2 className="meta">05 · {m.ui.daily}</h2>
                {activeDate !== today && (
                  <span className="quests-date meta">
                    <time dateTime={activeDate}>{activeDate}</time>
                    <button
                      type="button"
                      className="quests-today"
                      onClick={() => setSelectedDate(today)}
                    >
                      {m.ui.today}
                    </button>
                  </span>
                )}
              </div>
              <span className="meta">
                {activeProgress.completed.length}/{activeProgress.planned.length} {m.ui.completed}
              </span>
            </div>
            {canEdit ? (
              <LeverEditor items={activeSession?.levers ?? []} onChange={levers} m={m} />
            ) : activeSession?.levers.some(({ action }) => action.trim()) ? (
              <ul>
                {sortLevers(activeSession.levers.filter(({ action }) => action.trim())).map(
                  ({ id, action, start, end }) => {
                    const complete = activeProgress.completed.includes(id)
                    const Icon = complete ? CircleCheck : Circle
                    return (
                      <li key={id}>
                        <button
                          type="button"
                          className="quest-line"
                          disabled={Boolean(preview)}
                          aria-pressed={complete}
                          onClick={() => toggle(id, activeDate)}
                        >
                          <Icon size={17} />
                          <span className="meta">{[start, end].filter(Boolean).join('–')}</span>
                          <span>{action}</span>
                        </button>
                      </li>
                    )
                  },
                )}
              </ul>
            ) : (
              <p className="subtle">{m.ui.noLevers}</p>
            )}
          </section>
          <div className="game-actions no-print">
            <button type="button" className="pill small game-compact-tools" onClick={printSheet}>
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
          <Radar labels={labels} title={m.ui.radar} ratio={ratio} />
          <section className="dark-card cadence">
            <div className="section-line">
              <h2 className="meta">{m.ui.cadence}</h2>
              <strong>{ratio}%</strong>
            </div>
            <ol>
              {weekly.map(({ date, planned: amount, complete }) => (
                <li key={date}>
                  <button
                    type="button"
                    className="cadence-day"
                    aria-pressed={date === activeDate}
                    aria-label={`${date} · ${complete}/${amount}`}
                    data-today={date === today}
                    onClick={() => setSelectedDate(date)}
                  >
                    <div aria-hidden="true">
                      {[0, 1, 2].map((part) => (
                        <span key={part} data-done={part < complete} data-today={date === today} />
                      ))}
                    </div>
                    <time dateTime={date}>
                      {new Intl.DateTimeFormat(locale, {
                        weekday: 'short',
                      }).format(new Date(`${date}T12:00:00`))}
                    </time>
                  </button>
                </li>
              ))}
            </ol>
          </section>
          <section className="dark-card game-rules">
            <h2 className="meta">06 · {m.ui.constraints}</h2>
            {canEdit ? (
              <RuleEditor items={activeSession?.rules ?? []} onChange={rules} m={m} />
            ) : activeSession?.rules.some(({ text }) => text.trim()) ? (
              <ol>
                {activeSession.rules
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
    </MotionConfig>
  )
}
