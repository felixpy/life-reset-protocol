import { useEffect } from 'react'
import { chapters, phases } from '../domain/protocol'
import type { Messages } from '../i18n'
import { localeCodes, locales, type Locale } from '../i18n/locales'
import { ogImageFor } from '../ui/paths'
import { baseHref, localizedHref, type Route } from './navigation'

export const SITE_ORIGIN = 'https://oneday-protocol.pages.dev'

export const ogLocaleMap: Record<Locale, string> = {
  en: 'en_US',
  zh: 'zh_CN',
  ja: 'ja_JP',
  es: 'es_ES',
  fr: 'fr_FR',
  de: 'de_DE',
  ko: 'ko_KR',
}

const englishRouteCopy: Record<string, { title: string; description: string }> = {
  '/': {
    title: 'ONE-DAY RESET — Fix Your Entire Life in One Day',
    description:
      'A private, local-first life reset protocol and reflection workbench with five interactive mental models, 14 self-reflection prompts, and a Life Game Sheet.',
  },
  '/mind/identity': {
    title: 'Identity Before Action — Mental Model I | ONE-DAY RESET',
    description:
      'Why lasting habit change depends on identity shift rather than willpower alone. Interactive trajectory model and field note from Act I of One-Day Reset.',
  },
  '/mind/motives': {
    title: 'Hidden Motives — Mental Model II | ONE-DAY RESET',
    description:
      'Uncover the unconscious goals hidden behind procrastination and comfort habits with an interactive teleological lens model from One-Day Reset.',
  },
  '/mind/identity-loop': {
    title: 'The Identity Loop — Mental Model III | ONE-DAY RESET',
    description:
      'See how self-reinforcing behavioral loops protect a familiar identity, and practice breaking the cycle between perception and reflex in One-Day Reset.',
  },
  '/mind/ego-stages': {
    title: 'Ego Development Stages — Mental Model IV | ONE-DAY RESET',
    description:
      'Explore nine stages of adult ego development from survival compliance to self-authorship and integration with an interactive stage map in One-Day Reset.',
  },
  '/mind/feedback': {
    title: 'Cybernetic Feedback — Mental Model V | ONE-DAY RESET',
    description:
      'Treat intelligence as steering toward a goal vector through rapid sense-and-adjust loops rather than quitting at the first obstacle in One-Day Reset.',
  },
  '/protocol/morning': {
    title: 'Morning Excavation — 14 Reflection Prompts | ONE-DAY RESET',
    description:
      'Work through 14 guided morning self-reflection prompts to surface quiet dissatisfaction, draft your anti-vision, and clarify your future identity privately.',
  },
  '/protocol/daytime': {
    title: 'Daytime Pattern Interrupts & .ics Reminders | ONE-DAY RESET',
    description:
      'Break autopilot with six timed daytime check-in prompts, commute walk questions, and downloadable .ics calendar reminders saved privately in your browser.',
  },
  '/protocol/evening': {
    title: 'Evening Synthesis — Vision & Anti-Vision | ONE-DAY RESET',
    description:
      'Distill a full day of reflection into your core enemy, anti-vision worksheet, one-year mission, monthly project, and up to three daily time-blocked levers.',
  },
  '/game': {
    title: 'Life Game Sheet — Personal Action Plan | ONE-DAY RESET',
    description:
      'Turn reflection into a six-part Life Game Sheet tracking vision, anti-vision floor, yearly mission, monthly sprint, daily levers, and rules—stored locally.',
  },
  '/game/sample': {
    title: 'Sample Life Game Sheet — Reset Template | ONE-DAY RESET',
    description:
      'Preview a complete example of a six-part Life Game Sheet template with vision, anti-vision, 1-year mission, 30-day sprint, daily actions, and boundaries.',
  },
}

function siteOrigin() {
  if (typeof window === 'undefined') return SITE_ORIGIN
  const { protocol, host } = window.location
  if (host && !host.startsWith('127.0.0.1') && !host.startsWith('localhost')) {
    return `${protocol}//${host}`
  }
  return SITE_ORIGIN
}

function setMeta(attr: 'name' | 'property', key: string, value: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.setAttribute('content', value)
}

function setCanonical(url: string) {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (!link) {
    link = document.createElement('link')
    link.setAttribute('rel', 'canonical')
    document.head.appendChild(link)
  }
  link.setAttribute('href', url)
}

function setHreflangLinks(origin: string, route: Route, isPrivateArchive: boolean) {
  document.head.querySelectorAll('link[rel="alternate"][hreflang]').forEach((node) => node.remove())
  if (isPrivateArchive) return
  for (const code of localeCodes) {
    const link = document.createElement('link')
    link.rel = 'alternate'
    link.hreflang = locales[code].tag
    link.href = `${origin}${localizedHref(route, code)}`
    document.head.appendChild(link)
  }
  const xDefault = document.createElement('link')
  xDefault.rel = 'alternate'
  xDefault.hreflang = 'x-default'
  xDefault.href = `${origin}${baseHref(route)}`
  document.head.appendChild(xDefault)
}

