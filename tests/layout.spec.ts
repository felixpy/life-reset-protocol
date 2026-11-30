import { expect, test, type Locator } from '@playwright/test'

const paths = [
  '/',
  '/mind/identity',
  '/mind/motives',
  '/mind/identity-loop',
  '/mind/ego-stages',
  '/mind/feedback',
  '/protocol/morning',
  '/protocol/daytime',
  '/protocol/evening',
  '/game',
  '/game/sample',
]

async function position(locator: Locator) {
  const box = await locator.boundingBox()
  expect(box).not.toBeNull()
  return (
    box && {
      x: Math.round(box.x),
      y: Math.round(box.y),
      width: Math.round(box.width),
      height: Math.round(box.height),
    }
  )
}

test('shared chrome stays fixed while navigating all acts', async ({ page }, testInfo) => {
  const mobile = testInfo.project.name === 'mobile'
  await page.setViewportSize(mobile ? { width: 390, height: 844 } : { width: 2300, height: 820 })
  await page.goto('/')
  const header = page.locator('.top-header')
  const language = page.getByRole('button', { name: 'Language', exact: true })
  const data = page.getByRole('button', { name: 'Session & data' })
  const commonNav = page.locator(mobile ? '.bottom-nav' : '.desktop-nav')
  await expect(commonNav).toBeVisible()
  const headerNode = await header.elementHandle()
  const locations = await Promise.all([header, commonNav, language, data].map(position))

  for (const [name, route] of [
    [/Mind/, '/mind/identity'],
    [/Protocol/, '/protocol/morning'],
    [/Game/, '/game'],
    [/Home|One-Day Reset/, '/'],
  ] as const) {
    const nav = route === '/' && !mobile ? header : commonNav
    await nav.getByRole('link', { name }).click()
    await expect(page).toHaveURL(new RegExp(`${route}$`))
    expect(
      await headerNode?.evaluate((element) => element === document.querySelector('.top-header')),
    ).toBe(true)
    expect(await Promise.all([header, commonNav, language, data].map(position))).toEqual(locations)
  }
})

test('wide artwork and the language panel stay within the shared layout', async ({
  page,
}, testInfo) => {
  const mobile = testInfo.project.name === 'mobile'
  await page.setViewportSize(mobile ? { width: 390, height: 844 } : { width: 2300, height: 820 })
  await page.goto('/')
  const hero = page.locator('.hero-art')
  expect((await hero.boundingBox())?.width).toBeCloseTo(mobile ? 390 : 1440, 0)
  await expect(hero).toHaveCSS('object-fit', 'cover')
  const button = page.getByRole('button', { name: 'Language', exact: true })
  const before = await button.boundingBox()
  await button.click()
  const sheet = page.getByRole('dialog')
  await expect(sheet).toBeVisible()
  const bounds = await sheet.boundingBox()
  if (mobile) {
    expect(bounds?.x).toBe(0)
    expect(bounds?.width).toBe(390)
  } else {
    expect(Math.round(bounds!.x + bounds!.width)).toBe(Math.round(before!.x + before!.width))
    expect(bounds!.y).toBeGreaterThan(before!.y + before!.height)
  }
  await page.keyboard.press('Escape')
  await expect(sheet).toHaveCount(0)
  expect(await button.boundingBox()).toEqual(before)
})

test('switching to Chinese updates immediately while display fonts stream smoothly', async ({
  page,
}) => {
  let releaseFonts!: () => void
  const waitForFonts = new Promise<void>((resolve) => {
    releaseFonts = resolve
  })
  await page.route(/noto-serif-sc[^?]*\.woff2(?:\?|$)/, async (route) => {
    await waitForFonts
    await route.continue()
  })
  await page.goto('/')
  const langButton = page.locator('.language-button')
  await page.getByRole('button', { name: 'Language', exact: true }).click()
  const sheet = page.getByRole('dialog')
  try {
    const fontRequested = page.waitForRequest(/noto-serif-sc[^?]*\.woff2(?:\?|$)/)
    await sheet.getByRole('button', { name: /简体中文/ }).click()
    await fontRequested
    // Locale and UI update immediately without blocking on slow font downloads
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh-Hans')
    await expect(sheet).toHaveCount(0)
    await expect(page.locator('h1')).toContainText('一天')
    // Language pill stays single-line with centered icons for Chinese label
    const pillBox = await langButton.boundingBox()
    const codeBox = await langButton.locator('.language-code').boundingBox()
    const chevronBox = await langButton.locator('.language-chevron').boundingBox()
    expect(pillBox!.height).toBeLessThanOrEqual(36)
    expect(codeBox!.height).toBeLessThanOrEqual(20)
    expect(
      Math.abs(codeBox!.y + codeBox!.height / 2 - (chevronBox!.y + chevronBox!.height / 2)),
    ).toBeLessThanOrEqual(2.5)
  } finally {
    releaseFonts()
  }
  await expect
    .poll(() =>
      page.evaluate(() =>
        document.fonts.check(
          '700 1em "Noto Serif SC"',
          document.querySelector('h1')?.textContent ?? '',
        ),
      ),
    )
    .toBe(true)
})

