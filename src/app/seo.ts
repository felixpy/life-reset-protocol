import { useEffect } from 'react'
import { chapters, phases } from '../domain/protocol'
import type { Messages } from '../i18n'
import type { Locale } from '../i18n/locales'
import { ogImage } from '../ui/paths'
import { href, type Route } from './navigation'

const defaultOrigin = 'https://oneday-protocol.pages.dev'

const ogLocaleMap: Record<Locale, string> = {
  en: 'en_US',
  zh: 'zh_CN',
  ja: 'ja_JP',
  es: 'es_ES',
  fr: 'fr_FR',
  de: 'de_DE',
  ko: 'ko_KR',
}

function siteOrigin() {
  if (typeof window === 'undefined') return defaultOrigin
  const { protocol, host } = window.location
  if (host && !host.startsWith('127.0.0.1') && !host.startsWith('localhost')) {
    return `${protocol}//${host}`
  }
  return defaultOrigin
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
        inLanguage: locale,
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

export function useSeo(route: Route, locale: Locale, m: Messages) {
  useEffect(() => {
    const origin = siteOrigin()
    const path = href(route)
    const canonicalUrl = `${origin}${path}`
    const isPrivateArchive = route.act === 'game' && Boolean(route.archiveId)

    let title = 'ONE-DAY RESET — Fix Your Entire Life in One Day'
    let description =
      'A private, local-first reflection workbench combining five interactive mental models, a 14-prompt one-day protocol, and a six-part Life Game Sheet.'
    const breadcrumbs: { name: string; path: string }[] = [{ name: 'One-Day Reset', path: '/' }]

    if (route.act === 'home') {
      if (locale !== 'en') {
        title = `ONE-DAY RESET — ${m.home.title.join(' ')}`
        description = m.home.lead
      }
    } else if (route.act === 'mind') {
      const idx = chapters.indexOf(route.chapter)
      const chapter = m.mind.chapters[idx]
      title = `${chapter.tab} — ${m.home.acts[0].title} | ONE-DAY RESET`
      description = chapter.body
      breadcrumbs.push(
        { name: m.home.acts[0].title, path: '/mind/identity' },
        { name: chapter.tab, path },
      )
    } else if (route.act === 'protocol') {
      const idx = phases.indexOf(route.phase)
      const phaseTitle = m.protocol.phases[idx]
      title = `${phaseTitle} — ${m.home.acts[1].title} | ONE-DAY RESET`
      description = m.home.acts[1].summary
      breadcrumbs.push(
        { name: m.home.acts[1].title, path: '/protocol/morning' },
        { name: phaseTitle, path },
      )
    } else if (route.act === 'game') {
      const label = route.sample ? `${m.game.title} (${m.ui.demo})` : m.game.title
      title = `${label} | ONE-DAY RESET`
      description = m.home.acts[2].summary
      breadcrumbs.push({ name: m.home.acts[2].title, path: '/game' })
      if (route.sample) {
        breadcrumbs.push({ name: m.ui.demo, path })
      }
    }

    document.title = title
    setMeta('name', 'description', description)
    setMeta(
      'name',
      'robots',
      isPrivateArchive
        ? 'noindex, nofollow'
        : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    )
    setCanonical(canonicalUrl)

    const ogImageUrl = `${origin}${ogImage}`
    setMeta('property', 'og:title', title)
    setMeta('property', 'og:description', description)
    setMeta('property', 'og:url', canonicalUrl)
    setMeta('property', 'og:locale', ogLocaleMap[locale])
    setMeta('property', 'og:image', ogImageUrl)
    setMeta('name', 'twitter:title', title)
    setMeta('name', 'twitter:description', description)
    setMeta('name', 'twitter:image', ogImageUrl)

    setRouteJsonLd(origin, canonicalUrl, title, description, locale, breadcrumbs)
  }, [route, locale, m])
}
