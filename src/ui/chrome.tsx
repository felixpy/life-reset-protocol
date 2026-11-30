import { Suspense, lazy, useState, type ReactNode } from 'react'
import {
  ArrowUpRight,
  BadgeCheck,
  BookOpen,
  Check,
  ChevronDown,
  Compass,
  Globe2,
  PenLine,
  Target,
} from 'lucide-react'
import { Link, type Route } from '../app/navigation'
import { localeCodes, locales, type Locale } from '../i18n/locales'
import { ensureLocaleMessages, prefetchLocale, type Messages } from '../i18n'
import {
  author,
  authorImage,
  authorImageAvif,
  authorImageWebp,
  brand,
  essay,
  maker,
  makerImage,
  makerImageAvif,
  makerImageWebp,
  source,
} from './paths'

const loadDialog = () => import('./dialog')
const Sheet = lazy(() => loadDialog().then((mod) => ({ default: mod.Sheet })))

const acts = [
  { key: 'home', icon: Compass },
  { key: 'mind', icon: BookOpen },
  { key: 'protocol', icon: PenLine },
  { key: 'game', icon: Target },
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
  pageTools,
  mode = 'light',
}: {
  route: Route
  resume: Route
  locale: Locale
  setLocale: (locale: Locale) => void
  m: Messages
  extras?: ReactNode
  pageTools?: ReactNode
  mode?: 'light' | 'dark' | 'hero'
}) {
  const [open, setOpen] = useState(false)

  function openSheet() {
    setOpen(true)
    for (const code of localeCodes) {
      if (code !== locale) {
        void ensureLocaleMessages(code).catch(() => undefined)
      }
    }
  }

  function choose(code: Locale) {
    if (code === locale) {
      setOpen(false)
      return
    }
    prefetchLocale(code)
    setLocale(code)
    setOpen(false)
  }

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
          {pageTools && <div className="header-page-tools">{pageTools}</div>}
          <button
            type="button"
            className="language-button"
            aria-label={m.ui.language}
            aria-expanded={open}
            aria-haspopup="dialog"
            onPointerEnter={() => void loadDialog()}
            onFocus={() => void loadDialog()}
            onClick={openSheet}
          >
            <Globe2 size={14} className="language-icon" aria-hidden="true" />
            <span className="language-code">{locales[locale].short}</span>
            <ChevronDown size={13} className="language-chevron" aria-hidden="true" />
          </button>
          {extras}
        </div>
      </div>
      {open && (
        <Suspense fallback={null}>
          <Sheet
            open={open}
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
                  onPointerEnter={() => prefetchLocale(code)}
                  onFocus={() => prefetchLocale(code)}
                  onClick={() => choose(code)}
                >
                  <span className="meta">{code.toUpperCase()}</span>
                  {locales[code].label}
                  {code === locale && <Check size={14} aria-hidden="true" />}
                </button>
              ))}
            </div>
          </Sheet>
        </Suspense>
      )}
    </header>
  )
}

export function MobileNav({ route, resume, m }: { route: Route; resume: Route; m: Messages }) {
  return (
    <nav className="bottom-nav no-print" aria-label={m.ui.navigation}>
      {acts.map(({ key, icon: Icon }, index) => (
        <Link
          key={key}
          to={actRoute(key, resume)}
          aria-current={key === route.act ? 'page' : undefined}
        >
          <Icon size={17} aria-hidden="true" />
          <span>{index === 0 ? m.ui.home : m.home.acts[index - 1].title}</span>
        </Link>
      ))}
    </nav>
  )
}

export function Footer({ m, full = false }: { m: Messages; full?: boolean }) {
  return (
    <footer className={`source-footer no-print${full ? ' source-footer--home' : ''}`}>
      <div className="shell source-inner">
        <a
          className="source-author"
          href={author}
          target="_blank"
          rel="noreferrer"
          aria-label="Dan Koe (@thedankoe)"
        >
          <picture className="avatar-picture">
            <source type="image/avif" srcSet={authorImageAvif} />
            <source type="image/webp" srcSet={authorImageWebp} />
            <img src={authorImage} alt="" width={44} height={44} loading="lazy" decoding="async" />
          </picture>
          <div>
            <div className="source-credit">
              <strong>Dan Koe</strong>
              <BadgeCheck size={14} aria-hidden="true" />
              <span>@thedankoe</span>
            </div>
            <div className="source-title" lang="en">
              {essay}
            </div>
          </div>
        </a>
        <div className="source-actions">
          {full && <span className="source-url">{source.slice(8)}</span>}
          <a className="pill source-link" href={source} target="_blank" rel="noreferrer">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
            </svg>
            <span>{m.ui.source}</span>
            <ArrowUpRight size={13} />
          </a>
          <a className="maker-credit" href={maker} target="_blank" rel="noreferrer">
            <picture className="avatar-picture">
              <source type="image/avif" srcSet={makerImageAvif} />
              <source type="image/webp" srcSet={makerImageWebp} />
              <img src={makerImage} alt="" width={22} height={22} loading="lazy" decoding="async" />
            </picture>
            <span>
              {m.ui.builtBy} <strong>@gofelixpy</strong>
            </span>
            <ArrowUpRight size={12} />
          </a>
        </div>
      </div>
    </footer>
  )
}
