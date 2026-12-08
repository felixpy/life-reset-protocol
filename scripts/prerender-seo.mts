import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chapters, interrupts, phases } from '../src/domain/protocol.ts'
import { localeCodes, locales, type Locale } from '../src/i18n/locales.ts'
import type { Messages } from '../src/i18n/messages/schema.ts'
import { en } from '../src/i18n/messages/en.ts'
import { zh } from '../src/i18n/messages/zh.ts'
import { ja } from '../src/i18n/messages/ja.ts'
import { es } from '../src/i18n/messages/es.ts'
import { fr } from '../src/i18n/messages/fr.ts'
import { de } from '../src/i18n/messages/de.ts'
import { ko } from '../src/i18n/messages/ko.ts'

type PublicRoute =
  | { act: 'home' }
  | { act: 'mind'; chapter: (typeof chapters)[number] }
  | { act: 'protocol'; phase: (typeof phases)[number] }
  | { act: 'game'; sample?: boolean }

const ORIGIN = 'https://oneday-protocol.pages.dev'
const LASTMOD = '2026-11-30'
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DIST = path.join(ROOT, 'dist')

const allMessages: Record<Locale, Messages> = { en, zh, ja, es, fr, de, ko }

const ogLocaleMap: Record<Locale, string> = {
  en: 'en_US',
  zh: 'zh_CN',
  ja: 'ja_JP',
  es: 'es_ES',
  fr: 'fr_FR',
  de: 'de_DE',
  ko: 'ko_KR',
}

const publicRoutes: PublicRoute[] = [
  { act: 'home' },
  ...chapters.map((chapter) => ({ act: 'mind' as const, chapter })),
  ...phases.map((phase) => ({ act: 'protocol' as const, phase })),
  { act: 'game' },
  { act: 'game', sample: true },
]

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

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

function basePathOf(route: PublicRoute): string {
  switch (route.act) {
    case 'home':
      return '/'
    case 'mind':
      return `/mind/${route.chapter}`
    case 'protocol':
      return `/protocol/${route.phase}`
    case 'game':
      return route.sample ? '/game/sample' : '/game'
  }
}

function localizedPathOf(route: PublicRoute, locale: Locale): string {
  const base = basePathOf(route)
  if (locale === 'en') return base
  return base === '/' ? `/${locale}` : `/${locale}${base}`
}

function routeMeta(route: PublicRoute, locale: Locale, m: Messages) {
  const base = basePathOf(route)
  const routePath = localizedPathOf(route, locale)
  const breadcrumbs: { name: string; path: string }[] = [
    { name: 'One-Day Reset', path: localizedPathOf({ act: 'home' }, locale) },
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
    title =
      locale === 'en'
        ? englishRouteCopy[base].title
        : `${chapter.tab} — ${m.home.acts[0].title} | ONE-DAY RESET`
    description = locale === 'en' ? englishRouteCopy[base].description : chapter.body
    breadcrumbs.push(
      {
        name: m.home.acts[0].title,
        path: localizedPathOf({ act: 'mind', chapter: 'identity' }, locale),
      },
      { name: chapter.tab, path: routePath },
    )
  } else if (route.act === 'protocol') {
    const idx = phases.indexOf(route.phase)
    const phaseTitle = m.protocol.phases[idx]
    title =
      locale === 'en'
        ? englishRouteCopy[base].title
        : `${phaseTitle} — ${m.home.acts[1].title} | ONE-DAY RESET`
    description = locale === 'en' ? englishRouteCopy[base].description : m.home.acts[1].summary
    breadcrumbs.push(
      {
        name: m.home.acts[1].title,
        path: localizedPathOf({ act: 'protocol', phase: 'morning' }, locale),
      },
      { name: phaseTitle, path: routePath },
    )
  } else {
    const label = route.sample ? `${m.game.title} (${m.ui.demo})` : m.game.title
    title = locale === 'en' ? englishRouteCopy[base].title : `${label} | ONE-DAY RESET`
    description = locale === 'en' ? englishRouteCopy[base].description : m.home.acts[2].summary
    breadcrumbs.push({
      name: m.home.acts[2].title,
      path: localizedPathOf({ act: 'game' }, locale),
    })
    if (route.sample) {
      breadcrumbs.push({ name: m.ui.demo, path: routePath })
    }
  }

  return { routePath, title, description, breadcrumbs }
}

