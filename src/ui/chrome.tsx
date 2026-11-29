import { useState, type ReactNode } from 'react'
import { ArrowUpRight, BookOpen, Gamepad2, Globe2, House, PenLine, Check } from 'lucide-react'
import { Link, type Route } from '../app/navigation'
import { localeCodes, locales, type Locale } from '../i18n/locales'
import type { Messages } from '../i18n'
import { Sheet } from './dialog'
import { authorImage, brand, essay, maker, makerImage, source } from './paths'

const acts = [
  { key: 'home', icon: House },
  { key: 'mind', icon: BookOpen },
  { key: 'protocol', icon: PenLine },
  { key: 'game', icon: Gamepad2 },
] as const

export function actRoute(act: Route['act'], resume: Route): Route {
  if (act === 'mind') return { act, chapter: 'identity' }
  if (act === 'protocol') return resume
  return { act }
}

export function Header({
  route,
  resume,
  locale,
  setLocale,
  m,
  extras,
  mode = 'light',
}: {
  route: Route
  resume: Route
  locale: Locale
  setLocale: (locale: Locale) => void
  m: Messages
  extras?: ReactNode
  mode?: 'light' | 'dark' | 'hero'
}) {
  const [open, setOpen] = useState(false)
  return (
    <header className={`top-header no-print top-header--${mode}`}>
      <div className="shell header-grid">
        <Link to={{ act: 'home' }} className="wordmark">
          <span className="signal-dot" />
          {brand}
        </Link>
        <nav aria-label={m.ui.navigation} className="desktop-nav">
          {acts.slice(1).map(({ key }, index) => (
            <Link
              key={key}
              to={actRoute(key, resume)}
              aria-current={route.act === key ? 'page' : undefined}
            >
              {['I', 'II', 'III'][index]}. {m.home.acts[index].title}
            </Link>
          ))}
        </nav>
        <div className="header-tools">
          <button
            type="button"
            className="language-button"
            aria-label={m.ui.language}
            aria-expanded={open}
            onClick={() => setOpen(true)}
          >
            <Globe2 size={13} /> {locales[locale].short} <span aria-hidden="true">⌄</span>
          </button>
          {extras}
        </div>
      </div>
      {open && (
        <Sheet
          variant="language"
          title={`${m.ui.language} · ${localeCodes.length}`}
          closeLabel={m.ui.close}
          onClose={() => setOpen(false)}
        >
          <div className="language-list">
            {localeCodes.map((code) => (
              <button
                key={code}
                type="button"
                lang={locales[code].tag}
                aria-pressed={code === locale}
                onClick={() => {
                  setLocale(code)
                  setOpen(false)
                }}
              >
                <span className="meta">{code.toUpperCase()}</span>
                {locales[code].label}
                {code === locale && <Check size={14} aria-hidden="true" />}
              </button>
            ))}
          </div>
        </Sheet>
      )}
    </header>
  )
}

export function MobileNav({ route, resume, m }: { route: Route; resume: Route; m: Messages }) {
  return (
    <nav className="bottom-nav no-print" aria-label={m.ui.navigation}>
      {acts.map(({ key, icon: Icon }) => (
        <Link
          key={key}
          to={actRoute(key, resume)}
          aria-current={key === route.act ? 'page' : undefined}
        >
          <Icon size={17} aria-hidden="true" />
          <span>{m.ui[key]}</span>
        </Link>
      ))}
    </nav>
  )
}

export function Footer({ m, full = false }: { m: Messages; full?: boolean }) {
  return (
    <footer className={`source-footer no-print${full ? ' source-footer--home' : ''}`}>
      <div className="shell source-inner">
        <div className="source-author">
          <img src={authorImage} alt="" width="44" height="44" />
          <div>
            <div className="source-credit">
              Dan Koe <span className="signal-dot" /> <span>{m.ui.original}</span>
            </div>
            <div className="source-title" lang="en">
              {essay}
            </div>
          </div>
        </div>
        <div className="source-actions">
          {full && <span className="source-url">{source.slice(8)}</span>}
          <a className="pill source-link" href={source} target="_blank" rel="noreferrer">
            <span aria-hidden="true">𝕏</span>
            <span className="desktop-only">{m.ui.source}</span>
            <span className="mobile-only">{m.ui.read}</span>
            <ArrowUpRight size={13} />
          </a>
          {full && (
            <a className="maker-credit" href={maker} target="_blank" rel="noreferrer">
              <img src={makerImage} alt="" width="22" height="22" /> {m.ui.builtBy} @gofelixpy{' '}
              <ArrowUpRight size={12} />
            </a>
          )}
        </div>
      </div>
    </footer>
  )
}