test('all pages stay within the desktop or narrow phone viewport', async ({ page }, testInfo) => {
  const mobile = testInfo.project.name === 'mobile'
  await page.setViewportSize(mobile ? { width: 320, height: 760 } : { width: 1440, height: 980 })
  for (const path of paths) {
    await page.goto(path)
    await expect(page.getByRole('heading', { level: 1 }), path).toBeVisible()
    const footer = page.getByRole('contentinfo')
    await expect(footer.getByRole('link', { name: /Dan Koe/ }), path).toBeVisible()
    await expect(footer.getByRole('link', { name: 'Read Original on X' }), path).toBeVisible()
    await expect(footer.getByRole('link', { name: 'Built by @gofelixpy' }), path).toBeVisible()
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
      ),
      path,
    ).toBe(true)
  }
})

test('the narrow mobile footer keeps both credits above the fixed navigation', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile')
  await page.setViewportSize({ width: 320, height: 680 })
  await page.goto('/game')
  await page.getByRole('button', { name: 'Language', exact: true }).click()
  await page.getByRole('button', { name: /Deutsch/ }).click()
  const footer = page.getByRole('contentinfo')
  const source = footer.getByRole('link', { name: 'Original auf X lesen' })
  const maker = footer.getByRole('link', { name: 'Erstellt von @gofelixpy' })
  await expect(maker).toBeVisible()
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))

  const [authorBox, sourceBox, makerBox, navBox] = await Promise.all(
    [footer.locator('.source-author'), source, maker, page.locator('.bottom-nav')].map(position),
  )
  expect(authorBox!.y + authorBox!.height).toBeLessThan(sourceBox!.y)
  expect(sourceBox!.x + sourceBox!.width).toBeLessThan(makerBox!.x)
  expect(makerBox!.x + makerBox!.width).toBeLessThan(320)
  expect(makerBox!.y + makerBox!.height).toBeLessThan(navBox!.y)
})

test('the restored diagram and game interactions work in both layouts', async ({
  page,
}, testInfo) => {
  const mobile = testInfo.project.name === 'mobile'
  await page.goto('/mind/identity')
  const chart = page.locator('svg[data-replay]')
  await expect(chart).toContainText('Day 01')
  await expect(chart).toContainText('Identity threshold')
  await page.getByRole('button', { name: 'Replay', exact: true }).click()
  await expect(chart).toHaveAttribute('data-replay', '1')
  await page.goto('/mind/ego-stages')
  await expect
    .poll(async () => {
      const bars = page.locator('.stage-bar')
      const [first, last] = await Promise.all([
        bars.first().boundingBox(),
        bars.last().boundingBox(),
      ])
      return (last?.height ?? 0) - (first?.height ?? 0)
    })
    .toBeGreaterThan(100)
  await page.getByRole('button', { name: /07 · Strategist/ }).click()
  await expect(page.locator('.stage-detail')).toHaveAttribute('data-stage', '7')
  await page.goto('/protocol/daytime')
  await page.getByRole('button', { name: /11:00 ·/ }).click()
  await expect(page.locator('#checkin-d1')).toBeFocused()
  await page.locator('#checkin-d1').fill('A short note.')
  await expect(page.getByRole('button', { name: /13:30 ·/ })).toHaveAttribute(
    'aria-current',
    'step',
  )
  await page.goto('/game')
  await expect(page.getByRole('progressbar', { name: 'Year elapsed' })).toBeVisible()
  await expect(page.getByRole('progressbar', { name: 'Month elapsed' })).toBeVisible()
  if (!mobile) {
    await expect(page.getByRole('img', { name: /Attention forcefield/ })).toBeVisible()
  }
  await page.getByRole('button', { name: 'Session & data' }).click()
  await page.getByRole('dialog').getByRole('link', { name: 'Sample' }).click()
  await expect(page.getByText('Sample session')).toBeVisible()
})

test('mobile inputs and textareas stay at least 16px to prevent iOS auto-zoom', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile', 'Mobile-only iOS auto-zoom guard')

  const routes = [
    '/mind/identity',
    '/protocol/morning',
    '/protocol/daytime',
    '/protocol/evening',
    '/game',
  ]
  for (const path of routes) {
    await page.goto(path)
    if (path === '/protocol/evening') {
      await page.getByRole('button', { name: 'Add time block' }).click()
    }
    if (path === '/game') {
      await page
        .getByRole('button', { name: 'Edit sheet' })
        .filter({ visible: true })
        .first()
        .click()
      await page.getByRole('button', { name: 'Add time block' }).click()
    }
    await page
      .locator('input:not([type="file"]):not([hidden]), textarea, select')
      .first()
      .waitFor({ state: 'visible' })
    const sizes = await page.evaluate(() =>
      Array.from(
        document.querySelectorAll<HTMLElement>(
          'input:not([type="file"]):not([hidden]), textarea, select',
        ),
      )
        .filter((el) => el.getBoundingClientRect().width > 0)
        .map((el) => ({
          tag: el.tagName,
          label: el.getAttribute('aria-label') ?? el.className,
          fontSize: Number.parseFloat(getComputedStyle(el).fontSize),
        })),
    )
    expect(sizes.length).toBeGreaterThan(0)
    for (const control of sizes) {
      expect(
        control.fontSize,
        `${path} -> ${control.tag} (${control.label})`,
      ).toBeGreaterThanOrEqual(16)
    }
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true)
  }
})
