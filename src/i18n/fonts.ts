import type { Locale } from './locales'

const cjkFontQueries: Partial<Record<Locale, { family: string; sample: string }>> = {
  zh: { family: '700 1em "Noto Serif SC"', sample: '重启人生' },
  ja: { family: '700 1em "Noto Serif JP"', sample: '一日で人生' },
  ko: { family: '700 1em "Noto Serif KR"', sample: '하루 만에' },
}

const warmed = new Set<Locale>()

/**
 * Triggers non-blocking background loading of a locale's display font.
 * Never awaited on the UI interaction path so switching languages stays instant.
 */
export function warmLocaleFonts(locale: Locale) {
  if (warmed.has(locale) || typeof document === 'undefined' || !document.fonts) return
  warmed.add(locale)
  const spec = cjkFontQueries[locale]
  if (spec) {
    void document.fonts.load(spec.family, spec.sample).catch(() => {
      warmed.delete(locale)
    })
  }
}
