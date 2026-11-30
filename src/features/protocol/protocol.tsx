import { useState, type ReactNode } from 'react'
import { MotionConfig, motion, useReducedMotion } from 'motion/react'
import { ArrowLeft, ArrowRight, CalendarPlus, Circle, CircleCheck, Layers } from 'lucide-react'
import { Link, navigate } from '../../app/navigation'
import {
  chapters,
  interrupts,
  phases,
  promptGroup,
  prompts,
  walks,
  type NoteId,
  type Phase,
  type PromptId,
} from '../../domain/protocol'
import type { Lever, Session } from '../../domain/session'
import type { Messages } from '../../i18n'
import { LeverEditor } from '../game/editors'
import { Sheet } from '../../ui/dialog'
import './protocol.css'

type Props = {
  phase: Phase
  m: Messages
  current: Session | null
  note: (id: NoteId, value: string) => void
  selectPrompt: (id: PromptId) => void
  updateLevers: (items: Lever[]) => void
  compile: () => void
}

function CalendarExport({ m, times = false }: { m: Messages; times?: boolean }) {
  const [offset, setOffset] = useState<0 | 1>(0)
  return (
    <div className="calendar-export">
      <div className="date-buttons">
        {([m.ui.today, m.ui.tomorrow] as const).map((text, index) => (
          <button
            type="button"
            key={text}
            aria-pressed={offset === index}
            onClick={() => setOffset(index === 0 ? 0 : 1)}
          >
            {text}
          </button>
        ))}
      </div>
      {times && (
        <ol className="interrupt-list">
          {interrupts.map(({ id, time }, index) => (
            <li key={id}>
              <time>{time}</time>
              <span>{m.protocol.interrupts[index]}</span>
            </li>
          ))}
        </ol>
      )}
      <button
        type="button"
        className="pill pill--ink small"
        onClick={() =>
          void import('../../domain/exports').then(({ exportCalendar }) =>
            exportCalendar(m.protocol.interrupts, offset),
          )
        }
      >
        <CalendarPlus size={16} />
        {m.ui.reminders}
      </button>
    </div>
  )
}

function Notes({
  ids,
  current,
  m,
}: {
  ids: readonly NoteId[]
  current: Session | null
  m: Messages
}) {
  const entries = ids.filter((id) => current?.notes[id]?.trim())
  if (!entries.length) return <p className="subtle">{m.ui.emptyNote}</p>
  return (
    <ul className="note-list">
      {entries.map((id) => (
        <li key={id}>
          <span className="meta">
            {chapters.includes(id as (typeof chapters)[number])
              ? m.mind.chapters[chapters.indexOf(id as (typeof chapters)[number])].tab
              : id}
          </span>
          <p>{current?.notes[id]}</p>
        </li>
      ))}
    </ul>
  )
}

function PromptMap({
  index,
  m,
  current,
  selectPrompt,
}: Pick<Props, 'm' | 'current' | 'selectPrompt'> & { index: number }) {
  return (
    <div className="prompt-map" aria-label={m.ui.morningMap}>
      {prompts.map((prompt, position) => (
        <button
          key={prompt}
          type="button"
          aria-current={index === position ? 'step' : undefined}
          aria-label={`${m.ui.selectPrompt} ${position + 1}: ${m.protocol.prompts[position][0]}`}
          data-answered={Boolean(current?.notes[prompt]?.trim())}
          onClick={() => selectPrompt(prompt)}
        />
      ))}
    </div>
  )
}

