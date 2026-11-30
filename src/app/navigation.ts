import { createElement, useSyncExternalStore, type ComponentProps } from 'react'
import { chapters, phases, type Chapter, type Phase } from '../domain/protocol'
import { localeCodes, type Locale } from '../i18n/locales'

export type Route =
  | { act: 'home' }
  | { act: 'mind'; chapter: Chapter }
  | { act: 'protocol'; phase: Phase }
  | { act: 'game'; sample?: boolean; archiveId?: string }

const prefixedLocales = new Set<string>(localeCodes.filter((code) => code !== 'en'))

const subscribers = new Set<() => void>()
const subscribe = (callback: () => void) => {
  subscribers.add(callback)
  return () => {
    subscribers.delete(callback)
  }
}
const locationPath = () => location.pathname.replace(/\/$/, '') || '/'
const notify = () => subscribers.forEach((callback) => callback())
window.addEventListener('popstate', notify)

export function parseUrlLocale(path: string): Locale | null {
  const first = path.replace(/\/$/, '').split('/')[1]
  return first && prefixedLocales.has(first) ? (first as Locale) : null
}

export function stripLocalePrefix(path: string): string {
  const normalized = path.replace(/\/$/, '') || '/'
  const locale = parseUrlLocale(normalized)
  if (!locale) return normalized
  return normalized.slice(locale.length + 1) || '/'
}

export function baseHref(route: Route) {
  switch (route.act) {
    case 'home':
      return '/'
    case 'mind':
      return `/mind/${route.chapter}`
    case 'protocol':
      return `/protocol/${route.phase}`
    case 'game':
      return route.sample
        ? '/game/sample'
        : route.archiveId
          ? `/game/archive/${route.archiveId}`
          : '/game'
  }
}

export function localizedHref(route: Route, locale: Locale | null) {
  const base = baseHref(route)
  if (!locale || locale === 'en') return base
  return base === '/' ? `/${locale}` : `/${locale}${base}`
}

export function href(route: Route) {
  return localizedHref(route, parseUrlLocale(locationPath()))
}

export function navigate(route: Route) {
  const target = href(route)
  if (target === locationPath()) return
  history.pushState(null, '', target)
  notify()
  window.scrollTo(0, 0)
  requestAnimationFrame(() =>
    document.querySelector<HTMLElement>('main')?.focus({ preventScroll: true }),
  )
}

export function replaceUrlLocale(nextLocale: Locale) {
  const currentPath = locationPath()
  if (!parseUrlLocale(currentPath)) return
  const route = parseRoute(currentPath)
  const target = localizedHref(route, nextLocale)
  if (target === currentPath) return
  history.replaceState(null, '', target)
  notify()
}

export function Link({ to, ...props }: Omit<ComponentProps<'a'>, 'href'> & { to: Route }) {
  return createElement('a', {
    ...props,
    href: href(to),
    onClick: (event: React.MouseEvent<HTMLAnchorElement>) => {
      props.onClick?.(event)
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey ||
        props.target
      )
        return
      event.preventDefault()
      navigate(to)
    },
  })
}

export function parseRoute(path: string): Route {
  const stripped = stripLocalePrefix(path)
  const [, act, segment, extra, remainder] = stripped.split('/')
  if (
    act === 'game' &&
    segment === 'archive' &&
    extra &&
    !remainder &&
    /^[0-9a-f-]{36}$/i.test(extra)
  )
    return { act, archiveId: extra }
  if (extra !== undefined) return { act: 'home' }
  if (act === 'mind')
    return { act, chapter: chapters.find((chapter) => chapter === segment) ?? chapters[0] }
  if (act === 'protocol')
    return { act, phase: phases.find((phase) => phase === segment) ?? phases[0] }
  if (act === 'game') return { act, sample: segment === 'sample' }
  return { act: 'home' }
}

export function useRoute() {
  return parseRoute(useSyncExternalStore(subscribe, locationPath))
}

export function useUrlLocale() {
  return parseUrlLocale(useSyncExternalStore(subscribe, locationPath))
}
