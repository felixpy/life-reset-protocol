import { useLayoutEffect } from 'react'
import { en } from './messages/en'
import { zh } from './messages/zh'
import { ja } from './messages/ja'
import { es } from './messages/es'
import { fr } from './messages/fr'
import { de } from './messages/de'
import { ko } from './messages/ko'
import { locales, type Locale } from './locales'
import type { Messages } from './messages/schema'

const translated: Record<Locale, Messages> = { en, zh, ja, es, fr, de, ko }
export const getMessages = (locale: Locale): Messages => translated[locale]

const fonts = {
  zh: () =>
    Promise.all([
      import('@fontsource/noto-sans-sc/400.css'),
      import('@fontsource/noto-serif-sc/700.css'),
    ]),
  ja: () =>
    Promise.all([
      import('@fontsource/noto-sans-jp/400.css'),
      import('@fontsource/noto-serif-jp/700.css'),
    ]),
  ko: () =>
    Promise.all([
      import('@fontsource/noto-sans-kr/400.css'),
      import('@fontsource/noto-serif-kr/700.css'),
    ]),
}

export function useMessages(locale: Locale) {
  useLayoutEffect(() => {
    document.documentElement.lang = locales[locale].tag
    if (locale === 'zh' || locale === 'ja' || locale === 'ko') {
      void fonts[locale]().catch(() => undefined)
    }
  }, [locale])
  return getMessages(locale)
}

export type { Messages }
