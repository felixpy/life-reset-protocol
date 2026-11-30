import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { Link, type Route } from '../../app/navigation'
import type { Messages } from '../../i18n'
import { heroImage, heroImageAvifSrcSet, heroImageWebpSrcSet } from '../../ui/paths'

export function Home({ m, resume, answered }: { m: Messages; resume: Route; answered: number }) {
  const firstChapter: Route = { act: 'mind', chapter: 'identity' }
  const options: Route[] = [firstChapter, resume, { act: 'game', sample: true }]

  return (
    <main id="content" tabIndex={-1} className="home">
      <section className="hero">
        <picture className="hero-picture">
          <source
            type="image/avif"
            srcSet={heroImageAvifSrcSet}
            sizes="(max-width: 767px) 100vw, min(100vw, 1440px)"
          />
          <source
            type="image/webp"
            srcSet={heroImageWebpSrcSet}
            sizes="(max-width: 767px) 100vw, min(100vw, 1440px)"
          />
          <img
            className="hero-art"
            src={heroImage}
            alt="Classical engraving artwork framing the One-Day Reset protocol"
            width={1408}
            height={768}
            decoding="async"
            fetchPriority="high"
          />
        </picture>
        <div className="shell hero-content">
          <h1>
            {m.home.title.map((line) => (
              <span key={line}>{line}</span>
            ))}
          </h1>
          <p className="desktop-only">{m.home.lead}</p>
          <p className="mobile-only">{m.home.mobileLead}</p>
          <div className="hero-actions">
            <Link className="pill" to={resume}>
              {answered ? m.ui.resume : m.ui.start}
              <ArrowUpRight size={16} />
            </Link>
            <Link className="pill pill--outline" to={firstChapter}>
              {m.ui.models}
              <span className="meta">{m.ui.minute}</span>
            </Link>
          </div>
        </div>
        <div className="shell hero-bottom desktop-only">
          <div>
            <p>{m.home.quote}</p>
            <Link className="meta" to={resume}>
              {m.ui.local} · {String(answered).padStart(2, '0')}/14
            </Link>
          </div>
        </div>
      </section>
      <section className="shell acts-index" aria-label={m.ui.navigation}>
        {m.home.acts.map((act, index) => (
          <Link key={act.tag} className="act-entry" to={options[index]}>
            <div className="act-meta meta">
              <span>{act.tag}</span>
              <span className="desktop-only">0{index + 1}</span>
            </div>
            <h2>{act.title}</h2>
            <p className="desktop-only">{act.summary}</p>
            <p className="mobile-only">{act.mobile}</p>
            <span className="act-action">
              {act.action} <ArrowRight size={14} />
            </span>
            <ArrowRight className="act-arrow mobile-only" size={16} />
          </Link>
        ))}
      </section>
    </main>
  )
}
