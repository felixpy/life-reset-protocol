import { useEffect, useLayoutEffect, useState } from 'react'
import { en } from './messages/en'
import { locales, type Locale } from './locales'
import type { Messages } from './messages/schema'
import { warmLocaleFonts } from './fonts'

const cache: Partial<Record<Locale, Messages>> = { en }
const pending: Partial<Record<Locale, Promise<Messages>>> = {}

const loaders: Record<Exclude<Locale, 'en'>, () => Promise<Messages>> = {
  zh: () => import('./messages/zh').then((mod) => mod.zh),
  ja: () => import('./messages/ja').then((mod) => mod.ja),
  es: () => import('./messages/es').then((mod) => mod.es),
  fr: () => import('./messages/fr').then((mod) => mod.fr),
  de: () => import('./messages/de').then((mod) => mod.de),
  ko: () => import('./messages/ko').then((mod) => mod.ko),
}

export function getCachedMessages(locale: Locale): Messages {
  return cache[locale] ?? en
}

export function ensureLocaleMessages(locale: Locale): Promise<Messages> {
  const existing = cache[locale]
  if (existing) return Promise.resolve(existing)
  const inFlight = pending[locale]
  if (inFlight) return inFlight
  if (locale === 'en') return Promise.resolve(en)
  const request = loaders[locale]().then((messages) => {
    cache[locale] = messages
    delete pending[locale]
    return messages
  })
  pending[locale] = request
  return request
}

export function prefetchLocale(locale: Locale) {
  if (locale !== 'en' && !cache[locale]) {
    void ensureLocaleMessages(locale).catch(() => undefined)
  }
  warmLocaleFonts(locale)
}

export function useMessages(locale: Locale): Messages {
  const [messages, setMessages] = useState<Messages>(() => getCachedMessages(locale))

  useEffect(() => {
    if (cache[locale]) return
    let active = true
    void ensureLocaleMessages(locale).then((loaded) => {
      if (active) setMessages(loaded)
    })
    return () => {
      active = false
    }
  }, [locale])

  useLayoutEffect(() => {
    document.documentElement.lang = locales[locale].tag
    warmLocaleFonts(locale)
  }, [locale])

  return cache[locale] ?? messages
}

export type { Messages }
