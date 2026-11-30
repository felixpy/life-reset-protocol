import { interrupts } from './protocol'
import { localDay, sortLevers, type Session, type Workspace } from './session'
import type { Messages } from '../i18n'
import { source } from '../ui/paths'

export function download(content: BlobPart, file: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const link = document.createElement('a')
  link.href = url
  link.download = file
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000)
}

export function exportWorkspace(workspace: Workspace) {
  download(JSON.stringify(workspace, null, 2), 'one-day-reset-backup.json', 'application/json')
}

function escapeCalendar(text: string) {
  return text
    .replaceAll('\\', '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n')
    .replaceAll(',', '\\,')
    .replaceAll(';', '\\;')
}

function foldCalendar(line: string) {
  const encoder = new TextEncoder()
  const parts = ['']
  let length = 0
  for (const char of line) {
    const bytes = encoder.encode(char).length
    if (length + bytes > 75) {
      parts.push(' ')
      length = 1
    }
    parts[parts.length - 1] += char
    length += bytes
  }
  return parts.join('\r\n')
}

export function createCalendar(questions: string[], offset: number, now = new Date()) {
  const day = localDay(now, offset).replaceAll('-', '')
  const stamp = now.toISOString().replace(/[-:]|\.\d{3}/g, '')
  const events = interrupts.flatMap(({ id, time }, index) => {
    const [hour, minute] = time.split(':').map(Number)
    const endMinute = minute + 10
    const end = `${String(hour + Math.floor(endMinute / 60)).padStart(2, '0')}${String(endMinute % 60).padStart(2, '0')}`
    const question = escapeCalendar(questions[index])
    return [
      'BEGIN:VEVENT',
      `UID:${day}-${id}@oneday-protocol.pages.dev`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${day}T${time.replace(':', '')}00`,
      `DTEND:${day}T${end}00`,
      `SUMMARY:${question}`,
      'BEGIN:VALARM',
      'TRIGGER:PT0S',
      'ACTION:DISPLAY',
      `DESCRIPTION:${question}`,
      'END:VALARM',
      'END:VEVENT',
    ]
  })
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//One-Day Reset//Daytime Interrupts//EN',
    'CALSCALE:GREGORIAN',
    ...events,
    'END:VCALENDAR',
    '',
  ]
    .map(foldCalendar)
    .join('\r\n')
}

export function exportCalendar(questions: string[], offset: number) {
  download(
    createCalendar(questions, offset),
    `one-day-reset-${localDay(new Date(), offset)}.ics`,
    'text/calendar;charset=utf-8',
  )
}

type Block = { title: string; value: string }
export function sheetBlocks(m: Messages, session: Session | null): Block[] {
  const notes = session?.notes ?? {}
  const levers = sortLevers(session?.levers.filter(({ action }) => action.trim()) ?? [])
  const rules = session?.rules.filter(({ text }) => text.trim()) ?? []
  return [
    ...(['vision', 'antiVision', 'yearGoal', 'monthProject'] as const).map((key, index) => ({
      title: m.game.cards[index],
      value: notes[key] ?? '',
    })),
    {
      title: m.ui.daily,
      value: levers
        .map(({ action, start, end }) =>
          [start && end ? `${start}–${end}` : start || end, action].filter(Boolean).join(' · '),
        )
        .join('\n'),
    },
    { title: m.ui.constraints, value: rules.map(({ text }) => text).join('\n') },
  ]
}

export function exportMarkdown(m: Messages, session: Session | null) {
  const extra = (['identityStatement', 'whyStuck', 'enemy'] as const)
    .filter((id) => session?.notes[id]?.trim())
    .map((id) => ({ title: m.protocol.synthesis[id], value: session?.notes[id] ?? '' }))
  const sections = [...sheetBlocks(m, session), ...extra]
  const md = [
    `# ${m.ui.gameSheet}`,
    '',
    ...sections.flatMap(({ title, value }) => [`## ${title}`, '', value || m.ui.empty, '']),
    `[${m.ui.source}](${source})`,
    '',
  ].join('\n')
  download(md, 'life-game-sheet.md', 'text/markdown;charset=utf-8')
}

function wrapLine(ctx: CanvasRenderingContext2D, line: string, width: number) {
  const result: string[] = []
  let segment = ''
  const separator = new Intl.Segmenter(document.documentElement.lang, { granularity: 'grapheme' })
  for (const { segment: char } of separator.segment(line)) {
    if (segment && ctx.measureText(segment + char).width > width) {
      result.push(segment.trimEnd())
      segment = ''
    }
    segment += char
  }
  return [...result, segment.trimEnd()]
}

export async function exportPoster(m: Messages, session: Session | null) {
  await document.fonts.ready
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const width = 1080
  const padding = 72
  const content = canvas.getContext('2d')!
  const font = getComputedStyle(document.documentElement).getPropertyValue('--body')
  content.font = `25px ${font}`
  const blocks = sheetBlocks(m, session).map((block) => ({
    ...block,
    lines: (block.value || m.ui.empty)
      .split('\n')
      .flatMap((line) => wrapLine(content, line, width - padding * 2 - 48)),
  }))
  const lineHeight = 39
  canvas.width = width
  canvas.height =
    225 + blocks.reduce((height, block) => height + block.lines.length * lineHeight + 96, 0)
  ctx.fillStyle = '#0b0c0e'
  ctx.fillRect(0, 0, width, canvas.height)
  ctx.font = `20px ${font}`
  ctx.fillStyle = '#f05b43'
  ctx.fillText('ONE-DAY RESET', padding, 72)
  ctx.font = `54px ${getComputedStyle(document.documentElement).getPropertyValue('--display')}`
  ctx.fillStyle = '#fff'
  ctx.fillText(m.ui.gameSheet, padding, 145, width - padding * 2)
  let y = 182
  for (const { title, lines } of blocks) {
    const height = lines.length * lineHeight + 72
    ctx.fillStyle = '#14161a'
    ctx.fillRect(padding, y, width - padding * 2, height)
    ctx.fillStyle = '#f07964'
    ctx.font = `20px ${font}`
    ctx.fillText(title, padding + 24, y + 33, width - padding * 2 - 48)
    ctx.fillStyle = '#f4f5f6'
    ctx.font = `25px ${font}`
    lines.forEach((line, index) => ctx.fillText(line, padding + 24, y + 75 + index * lineHeight))
    y += height + 24
  }
  const image = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve))
  if (image) download(image, 'life-game-sheet.png', 'image/png')
}