function buildStaticBody(route: PublicRoute, locale: Locale, m: Messages): string {
  const link = (target: PublicRoute, label: string) =>
    `<a href="${escapeHtml(localizedPathOf(target, locale))}">${escapeHtml(label)}</a>`

  const actsOverview = `
        <section aria-label="${escapeHtml(m.ui.navigation)}">
          <h2>${escapeHtml(m.home.acts[0].tag)}: ${escapeHtml(m.home.acts[0].title)}</h2>
          <p>${escapeHtml(m.home.acts[0].summary)} ${link({ act: 'mind', chapter: 'identity' }, m.home.acts[0].action)}.</p>
          <h2>${escapeHtml(m.home.acts[1].tag)}: ${escapeHtml(m.home.acts[1].title)}</h2>
          <p>${escapeHtml(m.home.acts[1].summary)} ${link({ act: 'protocol', phase: 'morning' }, m.home.acts[1].action)}.</p>
          <h2>${escapeHtml(m.home.acts[2].tag)}: ${escapeHtml(m.home.acts[2].title)}</h2>
          <p>${escapeHtml(m.home.acts[2].summary)} ${link({ act: 'game', sample: true }, m.home.acts[2].action)} · ${link({ act: 'game' }, m.ui.mySheet)}.</p>
        </section>`

  const meta = routeMeta(route, locale, m)

  if (route.act === 'home') {
    const chapterHighlights = chapters
      .map(
        (id, i) =>
          `<li>${link({ act: 'mind', chapter: id }, m.mind.chapters[i].tab)} — ${escapeHtml(m.mind.chapters[i].title)}</li>`,
      )
      .join('\n')
    return `
      <main id="content" class="static-fallback">
        <section>
          <h1>${escapeHtml(m.home.title.join(' '))}</h1>
          <p>${escapeHtml(meta.description)}</p>
          <p>${escapeHtml(m.home.lead)}</p>
          <p>${escapeHtml(m.home.quote)}</p>
          <p>
            One-Day Reset is a private, local-first life reset protocol and reflection workbench
            inspired by Dan Koe&rsquo;s essay <em>How to fix your entire life in 1 day</em>.
            Every note, self-reflection prompt answer, anti-vision worksheet, and Life Game Sheet
            stays privately in your browser with no account required and full Markdown, JSON
            backup, poster, and <code>.ics</code> calendar reminder exports.
          </p>
        </section>
        ${actsOverview}
        <section>
          <h2>${escapeHtml(m.ui.models)}</h2>
          <ol>${chapterHighlights}</ol>
        </section>
      </main>`
  }

  if (route.act === 'mind') {
    const idx = chapters.indexOf(route.chapter)
    const chapter = m.mind.chapters[idx]
    const otherChapters = chapters
      .map(
        (id, i) =>
          `<li>${link({ act: 'mind', chapter: id }, `${m.mind.chapters[i].tab}: ${m.mind.chapters[i].title}`)}</li>`,
      )
      .join('\n')
    const extraDetails =
      route.chapter === 'motives'
        ? `<h2>${escapeHtml(chapter.tag)}</h2><ul>${m.mind.motives.map(([surface, goal]) => `<li><strong>${escapeHtml(surface)}</strong>: ${escapeHtml(goal)}</li>`).join('')}</ul>`
        : route.chapter === 'ego-stages'
          ? `<h2>${escapeHtml(chapter.tag)}</h2><ol>${m.mind.stages.map(([name, summary]) => `<li><strong>${escapeHtml(name)}</strong>: ${escapeHtml(summary)}</li>`).join('')}</ol>`
          : ''
    return `
      <main id="content" class="static-fallback">
        <article>
          <p>${escapeHtml(m.home.acts[0].tag)} · ${escapeHtml(chapter.tag)}</p>
          <h1>${escapeHtml(chapter.title)}</h1>
          <p>${escapeHtml(meta.description)}</p>
          <p>${escapeHtml(chapter.body)}</p>
          <blockquote>${escapeHtml(chapter.insight)}</blockquote>
          <h2>${escapeHtml(m.ui.note)}</h2>
          <p>${escapeHtml(chapter.question)}</p>
          ${extraDetails}
        </article>
        <section>
          <h2>${escapeHtml(m.home.acts[0].title)}</h2>
          <ul>${otherChapters}</ul>
        </section>
        ${actsOverview}
      </main>`
  }

  if (route.act === 'protocol') {
    if (route.phase === 'morning') {
      const promptList = m.protocol.prompts
        .map(
          ([question, hint], i) =>
            `<li><strong>${String(i + 1).padStart(2, '0')}. ${escapeHtml(question)}</strong> — ${escapeHtml(hint)}</li>`,
        )
        .join('\n')
      return `
      <main id="content" class="static-fallback">
        <article>
          <p>${escapeHtml(m.home.acts[1].tag)} · ${escapeHtml(m.protocol.phases[0])}</p>
          <h1>${escapeHtml(m.protocol.prompts[0][0])}</h1>
          <p>${escapeHtml(meta.description)}</p>
          <p>${escapeHtml(m.home.acts[1].summary)}</p>
          <h2>${escapeHtml(m.ui.morningMap)}</h2>
          <ol>${promptList}</ol>
        </article>
        ${actsOverview}
      </main>`
    }
    if (route.phase === 'daytime') {
      const interruptList = interrupts
        .map(
          ({ time }, i) =>
            `<li><strong>${escapeHtml(time)}</strong> — ${escapeHtml(m.protocol.interrupts[i])}</li>`,
        )
        .join('\n')
      const walkList = m.protocol.walkPrompts.map((q) => `<li>${escapeHtml(q)}</li>`).join('\n')
      return `
      <main id="content" class="static-fallback">
        <article>
          <p>${escapeHtml(m.home.acts[1].tag)} · ${escapeHtml(m.protocol.phases[1])}</p>
          <h1>${escapeHtml(m.protocol.dayTitle)}</h1>
          <p>${escapeHtml(meta.description)}</p>
          <p>${escapeHtml(m.home.acts[1].summary)}</p>
          <h2>${escapeHtml(m.ui.reminders)}</h2>
          <ol>${interruptList}</ol>
          <h2>${escapeHtml(m.ui.walk)}</h2>
          <p>${escapeHtml(m.ui.walkLead)}</p>
          <ul>${walkList}</ul>
        </article>
        ${actsOverview}
      </main>`
    }
    const synthesisEntries = Object.values(m.protocol.synthesis)
      .map((label) => `<li>${escapeHtml(label)}</li>`)
      .join('\n')
    return `
      <main id="content" class="static-fallback">
        <article>
          <p>${escapeHtml(m.home.acts[1].tag)} · ${escapeHtml(m.protocol.phases[2])}</p>
          <h1>${escapeHtml(m.protocol.nightTitle)}</h1>
          <p>${escapeHtml(meta.description)}</p>
          <p>${escapeHtml(m.home.acts[1].summary)}</p>
          <h2>${escapeHtml(m.ui.lenses)}</h2>
          <ol>${synthesisEntries}</ol>
          <h2>${escapeHtml(m.ui.daily)}</h2>
          <p>${escapeHtml(m.protocol.dailyHint)}</p>
        </article>
        ${actsOverview}
      </main>`
  }

  // Game / Sample Game Sheet
  const demo = m.game.demo
  const leversHtml = route.sample
    ? `<ul>${m.game.demoLevers.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`
    : `<p>${escapeHtml(m.ui.noLevers)}</p>`
  const rulesHtml = route.sample
    ? `<ol>${m.game.demoRules.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ol>`
    : `<p>${escapeHtml(m.ui.noRules)}</p>`
  return `
      <main id="content" class="static-fallback">
        <article>
          <p>${escapeHtml(m.home.acts[2].tag)} · ${escapeHtml(m.ui.panel)}</p>
          <h1>${escapeHtml(route.sample ? `${m.game.title} — ${m.ui.demo}` : m.game.title)}</h1>
          <p>${escapeHtml(meta.description)}</p>
          <p>${escapeHtml(m.home.acts[2].summary)}</p>
          <h2>01 · ${escapeHtml(m.game.cards[0])}</h2>
          <p>${escapeHtml(route.sample ? demo[0] : m.protocol.synthesis.vision)}</p>
          <h2>02 · ${escapeHtml(m.game.cards[1])}</h2>
          <p>${escapeHtml(route.sample ? demo[1] : m.protocol.synthesis.antiVision)}</p>
          <h2>03 · ${escapeHtml(m.game.cards[2])}</h2>
          <p>${escapeHtml(route.sample ? demo[2] : m.protocol.synthesis.yearGoal)}</p>
          <h2>04 · ${escapeHtml(m.game.cards[3])}</h2>
          <p>${escapeHtml(route.sample ? demo[3] : m.protocol.synthesis.monthProject)}</p>
          <h2>05 · ${escapeHtml(m.ui.daily)}</h2>
          ${leversHtml}
          <h2>06 · ${escapeHtml(m.ui.constraints)}</h2>
          ${rulesHtml}
        </article>
        ${actsOverview}
      </main>`
}

