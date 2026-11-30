import { noteIds, phases, prompts, type NoteId, type Phase, type PromptId } from './protocol'
import { localeCodes, type Locale } from '../i18n/locales'

export type Lever = {
  id: string
  action: string
  start: string
  end: string
}

export type Rule = {
  id: string
  text: string
}

export type AttendanceEntry = {
  planned: string[]
  completed: string[]
  items?: Lever[]
}

export type Session = {
  id: string
  startedOn: string
  notes: Partial<Record<NoteId, string>>
  levers: Lever[]
  rules: Rule[]
  attendance: Record<string, AttendanceEntry>
  cursor: {
    phase: Phase
    prompt: PromptId
  }
  egoStage: number | null
}

export type Workspace = {
  version: 1
  locale: Locale
  current: Session | null
  archives: Session[]
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const DAY_RE = /^\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/
const TIME_RE = /^(?:[01]\d|2[0-3]):[0-5]\d$/
const NOTE_ID_SET = new Set<string>(noteIds)
const PHASE_SET = new Set<string>(phases)
const PROMPT_SET = new Set<string>(prompts)
const LOCALE_SET = new Set<string>(localeCodes)

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function assert(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(message)
}

function isText(value: unknown): value is string {
  return typeof value === 'string' && value.length <= 12_000
}

function isUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID_RE.test(value)
}

function isDay(value: unknown): value is string {
  if (typeof value !== 'string' || !DAY_RE.test(value)) return false
  const [y, m, d] = value.split('-').map(Number)
  const check = new Date(Date.UTC(y, m - 1, d))
  return check.getUTCFullYear() === y && check.getUTCMonth() === m - 1 && check.getUTCDate() === d
}

function isTime(value: unknown): value is string {
  return value === '' || (typeof value === 'string' && TIME_RE.test(value))
}

function uniqueIds(items: { id: string }[]) {
  return new Set(items.map(({ id }) => id)).size === items.length
}

function parseLever(item: unknown): Lever {
  assert(isRecord(item), 'Invalid lever')
  assert(isUuid(item.id), 'Invalid lever id')
  assert(isText(item.action), 'Invalid lever action')
  assert(isTime(item.start), 'Invalid lever start')
  assert(isTime(item.end), 'Invalid lever end')
  return { id: item.id, action: item.action, start: item.start, end: item.end }
}

function parseSession(value: unknown): Session {
  assert(isRecord(value), 'Invalid session')
  assert(isUuid(value.id), 'Invalid session id')
  assert(isDay(value.startedOn), 'Invalid session date')

  assert(isRecord(value.notes), 'Invalid notes')
  const notes: Partial<Record<NoteId, string>> = {}
  for (const [key, entry] of Object.entries(value.notes)) {
    assert(NOTE_ID_SET.has(key), 'Invalid note id')
    if (entry !== undefined) {
      assert(isText(entry), 'Invalid note text')
      notes[key as NoteId] = entry
    }
  }

  assert(Array.isArray(value.levers) && value.levers.length <= 3, 'Invalid levers')
  const levers: Lever[] = value.levers.map(parseLever)
  assert(uniqueIds(levers), 'Duplicate lever ids')

  assert(Array.isArray(value.rules) && value.rules.length <= 30, 'Invalid rules')
  const rules: Rule[] = value.rules.map((item) => {
    assert(isRecord(item), 'Invalid rule')
    assert(isUuid(item.id), 'Invalid rule id')
    assert(isText(item.text), 'Invalid rule text')
    return { id: item.id, text: item.text }
  })
  assert(uniqueIds(rules), 'Duplicate rule ids')

  assert(isRecord(value.attendance), 'Invalid attendance')
  const attendance: Record<string, AttendanceEntry> = {}
  for (const [dateKey, entry] of Object.entries(value.attendance)) {
    assert(isDay(dateKey), 'Invalid attendance date')
    assert(isRecord(entry), 'Invalid attendance entry')
    assert(
      Array.isArray(entry.planned) && entry.planned.length <= 3 && entry.planned.every(isUuid),
      'Invalid planned levers',
    )
    assert(
      Array.isArray(entry.completed) &&
        entry.completed.length <= 3 &&
        entry.completed.every(isUuid),
      'Invalid completed levers',
    )
    const planned = entry.planned
    const completed = entry.completed
    assert(new Set(planned).size === planned.length, 'Duplicate planned')
    assert(new Set(completed).size === completed.length, 'Duplicate completed')
    assert(
      completed.every((id) => planned.includes(id)),
      'Completed lever not in planned',
    )
    let items: Lever[] | undefined
    if (entry.items !== undefined) {
      assert(Array.isArray(entry.items) && entry.items.length <= 3, 'Invalid attendance items')
      items = entry.items.map(parseLever)
      assert(uniqueIds(items), 'Duplicate attendance lever ids')
    }
    attendance[dateKey] = items ? { planned, completed, items } : { planned, completed }
  }

  assert(isRecord(value.cursor), 'Invalid cursor')
  assert(
    typeof value.cursor.phase === 'string' && PHASE_SET.has(value.cursor.phase),
    'Invalid phase',
  )
  assert(
    typeof value.cursor.prompt === 'string' && PROMPT_SET.has(value.cursor.prompt),
    'Invalid prompt',
  )

  const egoStage = value.egoStage
  assert(
    egoStage === null ||
      (typeof egoStage === 'number' &&
        Number.isInteger(egoStage) &&
        egoStage >= 0 &&
        egoStage <= 8),
    'Invalid egoStage',
  )

  return {
    id: value.id,
    startedOn: value.startedOn,
    notes,
    levers,
    rules,
    attendance,
    cursor: {
      phase: value.cursor.phase as Phase,
      prompt: value.cursor.prompt as PromptId,
    },
    egoStage,
  }
}

