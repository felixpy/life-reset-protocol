import { createSession, localDay, type Session } from '../../domain/session'
import type { Messages } from '../../i18n'

export function makeSample(m: Messages, now: Date): Session {
  const result = createSession(localDay(now, -18))
  const [vision, antiVision, yearGoal, monthProject] = m.game.demo
  const levers = m.game.demoLevers.map((action, index) => ({
    id: crypto.randomUUID(),
    action,
    start: ['07:30', '12:30', '19:30'][index],
    end: ['08:15', '13:00', '20:00'][index],
  }))
  const planned = levers.map(({ id }) => id)
  return {
    ...result,
    notes: { vision, antiVision, yearGoal, monthProject },
    levers,
    rules: m.game.demoRules.map((text) => ({ id: crypto.randomUUID(), text })),
    attendance: Object.fromEntries(
      Array.from({ length: 7 }, (_, index) => [
        localDay(now, index - 6),
        { planned, completed: planned.slice(0, [3, 2, 3, 1, 3, 2, 2][index]) },
      ]),
    ),
  }
}
