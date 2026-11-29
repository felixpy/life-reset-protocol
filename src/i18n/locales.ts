export const localeCodes = ['en', 'zh', 'ja', 'es', 'fr', 'de', 'ko'] as const
export type Locale = (typeof localeCodes)[number]
export const locales = {
  en: { tag: 'en', label: 'English', short: 'EN' },
  zh: { tag: 'zh-Hans', label: '简体中文', short: '中文' },
  ja: { tag: 'ja', label: '日本語', short: 'JA' },
  es: { tag: 'es', label: 'Español', short: 'ES' },
  fr: { tag: 'fr', label: 'Français', short: 'FR' },
  de: { tag: 'de', label: 'Deutsch', short: 'DE' },
  ko: { tag: 'ko', label: '한국어', short: 'KO' },
} satisfies Record<Locale, { tag: string; label: string; short: string }>
