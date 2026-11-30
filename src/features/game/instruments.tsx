import { useId, useState } from 'react'
import { Progress, ProgressIndicator, ProgressTrack } from '@ui-sdk/react/progress'
import { motion, useReducedMotion } from 'motion/react'
import type { SessionMetrics } from '../../domain/session'
import type { VisualCopy } from '../../i18n/messages/visuals'

type Labels = VisualCopy['game']
type RadarLayer = 'vision' | 'year' | 'month' | 'daily'

const dayMs = 86_400_000
const rotationOrigin = { transformOrigin: '170px 170px', transformBox: 'view-box' as const }

function yearElapsedRatio(date: Date) {
  const year = date.getFullYear()
  const start = Date.UTC(year, 0, 1)
  const end = Date.UTC(year + 1, 0, 1)
  const today = Date.UTC(year, date.getMonth(), date.getDate())
  return {
    year,
    value: Math.floor(((today - start) / (end - start)) * 100),
    days: Math.round((end - today) / dayMs),
  }
}

function monthElapsedRatio(date: Date, locale: string) {
  const year = date.getFullYear()
  const month = date.getMonth()
  const day = date.getDate()
  const totalDays = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
  const monthName = new Intl.DateTimeFormat(locale, { month: 'short' }).format(
    new Date(year, month, day, 12),
  )
  return {
    monthName,
    day,
    totalDays,
    value: Math.round((day / totalDays) * 100),
    days: totalDays - day,
  }
}

function ringArc(r: number, pct: number) {
  const clamped = Math.max(0, Math.min(100, pct))
  const circumference = 2 * Math.PI * r
  return {
    circumference,
    offset: circumference * (1 - clamped / 100),
  }
}

function polarPoint(r: number, pct: number) {
  const angle = (Math.max(0, Math.min(100, pct)) / 100) * Math.PI * 2 - Math.PI / 2
  return {
    x: 170 + r * Math.cos(angle),
    y: 170 + r * Math.sin(angle),
  }
}

export function YearProgress({ date, labels }: { date: Date; labels: Labels }) {
  const { year, value, days } = yearElapsedRatio(date)
  return (
    <div className="year-progress">
      <div className="section-line meta">
        <span>
          {year} · {labels.elapsed} · {value}%
        </span>
        <span>{labels.remaining.replace('{days}', String(days))}</span>
      </div>
      <Progress max={100} value={value} aria-label={labels.elapsed} className="year-progress-bar">
        <ProgressTrack className="year-progress-track">
          <ProgressIndicator className="year-progress-indicator" />
        </ProgressTrack>
      </Progress>
    </div>
  )
}

export function MonthProgress({
  date,
  locale,
  labels,
}: {
  date: Date
  locale: string
  labels: Labels
}) {
  const { monthName, value, days } = monthElapsedRatio(date, locale)
  return (
    <div className="year-progress">
      <div className="section-line meta">
        <span>
          {monthName} · {labels.sprint} · {value}%
        </span>
        <span>{labels.remaining.replace('{days}', String(days))}</span>
      </div>
      <Progress max={100} value={value} aria-label={labels.sprint} className="year-progress-bar">
        <ProgressTrack className="year-progress-track">
          <ProgressIndicator className="year-progress-indicator year-progress-indicator--month" />
        </ProgressTrack>
      </Progress>
    </div>
  )
}