function buildHreflangTags(route: PublicRoute): string {
  const tags = localeCodes.map(
    (code) =>
      `    <link rel="alternate" hreflang="${locales[code].tag}" href="${ORIGIN}${localizedPathOf(route, code)}" />`,
  )
  tags.push(
    `    <link rel="alternate" hreflang="x-default" href="${ORIGIN}${basePathOf(route)}" />`,
  )
  return tags.join('\n')
}

function buildJsonLd(
  canonicalUrl: string,
  title: string,
  description: string,
  locale: Locale,
  breadcrumbs: { name: string; path: string }[],
): string {
  const graph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${ORIGIN}/#website`,
        url: `${ORIGIN}/`,
        name: 'One-Day Reset',
        description: englishRouteCopy['/'].description,
        inLanguage: localeCodes.map((code) => locales[code].tag),
      },
      {
        '@type': 'WebApplication',
        '@id': `${ORIGIN}/#app`,
        name: 'One-Day Reset',
        url: `${ORIGIN}/`,
        applicationCategory: 'LifestyleApplication',
        operatingSystem: 'Web',
        browserRequirements: 'Requires a modern web browser with localStorage support.',
        isAccessibleForFree: true,
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'USD',
        },
        inLanguage: localeCodes.map((code) => locales[code].tag),
        featureList: [
          'Five interactive mental models of identity, hidden motives, ego development, and cybernetic feedback',
          '14 morning self-reflection prompts with private local browser storage',
          'Six daytime pattern-interrupt check-ins with downloadable .ics calendar reminders',
          'Evening synthesis and six-part Life Game Sheet with print, Markdown, JSON backup, and poster export',
        ],
        creator: {
          '@type': 'Person',
          name: 'Felix',
          url: 'https://x.com/gofelixpy',
        },
        isBasedOn: {
          '@type': 'Article',
          name: 'How to fix your entire life in 1 day',
          url: 'https://x.com/thedankoe/status/2010751592346030461',
          author: {
            '@type': 'Person',
            name: 'Dan Koe',
            url: 'https://x.com/thedankoe',
          },
        },
      },
      {
        '@type': 'WebPage',
        '@id': `${canonicalUrl}#webpage`,
        url: canonicalUrl,
        name: title,
        description,
        inLanguage: locales[locale].tag,
        isPartOf: { '@id': `${ORIGIN}/#website` },
        breadcrumb: { '@id': `${canonicalUrl}#breadcrumb` },
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${canonicalUrl}#breadcrumb`,
        itemListElement: breadcrumbs.map((crumb, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: crumb.name,
          item: `${ORIGIN}${crumb.path}`,
        })),
      },
    ],
  }
  return JSON.stringify(graph)
}

