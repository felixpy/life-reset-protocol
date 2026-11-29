export const chapters = ['identity', 'motives', 'identity-loop', 'ego-stages', 'feedback'] as const
export const phases = ['morning', 'daytime', 'evening'] as const
export const fields = [
  'whyStuck',
  'enemy',
  'antiVision',
  'vision',
  'yearGoal',
  'monthProject',
  'identityStatement',
] as const
export const prompts = [
  'q1',
  'q2',
  'q3',
  'q4',
  'q5',
  'q6',
  'q7',
  'q8',
  'q9',
  'q10',
  'q11',
  'q12',
  'q13',
  'q14',
] as const
export const walks = ['w1', 'w2', 'w3'] as const
export const interrupts = [
  { id: 'd1', time: '11:00' },
  { id: 'd2', time: '13:30' },
  { id: 'd3', time: '15:15' },
  { id: 'd4', time: '17:00' },
  { id: 'd5', time: '19:30' },
  { id: 'd6', time: '21:00' },
] as const
export const noteIds = [
  ...chapters,
  ...prompts,
  ...interrupts.map(({ id }) => id),
  ...walks,
  ...fields,
] as const
export type Chapter = (typeof chapters)[number]
export type Phase = (typeof phases)[number]
export type PromptId = (typeof prompts)[number]
export type NoteId = (typeof noteIds)[number]

export function promptGroup(index: number) {
  if (index < 4) return 0
  if (index < 11) return 1
  return 2
}
