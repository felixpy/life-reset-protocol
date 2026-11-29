import type { Route } from '../app/navigation'
import { chapters, prompts, type PromptId } from '../domain/protocol'
import type { Locale } from './locales'
import type { Messages } from './messages/schema'
import { getVisuals } from './messages/visuals'

const cjkFonts = {
  zh: {
    code: 'SC',
    styles: () =>
      Promise.all([
        import('@fontsource/noto-sans-sc/400.css'),
        import('@fontsource/noto-serif-sc/700.css'),
      ]),
  },
  ja: {
    code: 'JP',
    styles: () =>
      Promise.all([
        import('@fontsource/noto-sans-jp/400.css'),
        import('@fontsource/noto-serif-jp/700.css'),
      ]),
  },
  ko: {
    code: 'KR',
    styles: () =>
      Promise.all([
        import('@fontsource/noto-sans-kr/400.css'),
        import('@fontsource/noto-serif-kr/700.css'),
      ]),
  },
}

function fontSpec(locale: Locale) {
  return locale === 'zh' || locale === 'ja' || locale === 'ko' ? cjkFonts[locale] : undefined
}

export async function loadLocaleFontStyles(locale: Locale) {
  await fontSpec(locale)?.styles()
}

function glyphs(parts: unknown[]) {
  return [
    ...new Set(
      parts
        .flatMap(function strings(value): string[] {
          if (typeof value === 'string') return [value]
          if (value && typeof value === 'object') return Object.values(value).flatMap(strings)
          return []
        })
        .join(''),
    ),
  ].join('')
}

function textOnRoute(m: Messages, route: Route, prompt: PromptId) {
  switch (route.act) {
    case 'home':
      return {
        body: [m.home],
        serif: [m.home.title, m.home.quote, m.home.acts.map(({ title }) => title)],
      }
    case 'mind': {
      const chapter = m.mind.chapters[chapters.indexOf(route.chapter)]
      return {
        body: [chapter, m.mind.chapters.map(({ tab }) => tab), m.mind.figures],
        serif: [
          chapter.title,
          chapter.insight,
          route.chapter === 'motives' && m.mind.motives.map((item) => item[1]),
          route.chapter === 'ego-stages' && m.mind.stages.map((item) => item[0]),
        ],
      }
    }
    case 'protocol': {
      const question = m.protocol.prompts[prompts.indexOf(prompt)]
      const title =
        route.phase === 'morning'
          ? question[0]
          : route.phase === 'daytime'
            ? m.protocol.dayTitle
            : m.protocol.nightTitle
      return {
        body: [
          m.protocol.phases,
          m.protocol.short,
          question,
          m.protocol.interrupts,
          m.protocol.walkPrompts,
          m.protocol.synthesis,
          m.protocol.dailyHint,
        ],
        serif: [title, route.phase === 'daytime' && m.protocol.walkPrompts],
      }
    }
    case 'game':
      return {
        body: [m.game],
        serif: [m.game.title, m.game.mobileTitle, route.sample && m.game.demo],
      }
  }
}

export async function prepareLocaleFonts(
  locale: Locale,
  messages: Messages,
  route: Route,
  prompt: PromptId = 'q1',
) {
  if (!document.fonts) return
  const { body, serif } = textOnRoute(messages, route, prompt)
  const visual = getVisuals(locale)
  const captions =
    route.act === 'mind'
      ? [visual.trajectory, visual.motives, visual.orbit, visual.stages, visual.feedback]
      : route.act === 'game'
        ? [visual.game]
        : []
  const displayGlyphs = glyphs(serif)
  const bodyGlyphs = glyphs([
    body,
    serif,
    captions,
    messages.home.acts.map(({ title }) => title),
    messages.ui.source,
    messages.ui.builtBy,
  ])
  const cjk = fontSpec(locale)
  if (cjk) {
    try {
      await cjk.styles()
    } catch {
      return
    }
  }
  await Promise.allSettled([
    document.fonts.load(
      cjk ? `700 1em "Noto Serif ${cjk.code}"` : '400 1em "Instrument Serif"',
      displayGlyphs,
    ),
    document.fonts.load(
      cjk ? `400 1em "Noto Sans ${cjk.code}"` : '400 1em "Inter Variable"',
      bodyGlyphs,
    ),
    document.fonts.load('500 1em "IBM Plex Mono"', 'ONEDAY 0123456789'),
    document.fonts.load('600 1em "IBM Plex Mono"', 'ONEDAY 0123456789'),
    document.fonts.load('italic 400 1em "Instrument Serif"', displayGlyphs),
  ])
}