export type SessionMetrics = {
  elapsedDays: number
  recent7Ratio: number
  overallRatio: number
  score: number
  visionFilled: number
  visionClarity: number
  hasYearGoal: boolean
  hasMonthProject: boolean
}

const DAY_MS = 86_400_000

function dayNumber(iso: string) {
  const [y, m, d] = iso.split('-').map(Number)
  return Math.floor(Date.UTC(y, m - 1, d) / DAY_MS)
}

export function sessionMetrics(session: Session | null, today: string): SessionMetrics {
  if (!session) {
    return {
      elapsedDays: 0,
      recent7Ratio: 0,
      overallRatio: 0,
      score: 0,
      visionFilled: 0,
      visionClarity: 0,
      hasYearGoal: false,
      hasMonthProject: false,
    }
  }

  const todayNum = dayNumber(today)
  let startNum = Math.min(dayNumber(session.startedOn), todayNum)
  const logged: Array<{ num: number; rate: number }> = []

  for (const [date, entry] of Object.entries(session.attendance)) {
    if (!isDay(date)) continue
    const num = dayNumber(date)
    if (num > todayNum) continue
    if (num < startNum) startNum = num
    const rate =
      entry.planned.length > 0 ? Math.min(1, entry.completed.length / entry.planned.length) : 0
    logged.push({ num, rate })
  }

  const elapsedDays = Math.max(1, todayNum - startNum + 1)
  const recent7Start = Math.max(startNum, todayNum - 6)
  const recent7Days = todayNum - recent7Start + 1

  let overallSum = 0
  let recent7Sum = 0
  for (const { num, rate } of logged) {
    if (num >= startNum) overallSum += rate
    if (num >= recent7Start) recent7Sum += rate
  }

  const overallAvg = overallSum / elapsedDays
  const recent7Avg = recent7Sum / recent7Days

  const pillars = [
    Boolean(session.notes.vision?.trim()),
    Boolean(session.notes.antiVision?.trim()),
    Boolean(session.notes.identityStatement?.trim()),
    session.rules.some(({ text }) => text.trim()),
  ]
  const visionFilled = pillars.filter(Boolean).length

  return {
    elapsedDays,
    recent7Ratio: Math.round(recent7Avg * 100),
    overallRatio: Math.round(overallAvg * 100),
    score: Math.round((0.7 * recent7Avg + 0.3 * overallAvg) * 100),
    visionFilled,
    visionClarity: Math.round((visionFilled / pillars.length) * 100),
    hasYearGoal: Boolean(session.notes.yearGoal?.trim()),
    hasMonthProject: Boolean(session.notes.monthProject?.trim()),
  }
}

export function localDay(date = new Date(), offset = 0) {
  const value = new Date(date.getFullYear(), date.getMonth(), date.getDate() + offset, 12)
  return [value.getFullYear(), value.getMonth() + 1, value.getDate()]
    .map((part, index) => String(part).padStart(index === 0 ? 4 : 2, '0'))
    .join('-')
}

export function createWorkspace(): Workspace {
  return { version: 1, locale: 'en', current: null, archives: [] }
}

export function createSession(today = localDay()): Session {
  return {
    id: crypto.randomUUID(),
    startedOn: today,
    notes: {},
    levers: [],
    rules: [],
    attendance: {},
    cursor: { phase: 'morning', prompt: 'q1' },
    egoStage: null,
  }
}

