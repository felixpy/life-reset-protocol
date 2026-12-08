import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'

test('new visitors stay blank and viewing the sample never replaces personal data', async ({
  page,
}) => {
  await page.goto('/')
  await expect(page).toHaveTitle('ONE-DAY RESET — Fix Your Entire Life in One Day')
  await expect(page.locator('h1')).toHaveText('Fix your entire lifein one day.')
  expect(await page.evaluate(() => localStorage.length)).toBe(0)
  await page
    .getByRole('main')
    .getByRole('link', { name: /The Game|View Sample Sheet/ })
    .click()
  await expect(page.getByText('Sample session')).toBeVisible()
  await expect(page.getByText(/Keep my first two hours/)).toBeVisible()
  expect(await page.evaluate(() => localStorage.length)).toBe(0)
  await page.getByRole('link', { name: 'Open my sheet' }).click()
  await expect(page.getByText('Add up to three actions for the day.')).toBeVisible()
})

test('reflection, synthesis, and daily progress survive reloads', async ({ page }) => {
  await page.goto('/protocol/morning')
  const answer = page.getByRole('textbox', { name: /quiet dissatisfaction/ })
  await answer.fill('I want to make time for work I value.')
  await page.getByRole('button', { name: 'Save & continue' }).click()
  await page.reload()
  await expect(page.locator('h1')).toContainText('Which three complaints')
  await page.getByRole('button', { name: 'Previous' }).click()
  await expect(answer).toHaveValue('I want to make time for work I value.')
  await page.getByRole('link', { name: /Evening/ }).click()
  await page
    .getByRole('textbox', { name: /moving toward/ })
    .fill('I give my own work an hour every morning.')
  await page.getByRole('button', { name: 'Add time block' }).click()
  await page
    .getByRole('textbox', { name: 'Daily action 1' })
    .fill('Write before checking messages.')
  await page.getByRole('button', { name: 'Build my Life Game Sheet' }).click()
  await expect(page.getByText('I give my own work an hour every morning.')).toBeVisible()
  const action = page.getByRole('button', { name: 'Write before checking messages.' })
  await action.click()
  await expect(action).toHaveAttribute('aria-pressed', 'true')
  await page.reload()
  await expect(action).toHaveAttribute('aria-pressed', 'true')
})

test('the language sheet persists the choice and localizes chapter and prompt content', async ({
  page,
}) => {
  await page.goto('/mind/identity-loop')
  await page.getByRole('button', { name: 'Language' }).click()
  const sheet = page.getByRole('dialog')
  await expect(sheet.getByRole('button', { name: /简体中文/ })).toBeVisible()
  await sheet.getByRole('button', { name: /简体中文/ }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-Hans')
  await expect(page.locator('h1')).toContainText('熟悉的身份')
  await page.goto('/protocol/morning')
  await expect(page.locator('h1')).toContainText('哪种挥之不去的不满')
})

test('calendar export contains six floating-time events and alarms', async ({ page }) => {
  await page.goto('/protocol/daytime')
  await page.getByRole('button', { name: 'Tomorrow' }).click()
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: /Export 6 reminders/ }).click()
  const file = await download
  expect(file.suggestedFilename()).toMatch(/^one-day-reset-\d{4}-\d{2}-\d{2}\.ics$/)
  const calendar = await readFile((await file.path())!, 'utf8')
  expect(calendar.match(/BEGIN:VEVENT/g)).toHaveLength(6)
  expect(calendar.match(/BEGIN:VALARM/g)).toHaveLength(6)
  expect(calendar).toMatch(/DTSTART:\d{8}T110000\r\n/)
  expect(calendar.split('\r\n').every((line) => Buffer.byteLength(line) <= 75)).toBe(true)
})