function Morning({ m, current, note, selectPrompt }: Props) {
  const [example, setExample] = useState<PromptId | null>(null)
  const [rail, setRail] = useState(false)
  const id = current?.cursor.prompt ?? prompts[0]
  const index = prompts.indexOf(id)
  const [question, hint, sample] = m.protocol.prompts[index]
  const next = prompts[index + 1]
  const previous = prompts[index - 1]
  const map = (
    <PromptMap
      index={index}
      m={m}
      current={current}
      selectPrompt={(prompt) => {
        selectPrompt(prompt)
        setRail(false)
      }}
    />
  )
  const sidebar = (
    <>
      <div className="section-line meta">
        <span>
          {m.ui.morningMap} · {String(index + 1).padStart(2, '0')}/14
        </span>
        <span>{m.protocol.groups[promptGroup(index)]}</span>
      </div>
      {map}
      {chapters.some((chapter) => current?.notes[chapter]?.trim()) && (
        <section>
          <h2 className="meta">{m.ui.fieldNotes}</h2>
          <Notes ids={chapters} current={current} m={m} />
        </section>
      )}
      <section>
        <h2 className="meta">{m.ui.signals}</h2>
        <Notes ids={['q1', 'q3', 'q9', 'q13']} current={current} m={m} />
      </section>
      <section>
        <h2 className="meta">{m.protocol.phases[1]}</h2>
        <CalendarExport m={m} times />
      </section>
    </>
  )
  return (
    <div className="protocol-grid">
      <article className="protocol-main morning-writing">
        <div className="writing-top">
          <div className="section-line">
            <p className="eyebrow">
              {m.ui.selectPrompt} {String(index + 1).padStart(2, '0')} / 14 ·{' '}
              {m.protocol.groups[promptGroup(index)]}
            </p>
            <button className="pill small mobile-only" type="button" onClick={() => setRail(true)}>
              <Layers size={13} /> {m.ui.notesCalendar}
            </button>
            <button
              className="quiet-link desktop-only"
              type="button"
              aria-expanded={example === id}
              onClick={() => setExample(example === id ? null : id)}
            >
              {example === id ? m.ui.hideExample : m.ui.example} ↗
            </button>
          </div>
          <div className="mobile-only">{map}</div>
          <h1 id="writing-prompt">{question}</h1>
          <p className="prompt-hint">{hint}</p>
          <button
            className="quiet-link mobile-only"
            type="button"
            aria-expanded={example === id}
            onClick={() => setExample(example === id ? null : id)}
          >
            {example === id ? m.ui.hideExample : m.ui.example} ↗
          </button>
          {example === id && <blockquote>{sample}</blockquote>}
        </div>
        <div className="work-field">
          <textarea
            key={id}
            className="work-text"
            aria-labelledby="writing-prompt"
            maxLength={12000}
            placeholder={m.ui.write}
            value={current?.notes[id] ?? ''}
            onChange={(event) => note(id, event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
                event.preventDefault()
                if (next) selectPrompt(next)
                else navigate({ act: 'protocol', phase: 'daytime' })
              }
            }}
          />
        </div>
        <div className="sequence-nav">
          {previous ? (
            <button
              className="quiet-link"
              type="button"
              title={m.ui.previous}
              onClick={() => selectPrompt(previous)}
            >
              <ArrowLeft size={14} />
              <span className="sequence-label">{m.ui.previous}</span>
            </button>
          ) : (
            <Link
              className="quiet-link"
              to={{ act: 'mind', chapter: 'feedback' }}
              title={m.ui.mind}
            >
              <ArrowLeft size={14} />
              <span className="sequence-label">{m.ui.mind}</span>
            </Link>
          )}
          {next ? (
            <button type="button" className="pill pill--ink" onClick={() => selectPrompt(next)}>
              {m.ui.next}
              <ArrowRight size={15} />
            </button>
          ) : (
            <Link className="pill pill--ink" to={{ act: 'protocol', phase: 'daytime' }}>
              {m.protocol.short[1]}
              <ArrowRight size={15} />
            </Link>
          )}
        </div>
      </article>
      <aside className="protocol-rail desktop-only">{sidebar}</aside>
      {rail && (
        <Sheet
          title={m.ui.notesCalendar}
          closeLabel={m.ui.close}
          onClose={() => setRail(false)}
          variant="notes"
        >
          <div className="notes-sheet">{sidebar}</div>
        </Sheet>
      )}
    </div>
  )
}

function Daytime({ m, current, note }: Props) {
  const reduced = useReducedMotion()
  const [showWalks, setShowWalks] = useState(false)
  const logged = interrupts.filter(({ id }) => current?.notes[id]?.trim()).length
  const nextInterrupt = interrupts.find(({ id }) => !current?.notes[id]?.trim())?.id
  const walkContent = (
    <>
      <p className="subtle">{m.ui.walkLead}</p>
      {walks.map((id, index) => (
        <label className="walk-card" key={id}>
          <span className="meta">0{index + 1}</span>
          <strong>{m.protocol.walkPrompts[index]}</strong>
          <textarea
            rows={2}
            maxLength={12000}
            value={current?.notes[id] ?? ''}
            placeholder={m.ui.log}
            onChange={(event) => note(id, event.target.value)}
          />
        </label>
      ))}
    </>
  )
  return (
    <div className="protocol-grid">
      <article className="protocol-main">
        <div className="section-line day-header">
          <div>
            <p className="eyebrow">02 · {m.protocol.phases[1]}</p>
            <h1>{m.protocol.dayTitle}</h1>
          </div>
          <CalendarExport m={m} />
        </div>
        <div className="theater timeline">
          <div className="section-line meta">
            <span>{m.protocol.phases[1]}</span>
            <span>
              {logged}/6 {m.ui.logged}
            </span>
          </div>
          <ol>
            <li aria-hidden="true" className="timeline-track">
              <motion.span
                initial={false}
                animate={{ width: `${(logged / interrupts.length) * 100}%` }}
                transition={{ duration: reduced ? 0 : 0.45 }}
              />
            </li>
            {interrupts.map(({ id, time }, index) => (
              <li
                key={id}
                data-logged={Boolean(current?.notes[id]?.trim())}
                data-next={id === nextInterrupt}
              >
                <button
                  type="button"
                  className="timeline-jump"
                  aria-current={id === nextInterrupt ? 'step' : undefined}
                  aria-label={`${time} · ${m.protocol.interrupts[index]}`}
                  onClick={() => document.getElementById(`checkin-${id}`)?.focus()}
                >
                  <span aria-hidden="true" />
                  <time>{time}</time>
                </button>
              </li>
            ))}
          </ol>
        </div>
        <div className="checkins">
          {interrupts.map(({ id, time }, index) => {
            const value = current?.notes[id] ?? ''
            const LoggedIcon = value.trim() ? CircleCheck : Circle
            return (
              <label className={`checkin${value.trim() ? ' checkin--logged' : ''}`} key={id}>
                <LoggedIcon size={17} aria-hidden="true" />
                <time>{time}</time>
                <span>
                  <strong>{m.protocol.interrupts[index]}</strong>
                  <textarea
                    id={`checkin-${id}`}
                    rows={1}
                    placeholder={m.ui.log}
                    maxLength={12000}
                    value={value}
                    onChange={(event) => note(id, event.target.value)}
                  />
                </span>
              </label>
            )
          })}
        </div>
        <button className="quiet-link mobile-only" type="button" onClick={() => setShowWalks(true)}>
          <Layers size={14} /> {m.ui.walk}
        </button>
        <div className="sequence-nav">
          <Link
            className="quiet-link"
            to={{ act: 'protocol', phase: 'morning' }}
            title={m.protocol.short[0]}
          >
            <ArrowLeft size={14} />
            <span className="sequence-label">{m.protocol.short[0]}</span>
          </Link>
          <Link className="pill pill--ink" to={{ act: 'protocol', phase: 'evening' }}>
            {m.protocol.phases[2]}
            <ArrowRight size={15} />
          </Link>
        </div>
      </article>
      <aside className="protocol-rail walk-rail desktop-only">
        <h2 className="meta">{m.ui.walk}</h2>
        {walkContent}
      </aside>
      {showWalks && (
        <Sheet
          title={m.ui.walk}
          closeLabel={m.ui.close}
          variant="notes"
          onClose={() => setShowWalks(false)}
        >
          <div className="notes-sheet">{walkContent}</div>
        </Sheet>
      )}
    </div>
  )
}

