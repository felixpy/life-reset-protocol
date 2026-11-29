import { useState } from 'react'
import { ArrowRight, RotateCcw, ScanEye, Scissors } from 'lucide-react'
import type { Messages } from '../../i18n'
import type { Chapter } from '../../domain/protocol'

const grid = [35, 85, 135, 185, 235]
const chartWidth = 680
const identity = 'M24 235 C103 231 122 220 168 195 S248 116 322 85 S460 51 656 41'
const action =
  'M24 235 C82 231 96 83 149 101 S199 232 249 224 S294 193 332 214 S383 232 425 220 S478 201 525 220 S597 190 656 217'
const correction =
  'M24 190 C85 190 103 30 148 35 S205 184 267 169 S331 63 390 81 S452 159 509 135 S572 111 656 114'

function FigureHeader({
  name,
  index,
  children,
}: {
  name: string
  index: number
  children?: React.ReactNode
}) {
  return (
    <div className="figure-header meta">
      <span>
        {String(index).padStart(2, '0')} · {name}
      </span>
      {children}
    </div>
  )
}

function LinePlate({ m, feedback = false }: { m: Messages; feedback?: boolean }) {
  const [run, setRun] = useState(0)
  const [focus, setFocus] = useState<'identity' | 'action' | null>(null)
  const labels = m.mind.curves
  const index = feedback ? 4 : 0
  const rows = feedback
    ? m.mind.feedback
    : [
        [labels[0], m.mind.chapters[0].body],
        [labels[1], m.mind.chapters[0].insight],
      ]
  return (
    <>
      <div className="theater chart-plate">
        <FigureHeader name={m.mind.figures[index]} index={index + 1}>
          <button
            className="icon-button"
            type="button"
            aria-label={m.ui.replay}
            onClick={() => setRun((count) => count + 1)}
          >
            <RotateCcw size={14} />
          </button>
        </FigureHeader>
        <svg viewBox={`0 0 ${chartWidth} 276`} role="img" aria-label={m.mind.figures[index]}>
          <defs>
            <linearGradient id={feedback ? 'wave-glow' : 'trajectory-glow'} x2="0" y2="1">
              <stop stopColor="#d9381e" stopOpacity=".32" />
              <stop offset="1" stopColor="#d9381e" stopOpacity="0" />
            </linearGradient>
          </defs>
          {grid.map((y) => (
            <line key={y} x1="24" x2="656" y1={y} y2={y} className="grid-line" />
          ))}
          {[24, 180, 336, 495, 656].map((x) => (
            <line key={x} x1={x} x2={x} y1="35" y2="235" className="grid-line" />
          ))}
          {feedback && <line x1="24" x2="656" y1="114" y2="114" className="chart-goal" />}
          {(!focus || focus === 'identity' || feedback) && (
            <path
              d={`${feedback ? correction : identity} L656 235 H24 Z`}
              fill={`url(#${feedback ? 'wave-glow' : 'trajectory-glow'})`}
            />
          )}
          {!feedback && (!focus || focus === 'action') && (
            <path d={action} className="chart-secondary" />
          )}
          {(!focus || focus === 'identity' || feedback) && (
            <path
              key={run}
              d={feedback ? correction : identity}
              className="trace"
              pathLength="100"
            />
          )}
          {(feedback
            ? [
                [147, 35],
                [267, 169],
                [390, 81],
                [656, 114],
              ]
            : [
                [24, 235],
                [322, 85],
                [656, 41],
              ]
          ).map(([x, y]) => (
            <circle key={x} cx={x} cy={y} r="4" className="trace-point" />
          ))}
          {[24, 180, 336, 495, 656].map((x, i) => (
            <text
              key={x}
              x={x}
              y="263"
              textAnchor={i === 0 ? 'start' : i === 4 ? 'end' : 'middle'}
              className="chart-axis"
            >
              {String(i + 1).padStart(2, '0')}
            </text>
          ))}
        </svg>
        {!feedback && (
          <div className="curve-legend">
            {(['action', 'identity'] as const).map((key, index) => (
              <button
                type="button"
                key={key}
                aria-pressed={focus === key}
                onClick={() => setFocus((value) => (value === key ? null : key))}
              >
                <span className={`swatch swatch--${key}`} />
                {labels[index]}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className={`figure-cards figure-cards--${rows.length}`}>
        {rows.map(([title, detail], index) => (
          <section
            key={title}
            className={index === rows.length - 1 ? 'figure-card dark-card' : 'figure-card'}
          >
            <span className="meta figure-number">0{index + 1}</span>
            <h2>{title}</h2>
            <p>{detail}</p>
          </section>
        ))}
      </div>
    </>
  )
}

function Motives({ m }: { m: Messages }) {
  const [revealed, setRevealed] = useState<number[]>([])
  return (
    <>
      <FigureHeader name={m.mind.figures[1]} index={2}>
        <span>{m.ui.reveal}</span>
      </FigureHeader>
      <div className="motive-grid">
        {m.mind.motives.map(([title, excuse, goal], index) => {
          const open = revealed.includes(index)
          return (
            <button
              className="motive"
              key={title}
              type="button"
              aria-label={title}
              aria-expanded={open}
              onClick={() =>
                setRevealed((current) =>
                  open ? current.filter((entry) => entry !== index) : [...current, index],
                )
              }
            >
              <span className="motive-top">
                <span className="meta">
                  0{index + 1} · {title}
                </span>
                <span className="motive-quote">“{excuse}”</span>
              </span>
              <span className="motive-bottom">
                <span className="meta">
                  <ScanEye size={15} /> {m.ui.reveal}
                </span>
                <span className={open ? '' : 'motive-hidden'} aria-hidden={!open}>
                  {goal}
                </span>
              </span>
            </button>
          )
        })}
      </div>
      <div className="figure-strip">
        <ArrowRight size={16} /> {m.mind.chapters[1].insight}
      </div>
    </>
  )
}

const loopPositions = [
  [50, 9],
  [77, 18],
  [84, 39],
  [77, 63],
  [50, 75],
  [23, 63],
  [16, 39],
  [23, 18],
]
function IdentityLoop({ m }: { m: Messages }) {
  const [active, setActive] = useState(5)
  const [broken, setBroken] = useState(false)
  return (
    <div className="theater loop-plate">
      <FigureHeader name={m.mind.figures[2]} index={3}>
        <span>01 → 08</span>
      </FigureHeader>
      <div className={`loop-layout${broken ? ' loop-layout--broken' : ''}`}>
        <div className="loop-orbit" aria-hidden="true" />
        <button
          type="button"
          className="loop-center"
          onClick={() => setBroken(!broken)}
          aria-pressed={broken}
        >
          <Scissors size={17} />
          <span>{broken ? m.ui.resetCycle : m.ui.breakCycle}</span>
        </button>
        {m.mind.loop.map((step, index) => (
          <button
            type="button"
            className="loop-stop"
            key={step}
            aria-pressed={active === index}
            data-critical={index === 5 || index === 6}
            style={{ left: `${loopPositions[index][0]}%`, top: `${loopPositions[index][1]}%` }}
            onClick={() => setActive(index)}
          >
            <span className="meta">0{index + 1}</span>
            <span>{step}</span>
          </button>
        ))}
      </div>
      <div className="loop-insight" aria-live="polite">
        <span className="meta">
          {broken ? '06 → 07' : `0${active + 1} · ${m.mind.loop[active]}`}
        </span>
        <p>{m.mind.chapters[2].insight}</p>
      </div>
    </div>
  )
}

function EgoStages({
  m,
  selected,
  select,
}: {
  m: Messages
  selected: number | null
  select: (stage: number) => void
}) {
  const stage = selected ?? 4
  const [title, detail] = m.mind.stages[stage]
  return (
    <>
      <div className="theater stages-plate">
        <FigureHeader name={m.mind.figures[3]} index={4}>
          <span>01–09</span>
        </FigureHeader>
        <div className="stage-columns">
          {m.mind.stages.map(([name], index) => (
            <button
              type="button"
              key={name}
              style={{ '--height': `${24 + index * 9}%` } as React.CSSProperties}
              aria-pressed={stage === index}
              aria-label={`0${index + 1} · ${name}`}
              onClick={() => select(index)}
            >
              <span className="meta">0{index + 1}</span>
              <span>{name}</span>
            </button>
          ))}
        </div>
      </div>
      <section className="figure-card stage-detail" aria-live="polite">
        <span className="meta">
          {m.ui.selected} · 0{stage + 1}
        </span>
        <h2>{title}</h2>
        <p>{detail}</p>
      </section>
    </>
  )
}

export function Plate({
  chapter,
  m,
  stage,
  select,
}: {
  chapter: Chapter
  m: Messages
  stage: number | null
  select: (stage: number) => void
}) {
  switch (chapter) {
    case 'identity':
      return <LinePlate m={m} />
    case 'motives':
      return <Motives m={m} />
    case 'identity-loop':
      return <IdentityLoop m={m} />
    case 'ego-stages':
      return <EgoStages m={m} selected={stage} select={select} />
    case 'feedback':
      return <LinePlate m={m} feedback />
  }
}