test('invalid backups leave records intact and reset archives the complete session', async ({
  page,
}) => {
  await page.goto('/protocol/morning')
  await page.getByRole('textbox', { name: /quiet dissatisfaction/ }).fill('An archived note.')
  await page.locator('input[type=file]').setInputFiles({
    name: 'bad.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"version":99}'),
  })
  await expect(page.getByRole('alert')).toHaveText(
    'This file is not a supported One-Day Reset backup.',
  )
  await expect(page.getByRole('textbox', { name: /quiet dissatisfaction/ })).toHaveValue(
    'An archived note.',
  )
  await page.getByRole('button', { name: 'Session & data' }).click()
  await page.getByRole('button', { name: 'Start a fresh session' }).click()
  const confirmDialog = page.getByRole('alertdialog')
  await expect(confirmDialog).toBeVisible()
  await confirmDialog.getByRole('button', { name: 'Confirm' }).click()
  await expect(confirmDialog).toHaveCount(0)
  await expect(page.getByRole('textbox', { name: /quiet dissatisfaction/ })).toHaveValue('')
  const raw = await page.evaluate(() => localStorage.getItem('one-day-reset.workspace'))
  expect(JSON.parse(raw!).archives[0].notes.q1).toBe('An archived note.')
})

test('model controls respond and layouts fit the viewport', async ({ page }) => {
  await page.goto('/mind/motives')
  const card = page.getByRole('button', { name: /Procrastination/ })
  await card.click()
  await expect(card).toHaveAttribute('aria-expanded', 'false')
  await expect(card.locator('.motive-goal')).toHaveCSS('filter', 'blur(3px)')
  await card.click()
  await expect(card).toHaveAttribute('aria-expanded', 'true')
  await page.goto('/mind/identity-loop')
  await page.getByRole('button', { name: 'Break the loop' }).click()
  await expect(page.getByRole('button', { name: 'Restore the loop' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  for (const path of [
    '/',
    '/mind/ego-stages',
    '/protocol/morning',
    '/protocol/daytime',
    '/protocol/evening',
    '/game',
  ]) {
    await page.goto(path)
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true)
  }
})

test('seo metadata and structured data update cleanly across routes', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    'https://oneday-protocol.pages.dev/',
  )
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    'content',
    /\/images\/og-cover\.jpg\?v=\d+$/,
  )
  const ldBlocks = await page.locator('script[type="application/ld+json"]').allTextContents()
  expect(ldBlocks.length).toBeGreaterThanOrEqual(2)
  for (const raw of ldBlocks) {
    const parsed = JSON.parse(raw)
    expect(parsed['@context']).toBe('https://schema.org')
  }
  await page.goto('/mind/identity')
  await expect(page).toHaveTitle(/Identity.*ONE-DAY RESET/)
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    'https://oneday-protocol.pages.dev/mind/identity',
  )
  await expect(page.locator('link[rel="alternate"][hreflang]')).toHaveCount(8)
  await page.goto('/zh/mind/identity')
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-Hans')
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    'https://oneday-protocol.pages.dev/zh/mind/identity',
  )
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    'content',
    /\/images\/og-cover-zh\.jpg\?v=\d+$/,
  )
  expect(await page.evaluate(() => localStorage.length)).toBe(0)
})

test('custom time picker popover selects time without clipping', async ({ page }) => {
  await page.goto('/protocol/evening')
  await page.getByRole('button', { name: 'Add time block' }).click()
  await page.locator('.time-picker-trigger').first().click()
  const popover = page.locator('.time-picker-popover')
  await expect(popover).toBeVisible()
  await popover.getByRole('group', { name: 'HH' }).getByRole('button', { name: '12' }).click()
  await popover.getByRole('group', { name: 'MM' }).getByRole('button', { name: '35' }).click()
  await expect(popover).toHaveCount(0)
  const raw = await page.evaluate(() => localStorage.getItem('one-day-reset.workspace'))
  expect(JSON.parse(raw!).current.levers[0].start).toBe('12:35')
})

