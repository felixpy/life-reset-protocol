import { useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { ScanEye, Scissors } from 'lucide-react'
import type { Messages } from '../../i18n'
import type { VisualCopy } from '../../i18n/messages/visuals'
import type { Chapter } from '../../domain/protocol'
import { ChartPlate } from './chart-plate'
import { FigureHeader } from './figure-header'

type PlateCopy = { m: Messages; visual: VisualCopy }

function Motives({ m, visual }: PlateCopy) {
  const [covered, setCovered] = useState<number[]>([])
  const t = visual.motives

  return (
    <>
      <FigureHeader name={m.mind.figures[1]} index={2}>
        <span className="figure-accent">{t.hint}</span>
      </FigureHeader>
      <div className="motive-grid">
        {m.mind.motives.map(([title, excuse, goal], index) => {
          const open = !covered.includes(index)
          return (
            <button
              className="motive"
              key={index}
              type="button"
              aria-label={title}
              aria-expanded={open}
              onClick={() =>
                setCovered((previous) =>
                  previous.includes(index)
                    ? previous.filter((entry) => entry !== index)
                    : [...previous, index],
                )
              }
            >
              <span className="motive-top">
                <span className="motive-labels meta">
                  <strong>
                    0{index + 1} · {title}
                  </strong>
                  <span>{t.surface}</span>
                </span>
                <span className="motive-quote">“{excuse}”</span>
              </span>
              <span className="motive-bottom">
                <span className="meta">
                  <span className="signal-dot" />
                  {t.goal}
                </span>
                <span className="motive-goal" aria-hidden={!open}>
                  {goal}
                </span>
              </span>
            </button>
          )
        })}
      </div>
      <div className="figure-strip">
        <ScanEye size={16} />
        <span>{t.lens}</span>
        <span className="meta figure-accent">{t.changeLens}</span>
      </div>
    </>
  )
}

const orbitPositions = [
  [50, 12],
  [78, 24],
  [84, 48],
  [76, 73],
  [50, 86],
  [21, 73],
  [15, 48],
  [22, 24],
]

function IdentityLoop({ m, visual }: PlateCopy) {
  const [active, setActive] = useState(5)
  const [broken, setBroken] = useState(false)
  const reduced = useReducedMotion()
  const t = visual.orbit
  const subtitles = [t.adopt, t.filter, t.learn, t.act, t.condition, t.form, t.defend, t.restart]

  return (
    <div className="theater loop-plate" data-fractured={broken}>
      <FigureHeader name={m.mind.figures[2]} index={3}>
        <span className="figure-accent">01 → 08 · 06/07</span>
      </FigureHeader>
      <div className="loop-layout">
        <svg className="loop-orbit" viewBox="0 0 740 540" aria-hidden="true">
          <line x1="36" y1="270" x2="704" y2="270" />
          <line x1="370" y1="20" x2="370" y2="520" />
          <circle cx="370" cy="270" r="224" className="loop-outer" />
          <circle cx="370" cy="270" r="176" className="loop-ring" />
          {!broken && (
            <motion.circle
              cx="370"
              cy="270"
              r="176"
              className="loop-pulse"
              pathLength="100"
              animate={reduced ? undefined : { strokeDashoffset: [0, -100] }}
              transition={{ duration: 10, repeat: Infinity, ease: 'linear' }}
            />
          )}
          <path d="M 218 358 A 176 176 0 0 1 196 244" className="loop-fracture" />
          <circle cx="370" cy="270" r="98" className="loop-inner" />
          <circle cx="370" cy="270" r="80" className="loop-core-disc" />
        </svg>
        <div className="loop-core-label" aria-hidden="true">
          <span className="meta">{t.pattern}</span>
          <span>{t.consistency}</span>
          <span className="meta">{broken ? t.fractured : t.reinforcing}</span>
        </div>
        {m.mind.loop.map((step, index) => (
          <button
            type="button"
            className="loop-stop"
            key={index}
            aria-pressed={active === index}
            data-critical={index === 5 || index === 6}
            style={{ left: `${orbitPositions[index][0]}%`, top: `${orbitPositions[index][1]}%` }}
            onClick={() => setActive(index)}
          >
            <span className="meta">0{index + 1}</span>
            <strong>{step}</strong>
            <small>{subtitles[index]}</small>
          </button>
        ))}
        <button
          type="button"
          className="loop-break"
          onClick={() => setBroken((value) => !value)}
          aria-pressed={broken}
        >
          <Scissors size={14} /> {broken ? m.ui.resetCycle : m.ui.breakCycle}
        </button>
      </div>
      <div className="loop-insight" aria-live="polite">
        <span className="meta">{t.intervention}</span>
        <p>{m.mind.chapters[2].insight}</p>
        <p className="loop-selected">
          <strong>
            0{active + 1} · {m.mind.loop[active]}
          </strong>{' '}
          <span>{subtitles[active]}</span>
        </p>
      </div>
    </div>
  )
}

function EgoStages({
  m,
  visual,
  selected,
  select,
}: PlateCopy & {
  selected: number | null
  select: (stage: number) => void
}) {
  const stage = selected ?? 4
  const [title, detail] = m.mind.stages[stage]
  const t = visual.stages
  const reduced = useReducedMotion()

  return (
    <>
      <div className="theater stages-plate">
        <FigureHeader name={m.mind.figures[3]} index={4}>
          <span className="figure-accent">04–08</span>
        </FigureHeader>
        <div className="stage-columns">
          {m.mind.stages.map(([name], index) => (
            <button
              type="button"
              key={index}
              aria-pressed={stage === index}
              aria-label={`0${index + 1} · ${name}`}
              onClick={() => select(index)}
            >
              {stage === index && (
                <motion.span
                  className="stage-pin meta"
                  layoutId={reduced ? undefined : 'stage-pin'}
                >
                  {t.you}
                </motion.span>
              )}
              <motion.span
                className="stage-bar"
                style={{ height: `${22 + index * 9.6}%` }}
                initial={reduced ? false : { scaleY: 0 }}
                animate={{ scaleY: 1 }}
                transition={{ duration: reduced ? 0 : 0.45, delay: reduced ? 0 : index * 0.04 }}
              >
                <span className="meta">0{index + 1}</span>
                <span>{name}</span>
              </motion.span>
            </button>
          ))}
        </div>
        <div className="stage-zones meta">
          <span>{t.early}</span>
          <span className="figure-accent">{t.active}</span>
          <span>{t.final}</span>
        </div>
      </div>
      <section className="figure-card stage-detail" aria-live="polite" data-stage={stage + 1}>
        <span className="meta figure-accent">
          {m.ui.selected} · 0{stage + 1}
        </span>
        <span aria-hidden="true" className="stage-watermark">
          0{stage + 1}
        </span>
        <h2>{title}</h2>
        <p>{detail}</p>
        {stage < m.mind.stages.length - 1 && (
          <p className="meta">
            {t.next} → {m.mind.stages[stage + 1][0]}
          </p>
        )}
      </section>
    </>
  )
}

export function Plate({
  chapter,
  m,
  visual,
  stage,
  select,
}: PlateCopy & {
  chapter: Chapter
  stage: number | null
  select: (stage: number) => void
}) {
  switch (chapter) {
    case 'identity':
      return <ChartPlate m={m} visual={visual} />
    case 'motives':
      return <Motives m={m} visual={visual} />
    case 'identity-loop':
      return <IdentityLoop m={m} visual={visual} />
    case 'ego-stages':
      return <EgoStages m={m} visual={visual} selected={stage} select={select} />
    case 'feedback':
      return <ChartPlate m={m} visual={visual} feedback />
  }
}