export function buildRouteSeo(route: Route, locale: Locale, m: Messages) {
  const basePath = baseHref(route)
  const path = localizedHref(route, locale)
  const isPrivateArchive = route.act === 'game' && Boolean(route.archiveId)
  const breadcrumbs: { name: string; path: string }[] = [
    { name: 'One-Day Reset', path: localizedHref({ act: 'home' }, locale) },
  ]

  let title = englishRouteCopy['/'].title
  let description = englishRouteCopy['/'].description

  if (route.act === 'home') {
    if (locale !== 'en') {
      title = `ONE-DAY RESET — ${m.home.title.join(' ')}`
      description = m.home.lead
    }
  } else if (route.act === 'mind') {
    const idx = chapters.indexOf(route.chapter)
    const chapter = m.mind.chapters[idx]
    const enMeta = englishRouteCopy[basePath]
    title =
      locale === 'en' && enMeta
        ? enMeta.title
        : `${chapter.tab} — ${m.home.acts[0].title} | ONE-DAY RESET`
    description = locale === 'en' && enMeta ? enMeta.description : chapter.body
    breadcrumbs.push(
      {
        name: m.home.acts[0].title,
        path: localizedHref({ act: 'mind', chapter: 'identity' }, locale),
      },
      { name: chapter.tab, path },
    )
  } else if (route.act === 'protocol') {
    const idx = phases.indexOf(route.phase)
    const phaseTitle = m.protocol.phases[idx]
    const enMeta = englishRouteCopy[basePath]
    title =
      locale === 'en' && enMeta
        ? enMeta.title
        : `${phaseTitle} — ${m.home.acts[1].title} | ONE-DAY RESET`
    description = locale === 'en' && enMeta ? enMeta.description : m.home.acts[1].summary
    breadcrumbs.push(
      {
        name: m.home.acts[1].title,
        path: localizedHref({ act: 'protocol', phase: 'morning' }, locale),
      },
      { name: phaseTitle, path },
    )
  } else if (route.act === 'game') {
    const enMeta = englishRouteCopy[basePath]
    const label = route.sample ? `${m.game.title} (${m.ui.demo})` : m.game.title
    title = locale === 'en' && enMeta ? enMeta.title : `${label} | ONE-DAY RESET`
    description = locale === 'en' && enMeta ? enMeta.description : m.home.acts[2].summary
    breadcrumbs.push({
      name: m.home.acts[2].title,
      path: localizedHref({ act: 'game' }, locale),
    })
    if (route.sample) {
      breadcrumbs.push({ name: m.ui.demo, path })
    }
  }

  return { path, title, description, isPrivateArchive, breadcrumbs }
}

function setRouteJsonLd(
  origin: string,
  canonicalUrl: string,
  title: string,
  description: string,
  locale: Locale,
  breadcrumbs: { name: string; path: string }[],
) {
  const id = 'route-seo-jsonld'
  let script = document.getElementById(id) as HTMLScriptElement | null
  if (!script) {
    script = document.createElement('script')
    script.id = id
    script.type = 'application/ld+json'
    document.head.appendChild(script)
  }
  const graph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': `${canonicalUrl}#webpage`,
        url: canonicalUrl,
        name: title,
        description,
        inLanguage: locales[locale].tag,
        isPartOf: { '@id': `${origin}/#website` },
        breadcrumb: { '@id': `${canonicalUrl}#breadcrumb` },
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${canonicalUrl}#breadcrumb`,
        itemListElement: breadcrumbs.map((crumb, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: crumb.name,
          item: `${origin}${crumb.path}`,
        })),
      },
    ],
  }
  script.textContent = JSON.stringify(graph)
}

export function useSeo(route: Route, locale: Locale, urlLocale: Locale | null, m: Messages) {
  useEffect(() => {
    const origin = siteOrigin()
    const canonicalLocale = urlLocale ?? 'en'
    const meta = buildRouteSeo(route, locale, m)
    const canonicalPath = localizedHref(route, canonicalLocale)
    const canonicalUrl = `${origin}${canonicalPath}`

    document.title = meta.title
    setMeta('name', 'description', meta.description)
    setMeta(
      'name',
      'robots',
      meta.isPrivateArchive
        ? 'noindex, nofollow'
        : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    )
    setCanonical(canonicalUrl)
    setHreflangLinks(origin, route, meta.isPrivateArchive)

    const ogImageUrl = `${origin}${ogImageFor(locale)}`
    setMeta('property', 'og:title', meta.title)
    setMeta('property', 'og:description', meta.description)
    setMeta('property', 'og:url', canonicalUrl)
    setMeta('property', 'og:locale', ogLocaleMap[locale])
    setMeta('property', 'og:image', ogImageUrl)
    setMeta('name', 'twitter:title', meta.title)
    setMeta('name', 'twitter:description', meta.description)
    setMeta('name', 'twitter:image', ogImageUrl)

    setRouteJsonLd(origin, canonicalUrl, meta.title, meta.description, locale, meta.breadcrumbs)
  }, [route, locale, urlLocale, m])
}
