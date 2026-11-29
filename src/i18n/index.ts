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
import { loadLocaleFontStyles } from './fonts'

const translated: Record<Locale, Messages> = { en, zh, ja, es, fr, de, ko }
export const getMessages = (locale: Locale): Messages => translated[locale]

export function useMessages(locale: Locale) {
  useLayoutEffect(() => {
    document.documentElement.lang = locales[locale].tag
    void loadLocaleFontStyles(locale).catch(() => undefined)
  }, [locale])
  return getMessages(locale)
}

export type { Messages }