function Evening({ m, current, note, compile, updateLevers }: Props) {
  const field = (id: keyof Messages['protocol']['synthesis'], index: number, extra = '') => (
    <label key={id} className={`synthesis-field ${extra}`}>
      <span className="meta">
        0{index} · {m.protocol.synthesis[id]}
      </span>
      <textarea
        value={current?.notes[id] ?? ''}
        onChange={(event) => note(id, event.target.value)}
        placeholder={m.ui.write}
        rows={2}
        maxLength={12000}
      />
    </label>
  )
  return (
    <div className="protocol-grid">
      <article className="protocol-main">
        <p className="eyebrow">03 · {m.protocol.phases[2]}</p>
        <h1>{m.protocol.nightTitle}</h1>
        {field('whyStuck', 1)}
        <div className="synthesis-inline">
          {field('enemy', 2)}
          {field('antiVision', 3)}
          {field('vision', 4)}
        </div>
        <h2 className="meta lenses-heading">{m.ui.lenses}</h2>
        {field('yearGoal', 5, 'synthesis-field--lens')}
        {field('monthProject', 6, 'synthesis-field--lens')}
        <section className="synthesis-field">
          <h2 className="meta">{m.ui.daily}</h2>
          <p className="subtle">{m.protocol.dailyHint}</p>
          <LeverEditor m={m} items={current?.levers ?? []} onChange={updateLevers} />
        </section>
        <div className="sequence-nav">
          <Link
            className="quiet-link"
            to={{ act: 'protocol', phase: 'daytime' }}
            title={m.protocol.short[1]}
          >
            <ArrowLeft size={14} />
            <span className="sequence-label">{m.protocol.short[1]}</span>
          </Link>
          <button className="pill pill--signal" type="button" onClick={compile}>
            {m.ui.compile}
            <ArrowRight size={15} />
          </button>
        </div>
      </article>
      <aside className="protocol-rail">
        <h2 className="meta">{m.ui.recap}</h2>
        <Notes
          ids={[...prompts, ...interrupts.map(({ id }) => id), ...walks]}
          current={current}
          m={m}
        />
      </aside>
    </div>
  )
}

export function Protocol(props: Props) {
  const { phase, m } = props
  const views: Record<Phase, (props: Props) => ReactNode> = {
    morning: Morning,
    daytime: Daytime,
    evening: Evening,
  }
  const View = views[phase]
  return (
    <MotionConfig reducedMotion="user">
      <main id="content" tabIndex={-1} className="protocol">
        <div className="tabs-border">
          <nav className="shell phase-tabs" aria-label={m.ui.protocol}>
            {phases.map((id, index) => (
              <Link
                key={id}
                to={{ act: 'protocol', phase: id }}
                aria-current={id === phase ? 'page' : undefined}
              >
                <span className="meta">0{index + 1}</span>
                <span className="desktop-only">{m.protocol.phases[index]}</span>
                <span className="mobile-only">{m.protocol.short[index]}</span>
              </Link>
            ))}
          </nav>
        </div>
        <View key={phase} {...props} />
      </main>
    </MotionConfig>
  )
}
