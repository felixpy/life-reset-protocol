import { MotionConfig } from 'motion/react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { Link, type Route } from '../../app/navigation'
import { chapters, type Chapter } from '../../domain/protocol'
import type { Session } from '../../domain/session'
import type { Messages } from '../../i18n'
import type { VisualCopy } from '../../i18n/messages/visuals'
import { Plate } from './plates'
import './mind.css'
import './plates.css'

const roman = ['I', 'II', 'III', 'IV', 'V']

export function Mind({
  chapter,
  m,
  visual,
  current,
  note,
  select,
  resume,
}: {
  chapter: Chapter
  m: Messages
  visual: VisualCopy
  current: Session | null
  note: (chapter: Chapter, text: string) => void
  select: (stage: number) => void
  resume: Route
}) {
  const index = chapters.indexOf(chapter)
  const copy = m.mind.chapters[index]
  const previous: Route = index ? { act: 'mind', chapter: chapters[index - 1] } : { act: 'home' }
  const next: Route =
    index < chapters.length - 1 ? { act: 'mind', chapter: chapters[index + 1] } : resume
  const previousLabel = index ? `${roman[index - 1]}. ${m.mind.chapters[index - 1].tab}` : m.ui.home
  const nextLabel =
    index < 4 ? `${roman[index + 1]}. ${m.mind.chapters[index + 1].tab}` : m.ui.start

  return (
    <MotionConfig reducedMotion="user">
      <main id="content" tabIndex={-1}>
        <div className="tabs-border">
          <nav className="shell chapter-tabs" aria-label={m.ui.mind}>
            {chapters.map((id, position) => (
              <Link
                key={id}
                to={{ act: 'mind', chapter: id }}
                aria-current={id === chapter ? 'page' : undefined}
                aria-label={m.mind.chapters[position].tab}
              >
                <span className="meta">{roman[position]}.</span>
                <span>{m.mind.chapters[position].tab}</span>
              </Link>
            ))}
          </nav>
        </div>
        <div className="shell mind-grid" key={chapter}>
          <article className="mind-article">
            <div className="mind-intro">
              <p className="eyebrow">
                {roman[index]} / V · {copy.tag}
              </p>
              <h1>{copy.title}</h1>
              <p className="mind-body">{copy.body}</p>
              <blockquote>
                {copy.insight}
                <cite>Dan Koe · {roman[index]}</cite>
              </blockquote>
            </div>
            <div className="mind-work">
              <label className="meta" htmlFor="field-note">
                {m.ui.note}
              </label>
              <p>{copy.question}</p>
              <div className="field-note">
                <input
                  id="field-note"
                  value={current?.notes[chapter] ?? ''}
                  placeholder={m.ui.write}
                  maxLength={12000}
                  onChange={(event) => note(chapter, event.target.value)}
                />
                <span className="meta">→ {m.ui.carry}</span>
              </div>
              <div className="sequence-nav">
                <Link to={previous} className="quiet-link" title={previousLabel}>
                  <ArrowLeft size={14} />
                  <span className="sequence-label">{previousLabel}</span>
                </Link>
                <Link to={next} className="pill pill--ink">
                  <span>{nextLabel}</span>
                  <ArrowRight size={15} />
                </Link>
              </div>
            </div>
          </article>
          <div className={`mind-plate mind-plate--${chapter}`}>
            <Plate
              chapter={chapter}
              m={m}
              visual={visual}
              stage={current?.egoStage ?? null}
              select={select}
            />
          </div>
        </div>
      </main>
    </MotionConfig>
  )
}
