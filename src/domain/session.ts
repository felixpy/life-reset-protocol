import { z } from 'zod'
import { noteIds, phases, prompts, type NoteId } from './protocol'
import { localeCodes } from '../i18n/locales'

const day = z.iso.date()
const text = z.string().max(12_000)
const uuid = z.uuid()
const time = z.union([z.iso.time({ precision: -1 }), z.literal('')])
const lever = z.object({ id: uuid, action: text, start: time, end: time })
const rule = z.object({ id: uuid, text })
const attendance = z
  .object({ planned: z.array(uuid).max(3), completed: z.array(uuid).max(3) })
  .refine(
    ({ planned, completed }) =>
      new Set(planned).size === planned.length &&
      new Set(completed).size === completed.length &&
      completed.every((id) => planned.includes(id)),
  )
const session = z.object({
  id: uuid,
  startedOn: day,
  notes: z.partialRecord(z.enum(noteIds), text),
  levers: z.array(lever).max(3).refine(uniqueIds),
  rules: z.array(rule).max(30).refine(uniqueIds),
  attendance: z.record(day, attendance),
  cursor: z.object({ phase: z.enum(phases), prompt: z.enum(prompts) }),
  egoStage: z.number().int().min(0).max(8).nullable(),
})
const workspace = z
  .object({
    version: z.literal(1),
    locale: z.enum(localeCodes),
    current: session.nullable(),
    archives: z.array(session).refine(uniqueIds),
  })
  .refine(({ current, archives }) => !current || !archives.some(({ id }) => id === current.id))

function uniqueIds(items: { id: string }[]) {
  return new Set(items.map(({ id }) => id)).size === items.length
}

export type Session = z.infer<typeof session>
export type Workspace = z.infer<typeof workspace>
export type Lever = z.infer<typeof lever>
export type Rule = z.infer<typeof rule>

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

export function changeLevers(value: Session, levers: Lever[], date: string): Session {
  const next = { ...value, levers }
  const entry = value.attendance[date]
  if (!entry) return next
  const planned = progress({ ...next, attendance: {} }, date).planned
  return {
    ...next,
    attendance: {
      ...value.attendance,
      [date]: {
        planned,
        completed: entry.completed.filter((id) => planned.includes(id)),
      },
    },
  }
}

export function toggleLever(value: Session, id: string, date: string): Session {
  const { planned, completed } = progress(value, date)
  if (!planned.includes(id)) return value
  return {
    ...value,
    attendance: {
      ...value.attendance,
      [date]: {
        planned,
        completed: completed.includes(id)
          ? completed.filter((entry) => entry !== id)
          : [...completed, id],
      },
    },
  }
}

export function parseWorkspace(raw: string): Workspace {
  return workspace.parse(JSON.parse(raw))
}
