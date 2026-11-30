import { useId } from 'react'
import { Progress, ProgressIndicator, ProgressTrack } from '@ui-sdk/react/progress'
import { motion, useReducedMotion } from 'motion/react'
import type { VisualCopy } from '../../i18n/messages/visuals'

type Labels = VisualCopy['game']
const dayMs = 86_400_000
const rotationOrigin = { transformOrigin: '170px 170px', transformBox: 'view-box' as const }

export function YearProgress({ date, labels }: { date: Date; labels: Labels }) {
  const year = date.getFullYear()
  const start = Date.UTC(year, 0, 1)
  const end = Date.UTC(year + 1, 0, 1)
  const today = Date.UTC(year, date.getMonth(), date.getDate())
  const value = Math.floor(((today - start) / (end - start)) * 100)
  const days = Math.round((end - today) / dayMs)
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

export function SprintProgress({ value, title }: { value: number; title: string }) {
  const reduced = useReducedMotion()
  return (
    <div className="sprint-progress">
      <svg viewBox="0 0 84 84" role="img" aria-label={`${title}: ${value}% XP`}>
        <circle cx="42" cy="42" r="34" className="sprint-track" />
        <motion.circle
          cx="42"
          cy="42"
          r="34"
          className="sprint-fill"
          pathLength="100"
          initial={false}
          animate={{ opacity: value ? 1 : 0, strokeDasharray: `${value} 100` }}
          transition={{ duration: reduced ? 0 : 0.5 }}
        />
      </svg>
      <span aria-hidden="true">
        <strong>{value}%</strong>
        <small>XP</small>
      </span>
    </div>
  )
}

export function Radar({ labels, title, ratio }: { labels: Labels; title: string; ratio: number }) {
  const id = useId()
  const reduced = useReducedMotion()
  const loop = (duration: number) => ({ duration, repeat: Infinity, ease: 'linear' as const })
  return (
    <section className="dark-card radar">
      <div className="section-line">
        <h2 className="meta">Fig. 04 · {title}</h2>
        <span className="eyebrow">
          {labels.lock} · {ratio}%
        </span>
      </div>
      <div className="radar-graphic">
        <svg viewBox="0 0 340 340" role="img" aria-label={`${title} · ${ratio}%`}>
          <defs>
            <linearGradient id={id} x1="0" x2="1" y1="0" y2="0">
              <stop stopColor="#d9381e" stopOpacity=".02" />
              <stop offset="1" stopColor="#d9381e" stopOpacity=".34" />
            </linearGradient>
          </defs>
          <path d="M16 170 H324 M170 16 V324" className="radar-crosshair" />
          <motion.g
            data-radar-sweep
            style={rotationOrigin}
            initial={{ rotate: 0 }}
            animate={reduced ? undefined : { rotate: 360 }}
            transition={loop(16)}
          >
            <path d="M 170 170 L 170 18 A 152 152 0 0 1 268 54 Z" fill={`url(#${id})`} />
          </motion.g>
          <motion.circle
            cx="170"
            cy="170"
            r="152"
            className="radar-ring radar-ring--outer"
            animate={reduced ? undefined : { strokeDashoffset: [0, -955] }}
            transition={loop(80)}
          />
          <circle cx="170" cy="170" r="114" className="radar-ring" />
          <circle cx="170" cy="170" r="76" className="radar-ring radar-ring--inner" />
          {ratio > 0 && (
            <motion.circle
              cx="170"
              cy="170"
              r="76"
              pathLength="100"
              className="radar-progress"
              style={rotationOrigin}
              transform="rotate(-90 170 170)"
              initial={false}
              animate={{ strokeDasharray: `${ratio} 100` }}
              transition={{ duration: 0.65 }}
            />
          )}
          <motion.circle
            cx="170"
            cy="170"
            r="46"
            className="radar-halo"
            animate={reduced ? undefined : { r: [46, 55, 46], opacity: [0.18, 0.38, 0.18] }}
            transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
          />
          <circle cx="170" cy="170" r="39" className="radar-core" />
          <motion.g
            className="radar-satellite"
            style={rotationOrigin}
            initial={{ rotate: -18 }}
            animate={reduced ? undefined : { rotate: 342 }}
            transition={loop(26)}
          >
            <circle cx="284" cy="170" r="6" />
            <circle cx="284" cy="170" r="3.2" />
          </motion.g>
          <motion.g
            className="radar-satellite radar-satellite--signal"
            style={rotationOrigin}
            initial={{ rotate: 105 }}
            animate={reduced ? undefined : { rotate: 465 }}
            transition={loop(35)}
          >
            <circle cx="322" cy="170" r="6" />
            <circle cx="322" cy="170" r="3.2" />
          </motion.g>
          <text x="170" y="35" textAnchor="middle">
            {labels.vision}
          </text>
          <text x="170" y="73" textAnchor="middle">
            {labels.year}
          </text>
          <text x="170" y="111" textAnchor="middle">
            {labels.month}
          </text>
          <foreignObject x="137" y="141" width="66" height="58">
            <span className="radar-core-label meta">{labels.leverCore}</span>
          </foreignObject>
        </svg>
      </div>
    </section>
  )
}