export function hasEntries(value: Session | null): value is Session {
  return Boolean(
    value &&
    (Object.values(value.notes).some((entry) => entry.trim()) ||
      value.levers.length ||
      value.rules.length ||
      Object.keys(value.attendance).length),
  )
}

export function writeNote(value: Session, id: NoteId, entry: string): Session {
  const notes = { ...value.notes }
  if (entry) notes[id] = entry
  else delete notes[id]
  return { ...value, notes }
}

export function progress(value: Session | null, date: string) {
  return (
    value?.attendance[date] ?? {
      planned: value?.levers.filter(({ action }) => action.trim()).map(({ id }) => id) ?? [],
      completed: [],
    }
  )
}

export function sortLevers(levers: readonly Lever[]): Lever[] {
  return [...levers].sort((a, b) => {
    const aPrimary = a.start || a.end
    const bPrimary = b.start || b.end
    if (!aPrimary && !bPrimary) return 0
    if (!aPrimary) return 1
    if (!bPrimary) return -1
    if (aPrimary !== bPrimary) return aPrimary.localeCompare(bPrimary)
    const aHasStart = Boolean(a.start)
    const bHasStart = Boolean(b.start)
    if (aHasStart !== bHasStart) return aHasStart ? -1 : 1
    if (a.end !== b.end) {
      if (!a.end) return 1
      if (!b.end) return -1
      return a.end.localeCompare(b.end)
    }
    return 0
  })
}

export function removeArchive(workspace: Workspace, id: string): Workspace {
  const archives = workspace.archives.filter((entry) => entry.id !== id)
  return archives.length === workspace.archives.length ? workspace : { ...workspace, archives }
}

export function dayLevers(value: Session | null, date: string, today: string): Lever[] {
  if (!value) return []
  if (date !== today) {
    const snapshot = value.attendance[date]?.items?.filter(({ action }) => action.trim())
    if (snapshot && snapshot.length > 0) return snapshot
  }
  return value.levers.filter(({ action }) => action.trim())
}

export function changeLevers(value: Session, levers: Lever[], date: string): Session {
  const next = { ...value, levers }
  const entry = value.attendance[date]
  if (!entry) return next
  const items = levers.filter(({ action }) => action.trim()).map((item) => ({ ...item }))
  const planned = items.map(({ id }) => id)
  return {
    ...next,
    attendance: {
      ...value.attendance,
      [date]: {
        planned,
        completed: entry.completed.filter((id) => planned.includes(id)),
        items,
      },
    },
  }
}

export function toggleLever(value: Session, id: string, date: string): Session {
  const snapshot = value.attendance[date]?.items?.filter(({ action }) => action.trim())
  const baseItems =
    snapshot && snapshot.length > 0 ? snapshot : value.levers.filter(({ action }) => action.trim())
  const match =
    baseItems.find((item) => item.id === id) ??
    value.levers.find((item) => item.id === id && item.action.trim())
  if (!match) return value
  const items = baseItems.some((item) => item.id === id)
    ? baseItems.map((item) => ({ ...item }))
    : [...baseItems.map((item) => ({ ...item })), { ...match }]
  const existing = progress(value, date)
  const planned = existing.planned.includes(id) ? existing.planned : [...existing.planned, id]
  const completed = existing.completed.includes(id)
    ? existing.completed.filter((entry) => entry !== id)
    : [...existing.completed, id]
  if (completed.length === 0) {
    const attendance = { ...value.attendance }
    delete attendance[date]
    return { ...value, attendance }
  }
  return {
    ...value,
    attendance: {
      ...value.attendance,
      [date]: { planned, completed, items },
    },
  }
}

export function parseWorkspace(raw: string): Workspace {
  const parsed: unknown = JSON.parse(raw)
  assert(isRecord(parsed), 'Invalid workspace')
  assert(parsed.version === 1, 'Unsupported workspace version')
  assert(typeof parsed.locale === 'string' && LOCALE_SET.has(parsed.locale), 'Invalid locale')
  const current = parsed.current === null ? null : parseSession(parsed.current)
  assert(Array.isArray(parsed.archives), 'Invalid archives')
  const archives = parsed.archives.map(parseSession)
  assert(uniqueIds(archives), 'Duplicate archive ids')
  assert(!current || !archives.some(({ id }) => id === current.id), 'Current duplicates archive')
  return {
    version: 1,
    locale: parsed.locale as Locale,
    current,
    archives,
  }
}