test('past sessions can be opened and individually deleted with confirmation', async ({ page }) => {
  await page.goto('/protocol/morning')
  await page.getByRole('textbox', { name: /quiet dissatisfaction/ }).fill('Session to remove.')
  await page.getByRole('button', { name: 'Session & data' }).click()
  await page.getByRole('button', { name: 'Start a fresh session' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Confirm' }).click()

  await page.getByRole('button', { name: 'Session & data' }).click()
  await page.locator('.archive-open').first().click()
  await expect(page).toHaveURL(/\/game\/archive\//)

  await page.getByRole('button', { name: 'Session & data' }).click()
  await page.locator('.archive-delete').first().click()
  const dialog = page.getByRole('alertdialog')
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', { name: 'Confirm' }).click()
  await expect(dialog).toHaveCount(0)
  await expect(page).toHaveURL(/\/game$/)

  const raw = await page.evaluate(() => localStorage.getItem('one-day-reset.workspace'))
  expect(JSON.parse(raw!).archives).toHaveLength(0)
})

test('daily actions sort chronologically and 7-day cadence supports backfilling past days', async ({
  page,
}) => {
  const session = {
    version: 1,
    locale: 'en',
    current: {
      id: '11111111-1111-4111-8111-111111111111',
      startedOn: '2026-11-30',
      notes: {},
      levers: [
        {
          id: '22222222-2222-4222-8222-222222222222',
          action: 'Sleep',
          start: '23:55',
          end: '00:00',
        },
        {
          id: '33333333-3333-4333-8333-333333333333',
          action: 'Wash up',
          start: '23:00',
          end: '23:00',
        },
      ],
      rules: [],
      attendance: {},
      cursor: { phase: 'morning', prompt: 'q1' },
      egoStage: null,
    },
    archives: [],
  }
  await page.addInitScript((value) => {
    if (!localStorage.getItem('one-day-reset.workspace')) {
      localStorage.setItem('one-day-reset.workspace', JSON.stringify(value))
    }
  }, session)

  await page.goto('/game')
  const quests = page.locator('.quest-line')
  await expect(quests).toHaveCount(2)
  await expect(quests.nth(0)).toContainText('23:00–23:00')
  await expect(quests.nth(0)).toContainText('Wash up')
  await expect(quests.nth(1)).toContainText('23:55–00:00')
  await expect(quests.nth(1)).toContainText('Sleep')

  // Switch to yesterday in the 7-day cadence and backfill a completed lever
  const cadenceDays = page.locator('.cadence-day')
  await expect(cadenceDays).toHaveCount(7)
  await expect(cadenceDays.nth(6)).toHaveAttribute('aria-pressed', 'true')

  const yesterdayButton = cadenceDays.nth(5)
  await yesterdayButton.click()
  await expect(yesterdayButton).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.quests-date')).toBeVisible()

  await quests.nth(0).click()
  await expect(quests.nth(0)).toHaveAttribute('aria-pressed', 'true')
  await expect(yesterdayButton.locator('span[data-done="true"]')).toHaveCount(1)

  // Return to today via the Today pill and verify today's state is still untouched
  await page.locator('.quests-today').click()
  await expect(cadenceDays.nth(6)).toHaveAttribute('aria-pressed', 'true')
  await expect(quests.nth(0)).toHaveAttribute('aria-pressed', 'false')

  // Reload and confirm yesterday's backfilled record persisted
  await page.reload()
  await expect(page.locator('.cadence-day').nth(5).locator('span[data-done="true"]')).toHaveCount(1)
})

test('forcefield shows weighted alignment score, calendar month progress, and interactive ring hover', async ({
  page,
}, testInfo) => {
  const today = new Date()
  const dayIso = (offset: number) => {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset, 12)
    return [d.getFullYear(), d.getMonth() + 1, d.getDate()]
      .map((part, i) => String(part).padStart(i === 0 ? 4 : 2, '0'))
      .join('-')
  }
  const leverId = '44444444-4444-4444-8444-444444444444'
  // Started 9 days ago (10 elapsed days); completed today only => 7d=1/7 (14%), all=1/10 (10%) => score=13
  const session = {
    version: 1,
    locale: 'en',
    current: {
      id: '11111111-1111-4111-8111-111111111111',
      startedOn: dayIso(-9),
      notes: { vision: 'Build with clarity.', yearGoal: 'Ship 12 essays.' },
      levers: [{ id: leverId, action: 'Deep work', start: '08:00', end: '09:00' }],
      rules: [],
      attendance: {
        [dayIso(0)]: { planned: [leverId], completed: [leverId] },
      },
      cursor: { phase: 'morning', prompt: 'q1' },
      egoStage: null,
    },
    archives: [],
  }
  await page.addInitScript((value) => {
    localStorage.setItem('one-day-reset.workspace', JSON.stringify(value))
  }, session)

  const monthName = new Intl.DateTimeFormat('en', { month: 'short' }).format(today)
  const totalMonthDays = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate()
  const expectedMonthPct = `${Math.round((today.getDate() / totalMonthDays) * 100)}%`

  await page.goto('/game')
  await expect(page.getByRole('progressbar', { name: 'Month elapsed' })).toBeVisible()
  await expect(page.locator('.game-card--monthProject')).toContainText(
    `${monthName} · Month elapsed · ${expectedMonthPct}`,
  )

  const radar = page.locator('.radar')
  await expect(radar.locator('h2')).toHaveText('Attention forcefield')
  await expect(radar).toContainText('Alignment · 13/100')
  await expect(radar.locator('.radar-breakdown')).toContainText('Day 10')

  if (testInfo.project.name !== 'mobile') {
    const svgBox = await radar.locator('svg').boundingBox()
    await page.mouse.move(
      svgBox!.x + svgBox!.width * 0.5,
      svgBox!.y + (svgBox!.height * (170 - 76)) / 340,
    )
    await expect(radar.locator('.radar-breakdown')).toHaveAttribute('data-inspecting', 'month')
    await expect(radar.locator('.radar-breakdown')).toContainText(expectedMonthPct)

    await radar.locator('.radar-hit--core').hover()
    await expect(radar.locator('.radar-breakdown')).toHaveAttribute('data-inspecting', 'daily')
    await expect(radar.locator('.radar-breakdown')).toContainText('7d 14%')
    await expect(radar.locator('.radar-breakdown')).toContainText('All 10%')
  }
})

test('past days preserve a snapshot of their levers even after today levers are edited or removed', async ({
  page,
}) => {
  const today = new Date()
  const dayIso = (offset: number) => {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset, 12)
    return [d.getFullYear(), d.getMonth() + 1, d.getDate()]
      .map((part, i) => String(part).padStart(i === 0 ? 4 : 2, '0'))
      .join('-')
  }
  const oldLever = {
    id: '55555555-5555-4555-8555-555555555555',
    action: 'Morning run',
    start: '07:00',
    end: '07:30',
  }
  const session = {
    version: 1,
    locale: 'en',
    current: {
      id: '11111111-1111-4111-8111-111111111111',
      startedOn: dayIso(-1),
      notes: {},
      levers: [oldLever],
      rules: [],
      attendance: {},
      cursor: { phase: 'morning', prompt: 'q1' },
      egoStage: null,
    },
    archives: [],
  }
  await page.addInitScript((value) => {
    if (!localStorage.getItem('one-day-reset.workspace')) {
      localStorage.setItem('one-day-reset.workspace', JSON.stringify(value))
    }
  }, session)

  await page.goto('/game')
  // Log yesterday's action to capture yesterday's snapshot
  const cadenceDays = page.locator('.cadence-day')
  await cadenceDays.nth(5).click()
  await page.locator('.quest-line').first().click()
  await expect(page.locator('.quest-line').first()).toHaveAttribute('aria-pressed', 'true')

  // Return to today, edit and delete that lever, and add a new one
  await page.locator('.quests-today').click()
  await page.getByRole('button', { name: 'Edit sheet' }).filter({ visible: true }).first().click()
  await page.getByRole('button', { name: 'Remove action 1' }).click()
  await page.getByRole('button', { name: 'Add time block' }).click()
  await page.getByRole('textbox', { name: 'Daily action 1' }).fill('Evening reading')
  await page.getByRole('button', { name: 'Done' }).filter({ visible: true }).first().click()

  await expect(page.locator('.quest-line')).toHaveCount(1)
  await expect(page.locator('.quest-line').first()).toContainText('Evening reading')

  // Switch back to yesterday: should still show the original snapshot ("Morning run") checked!
  await cadenceDays.nth(5).click()
  await expect(page.locator('.quest-line')).toHaveCount(1)
  await expect(page.locator('.quest-line').first()).toContainText('Morning run')
  await expect(page.locator('.quest-line').first()).toHaveAttribute('aria-pressed', 'true')
})