function renderHtml(template: string, route: PublicRoute, locale: Locale): string {
  const m = allMessages[locale]
  const { routePath, title, description, breadcrumbs } = routeMeta(route, locale, m)
  const canonicalUrl = `${ORIGIN}${routePath}`
  const langTag = locales[locale].tag
  const ogLocale = ogLocaleMap[locale]
  const ogAlternates = localeCodes
    .filter((code) => code !== locale)
    .map((code) => `    <meta property="og:locale:alternate" content="${ogLocaleMap[code]}" />`)
    .join('\n')

  let html = template
  html = html.replace(/<html lang="[^"]*">/, `<html lang="${langTag}">`)
  html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(title)}</title>`)
  html = html.replace(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/>/,
    `<meta name="description" content="${escapeHtml(description)}" />`,
  )
  html = html.replace(
    /<link rel="canonical" href="[^"]*" \/>/,
    `<link rel="canonical" href="${canonicalUrl}" />\n${buildHreflangTags(route)}`,
  )
  // Remove any pre-existing hreflang links before our canonical replacement duplicated them
  const seenHreflang = new Set<string>()
  html = html.replace(
    /\s*<link rel="alternate" hreflang="([^"]+)" href="[^"]*" \/>/g,
    (match, lang: string) => {
      if (seenHreflang.has(lang)) return ''
      seenHreflang.add(lang)
      return match
    },
  )
  html = html.replace(
    /<meta property="og:title" content="[^"]*" \/>/,
    `<meta property="og:title" content="${escapeHtml(title)}" />`,
  )
  html = html.replace(
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/>/,
    `<meta property="og:description" content="${escapeHtml(description)}" />`,
  )
  html = html.replace(
    /<meta property="og:url" content="[^"]*" \/>/,
    `<meta property="og:url" content="${canonicalUrl}" />`,
  )
  html = html.replace(
    /<meta property="og:locale" content="[^"]*" \/>(?:\s*<meta property="og:locale:alternate" content="[^"]*" \/>)*/,
    `<meta property="og:locale" content="${ogLocale}" />\n${ogAlternates}`,
  )
  const ogImageUrl =
    locale === 'zh' ? `${ORIGIN}/images/og-cover-zh.jpg?v=2` : `${ORIGIN}/images/og-cover.jpg?v=2`
  html = html.replace(
    /<meta\s+property="og:image"\s+content="[^"]*"\s*\/>/,
    `<meta property="og:image" content="${ogImageUrl}" />`,
  )
  html = html.replace(
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/>/,
    `<meta name="twitter:title" content="${escapeHtml(title)}" />`,
  )
  html = html.replace(
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/>/,
    `<meta name="twitter:description" content="${escapeHtml(description)}" />`,
  )
  html = html.replace(
    /<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/>/,
    `<meta name="twitter:image" content="${ogImageUrl}" />`,
  )
  html = html.replace(
    /<script type="application\/ld\+json">[\s\S]*?<\/script>/,
    `<script type="application/ld+json">${buildJsonLd(canonicalUrl, title, description, locale, breadcrumbs)}</script>`,
  )
  html = html.replace(
    /<div id="root">[\s\S]*?<\/div>/,
    `<div id="root">${buildStaticBody(route, locale, m)}\n    </div>`,
  )
  return html
}

function outputFileFor(route: PublicRoute, locale: Locale): string {
  const routePath = localizedPathOf(route, locale)
  if (routePath === '/') return path.join(DIST, 'index.html')
  return path.join(DIST, `${routePath.slice(1)}.html`)
}

function buildSitemapXml(): string {
  const entries: string[] = []
  for (const route of publicRoutes) {
    for (const locale of localeCodes) {
      entries.push(`  <url>
    <loc>${ORIGIN}${localizedPathOf(route, locale)}</loc>
    <lastmod>${LASTMOD}</lastmod>
  </url>`)
    }
  }
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.join('\n')}
</urlset>
`
}

async function main() {
  const templatePath = path.join(DIST, 'index.html')
  const template = await readFile(templatePath, 'utf8')

  let written = 0
  for (const route of publicRoutes) {
    for (const locale of localeCodes) {
      const target = outputFileFor(route, locale)
      await mkdir(path.dirname(target), { recursive: true })
      await writeFile(target, renderHtml(template, route, locale), 'utf8')
      written++
    }
  }

  const sitemap = buildSitemapXml()
  await writeFile(path.join(DIST, 'sitemap.xml'), sitemap, 'utf8')
  await writeFile(path.join(ROOT, 'public', 'sitemap.xml'), sitemap, 'utf8')
  console.log(`Prerendered ${written} SEO HTML pages and updated sitemap.xml (${written} URLs).`)
}

await main()