export function Radar({
  labels,
  title,
  metrics,
  date,
  locale,
}: {
  labels: Labels
  title: string
  metrics: SessionMetrics
  date: Date
  locale: string
}) {
  const id = useId()
  const reduced = useReducedMotion()
  const [hovered, setHovered] = useState<RadarLayer | null>(null)
  const [pinned, setPinned] = useState<RadarLayer | null>(null)
  const active = hovered ?? pinned

  const { year, value: yearPct, days: yearDaysLeft } = yearElapsedRatio(date)
  const { monthName, value: monthPct, days: monthDaysLeft } = monthElapsedRatio(date, locale)
  const visionArc = ringArc(152, metrics.visionClarity)
  const yearArc = ringArc(114, yearPct)
  const monthArc = ringArc(76, monthPct)
  const scoreArc = ringArc(46, metrics.score)
  const yearNode = polarPoint(114, yearPct)
  const monthNode = polarPoint(76, monthPct)
  const visionNode = polarPoint(152, metrics.visionClarity)
  const coreIntensity = 0.25 + (metrics.score / 100) * 0.75
  const sweepOpacity = 0.08 + (metrics.score / 100) * 0.2
  const transition = { duration: reduced ? 0 : 0.6, ease: 'easeOut' as const }

  const layerState = (layer: RadarLayer) => ({
    'data-active': active === layer || undefined,
    'data-dimmed': (active !== null && active !== layer) || undefined,
  })

  const togglePin = (layer: RadarLayer) =>
    setPinned((current) => (current === layer ? null : layer))

  const interactiveProps = (layer: RadarLayer, label: string) => ({
    tabIndex: 0,
    role: 'button' as const,
    'aria-label': label,
    'aria-pressed': pinned === layer,
    className: 'radar-hit',
    onMouseEnter: () => setHovered(layer),
    onMouseLeave: () => setHovered((current) => (current === layer ? null : current)),
    onFocus: () => setHovered(layer),
    onBlur: () => setHovered((current) => (current === layer ? null : current)),
    onClick: () => togglePin(layer),
    onKeyDown: (event: React.KeyboardEvent<SVGElement>) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        togglePin(layer)
      } else if (event.key === 'Escape') {
        setPinned(null)
        setHovered(null)
      }
    },
  })

  return (
    <section className="dark-card radar">
      <div className="section-line">
        <h2 className="meta">{title}</h2>
        <span className="eyebrow">
          {labels.alignment} · {metrics.score}
          <span className="radar-score-max">/100</span>
        </span>
      </div>
      <div className="radar-graphic" onMouseLeave={() => setHovered(null)}>
        <svg viewBox="0 0 340 340" role="img" aria-label={`${title} · ${metrics.score}/100`}>
          <defs>
            <linearGradient id={id} x1="0" x2="1" y1="0" y2="0">
              <stop stopColor="#d9381e" stopOpacity=".01" />
              <stop offset="1" stopColor="#d9381e" stopOpacity={sweepOpacity} />
            </linearGradient>
          </defs>
          <path d="M16 170 H324 M170 16 V324" className="radar-crosshair" />
          <motion.g
            data-radar-sweep
            style={rotationOrigin}
            initial={{ rotate: 0 }}
            animate={reduced ? undefined : { rotate: 360 }}
            transition={{ duration: 22, repeat: Infinity, ease: 'linear' }}
          >
            <path d="M 170 170 L 170 18 A 152 152 0 0 1 268 54 Z" fill={`url(#${id})`} />
          </motion.g>

          {/* Outer ring: Vision / Anti-vision foundation clarity */}
          <g className="radar-layer" {...layerState('vision')}>
            <circle cx="170" cy="170" r="152" className="radar-ring radar-ring--outer" />
            {metrics.visionClarity > 0 && (
              <motion.circle
                cx="170"
                cy="170"
                r="152"
                className="radar-arc radar-arc--vision"
                transform="rotate(-90 170 170)"
                strokeDasharray={visionArc.circumference}
                initial={false}
                animate={{ strokeDashoffset: visionArc.offset }}
                transition={transition}
              />
            )}
            {metrics.visionClarity > 0 && (
              <g className="radar-satellite radar-satellite--vision">
                <circle cx={visionNode.x} cy={visionNode.y} r="5.5" />
                <circle cx={visionNode.x} cy={visionNode.y} r="2.6" />
              </g>
            )}
            <text x="170" y="35" textAnchor="middle">
              {labels.vision}
            </text>
          </g>

          {/* Year ring: real calendar year elapsed */}
          <g className="radar-layer" {...layerState('year')}>
            <circle cx="170" cy="170" r="114" className="radar-ring" />
            <motion.circle
              cx="170"
              cy="170"
              r="114"
              className="radar-arc radar-arc--year"
              data-defined={metrics.hasYearGoal}
              transform="rotate(-90 170 170)"
              strokeDasharray={yearArc.circumference}
              initial={false}
              animate={{ strokeDashoffset: yearArc.offset }}
              transition={transition}
            />
            <g className="radar-satellite" data-defined={metrics.hasYearGoal}>
              <circle cx={yearNode.x} cy={yearNode.y} r="5.5" />
              <circle cx={yearNode.x} cy={yearNode.y} r="2.8" />
            </g>
            <text x="170" y="73" textAnchor="middle">
              {labels.year}
            </text>
          </g>

          {/* Month ring: real calendar month elapsed */}
          <g className="radar-layer" {...layerState('month')}>
            <circle cx="170" cy="170" r="76" className="radar-ring radar-ring--inner" />
            <motion.circle
              cx="170"
              cy="170"
              r="76"
              className="radar-progress"
              data-defined={metrics.hasMonthProject}
              transform="rotate(-90 170 170)"
              strokeDasharray={monthArc.circumference}
              initial={false}
              animate={{ strokeDashoffset: monthArc.offset }}
              transition={transition}
            />
            <g className="radar-satellite radar-satellite--signal">
              <circle cx={monthNode.x} cy={monthNode.y} r="6" />
              <circle cx={monthNode.x} cy={monthNode.y} r="3" />
            </g>
            <text x="170" y="111" textAnchor="middle">
              {labels.month}
            </text>
          </g>

          {/* Core: Daily levers weighted alignment score */}
          <g className="radar-layer" {...layerState('daily')}>
            <motion.circle
              cx="170"
              cy="170"
              r="46"
              className="radar-halo"
              animate={
                reduced
                  ? { opacity: 0.14 + (metrics.score / 100) * 0.24 }
                  : {
                      r: [46, 50 + (metrics.score / 100) * 9, 46],
                      opacity: [
                        0.1 + (metrics.score / 100) * 0.14,
                        0.2 + (metrics.score / 100) * 0.28,
                        0.1 + (metrics.score / 100) * 0.14,
                      ],
                    }
              }
              transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
            />
            {metrics.score > 0 && (
              <motion.circle
                cx="170"
                cy="170"
                r="46"
                className="radar-arc radar-arc--momentum"
                transform="rotate(-90 170 170)"
                strokeDasharray={scoreArc.circumference}
                initial={false}
                animate={{ strokeDashoffset: scoreArc.offset }}
                transition={transition}
              />
            )}
            <circle
              cx="170"
              cy="170"
              r="39"
              className="radar-core"
              style={{ opacity: coreIntensity }}
            />
            <foreignObject x="137" y="141" width="66" height="58" className="radar-core-fo">
              <span className="radar-core-label meta">{labels.leverCore}</span>
            </foreignObject>
          </g>

          {/* Invisible wide hit-targets for effortless hover & keyboard focus */}
          <circle
            cx="170"
            cy="170"
            r="152"
            {...interactiveProps(
              'vision',
              `${labels.vision}: ${metrics.visionFilled}/4 (${metrics.visionClarity}%)`,
            )}
            className="radar-hit radar-hit--ring"
          />
          <circle
            cx="170"
            cy="170"
            r="114"
            {...interactiveProps('year', `${labels.year}: ${year} ${yearPct}%`)}
            className="radar-hit radar-hit--ring"
          />
          <circle
            cx="170"
            cy="170"
            r="76"
            {...interactiveProps('month', `${labels.month}: ${monthName} ${monthPct}%`)}
            className="radar-hit radar-hit--ring"
          />
          <circle
            cx="170"
            cy="170"
            r="50"
            {...interactiveProps(
              'daily',
              `${labels.leverCore}: ${labels.recent7} ${metrics.recent7Ratio}%, ${labels.overall} ${metrics.overallRatio}%`,
            )}
            className="radar-hit radar-hit--core"
          />
        </svg>
      </div>
      <div
        className="radar-breakdown meta"
        data-inspecting={active ?? undefined}
        aria-live="polite"
      >
        {active === 'vision' ? (
          <>
            <span className="radar-inspect-title">{labels.vision}</span>
            <span>
              <strong>{metrics.visionFilled}/4</strong> · <strong>{metrics.visionClarity}%</strong>
            </span>
          </>
        ) : active === 'year' ? (
          <>
            <span className="radar-inspect-title">
              {labels.year} · {year}
            </span>
            <span>
              <strong>{yearPct}%</strong> ·{' '}
              {labels.remaining.replace('{days}', String(yearDaysLeft))}
            </span>
          </>
        ) : active === 'month' ? (
          <>
            <span className="radar-inspect-title">
              {labels.month} · {monthName}
            </span>
            <span>
              <strong>{monthPct}%</strong> ·{' '}
              {labels.remaining.replace('{days}', String(monthDaysLeft))}
            </span>
          </>
        ) : active === 'daily' ? (
          <>
            <span className="radar-inspect-title">{labels.leverCore}</span>
            <span>
              {labels.recent7} <strong>{metrics.recent7Ratio}%</strong> · {labels.overall}{' '}
              <strong>{metrics.overallRatio}%</strong>
            </span>
          </>
        ) : (
          <>
            <span>
              {metrics.elapsedDays > 0
                ? labels.dayCount.replace('{n}', String(metrics.elapsedDays))
                : '—'}
            </span>
            <span className="radar-hint">{labels.inspectHint}</span>
          </>
        )}
      </div>
    </section>
  )
}
