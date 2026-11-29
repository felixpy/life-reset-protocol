import { useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { RotateCcw } from 'lucide-react'
import type { Messages } from '../../i18n'
import type { VisualCopy } from '../../i18n/messages/visuals'
import { FigureHeader } from './figure-header'

const gridX = [16, 188, 360, 532, 704]
const gridY = [40, 110, 180, 250, 304]
const identity = 'M 16 292 C 136 286, 211 244, 291 170 C 376 92, 496 44, 696 24'
const action =
  'M 16 292 Q 71 164, 111 284 Q 181 190, 241 290 Q 321 178, 391 292 Q 481 204, 556 294 Q 631 222, 696 292'
const correction =
  'M 16 252 C 63 250, 84 55, 149 58 S 216 232, 288 228 S 359 103, 430 106 S 488 177, 544 176 S 628 144, 696 146'
const stopped = 'M 16 252 C 63 250, 84 55, 149 58 L 149 146'

type Focus = 'identity' | 'action'

function ChartNote({
  x,
  y,
  width,
  label,
  variant = 'identity',
}: {
  x: number
  y: number
  width: number
  label: string
  variant?: 'identity' | 'action' | 'outcome'
}) {
  return (
    <foreignObject x={x} y={y} width={width} height={41} className="chart-note">
      <span className={`chart-note-label chart-note-label--${variant}`}>{label}</span>
    </foreignObject>
  )
}

function Point({ x, y, muted = false }: { x: number; y: number; muted?: boolean }) {
  return (
    <g className={`chart-point${muted ? ' chart-point--muted' : ''}`}>
      <circle cx={x} cy={y} r="11" />
      <circle cx={x} cy={y} r="5" />
    </g>
  )
}

function timeLabel(label: string, n: string) {
  return label.includes('{n}') ? label.replace('{n}', n) : `${label} ${n}`
}

export function ChartPlate({
  m,
  visual,
  feedback = false,
}: {
  m: Messages
  visual: VisualCopy
  feedback?: boolean
}) {
  const [run, setRun] = useState(0)
  const reduced = useReducedMotion()
  const [focus, setFocus] = useState<Focus | null>(null)
  const t = visual.trajectory
  const f = visual.feedback
  const figure = m.mind.figures[feedback ? 4 : 0]
  const gradient = feedback ? 'error-glow' : 'identity-glow'
  const visiblePrimary = focus !== 'action'
  const visibleSecondary = focus !== 'identity'
  const primary = feedback ? correction : identity
  const labels = feedback
    ? ['01', '02', '03', '04', '05'].map((trial) => timeLabel(f.trial, trial))
    : [
        [t.day, '01'],
        [t.week, '03'],
        [t.month, '03'],
        [t.month, '06'],
        [t.year, '01'],
      ].map(([period, n]) => timeLabel(period, n))
  const cards = feedback
    ? m.mind.feedback
    : [
        [t.actionCard, m.mind.chapters[0].body],
        [t.identityCard, m.mind.chapters[0].insight],
      ]

  return (
    <>
      <div className="theater chart-plate" data-chart={feedback ? 'feedback' : 'trajectory'}>
        <FigureHeader name={figure} index={feedback ? 5 : 1}>
          {feedback && <span className="figure-accent">{f.steer}</span>}
        </FigureHeader>
        <div className="curve-legend">
          {!feedback &&
            (['identity', 'action'] as const).map((key) => (
              <button
                type="button"
                key={key}
                aria-pressed={focus === key}
                onClick={() => setFocus(focus === key ? null : key)}
              >
                <span className={`swatch swatch--${key}`} />
                {m.mind.curves[key === 'identity' ? 1 : 0]}
              </button>
            ))}
          <button
            className="icon-button"
            type="button"
            aria-label={m.ui.replay}
            title={m.ui.replay}
            onClick={() => setRun((count) => count + 1)}
          >
            <RotateCcw size={14} />
          </button>
        </div>
        <svg key={run} viewBox="0 0 720 340" role="img" aria-label={figure} data-replay={run}>
          <desc>
            {feedback
              ? [f.goal, f.drift, f.adjust, f.converge, f.locked].join('. ')
              : [t.threshold, t.inflection, t.relapse, t.outcome, ...labels].join('. ')}
          </desc>
          <defs>
            <linearGradient id={gradient} x2="0" y2="1">
              <stop stopColor="#d9381e" stopOpacity=".4" />
              <stop offset="1" stopColor="#d9381e" stopOpacity="0" />
            </linearGradient>
          </defs>
          {gridY.map((y) => (
            <line key={y} x1="16" x2="704" y1={y} y2={y} className="grid-line" />
          ))}
          {gridX.map((x) => (
            <line key={x} x1={x} x2={x} y1="24" y2="304" className="grid-line" />
          ))}
          <line
            x1="16"
            x2="704"
            y1={feedback ? 146 : 164}
            y2={feedback ? 146 : 164}
            className="chart-goal"
          />
          <text x="22" y={feedback ? 136 : 152} className="chart-threshold">
            {feedback ? f.goal : t.threshold}
          </text>
          {visiblePrimary && (
            <motion.path
              d={`${primary} L696 304 H16 Z`}
              fill={`url(#${gradient})`}
              initial={reduced ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.9, delay: reduced ? 0 : 0.18 }}
            />
          )}
          {visibleSecondary && (
            <path
              d={feedback ? stopped : action}
              className={`chart-secondary${feedback ? ' chart-secondary--dashed' : ''}`}
            />
          )}
          {visiblePrimary && (
            <motion.path
              d={primary}
              className="trace"
              initial={reduced ? false : { pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: reduced ? 0 : 1.35, ease: [0.22, 1, 0.36, 1] }}
            />
          )}
          {feedback ? (
            <>
              <Point x={149} y={58} />
              <Point x={288} y={228} />
              <Point x={430} y={106} />
              <Point x={696} y={146} />
              <ChartNote x={162} y={35} width={151} label={f.drift} />
              <ChartNote x={296} y={222} width={175} label={f.adjust} />
              <ChartNote x={438} y={83} width={162} label={f.converge} />
              <ChartNote x={532} y={125} width={153} label={f.locked} variant="outcome" />
            </>
          ) : (
            <>
              {visiblePrimary && (
                <>
                  <Point x={291} y={170} />
                  <Point x={696} y={24} />
                  <ChartNote x={308} y={148} width={218} label={t.inflection} />
                  <ChartNote x={444} y={12} width={238} label={t.outcome} variant="outcome" />
                </>
              )}
              {visibleSecondary && (
                <>
                  <Point x={391} y={292} muted />
                  <ChartNote x={318} y={254} width={200} label={t.relapse} variant="action" />
                </>
              )}
            </>
          )}
          {gridX.map((x, index) => (
            <text
              key={x}
              x={x}
              y="329"
              textAnchor={index === 0 ? 'start' : index === 4 ? 'end' : 'middle'}
              className="chart-axis"
            >
              {labels[index]}
            </text>
          ))}
        </svg>
        <p className="chart-mobile-insight mobile-only">
          {feedback
            ? m.mind.feedback.map(([label]) => label).join(' · ')
            : m.mind.chapters[0].insight}
        </p>
      </div>
      <div className={`figure-cards figure-cards--${cards.length} desktop-only`}>
        {cards.map(([title, detail], index) => (
          <section
            key={title}
            className={index === cards.length - 1 ? 'figure-card dark-card' : 'figure-card'}
          >
            <span className="meta figure-number">0{feedback ? index + 1 : 2 - index}</span>
            {!feedback && <p className="meta">{m.mind.curves[index]}</p>}
            <h2>{title}</h2>
            <p>{detail}</p>
            {!feedback && (
              <div className="chart-rating meta">
                <span>{t.sustainability}</span>
                <span aria-hidden="true">
                  {Array.from({ length: 6 }, (_, i) => (
                    <i key={i} data-filled={index === 1 || i === 0} />
                  ))}
                </span>
              </div>
            )}
          </section>
        ))}
      </div>
    </>
  )
}
