import { Plus, Trash2 } from 'lucide-react'
import type { Lever, Rule } from '../../domain/session'
import type { Messages } from '../../i18n'

export function LeverEditor({
  items,
  onChange,
  m,
}: {
  items: Lever[]
  onChange: (next: Lever[]) => void
  m: Messages
}) {
  const update = (id: string, change: Partial<Omit<Lever, 'id'>>) =>
    onChange(items.map((item) => (item.id === id ? { ...item, ...change } : item)))

  return (
    <div className="collection">
      {items.map((item, index) => (
        <div className="lever-editor" key={item.id}>
          <div className="lever-times">
            <input
              type="time"
              aria-label={`${m.ui.startTime} ${index + 1}`}
              value={item.start}
              onChange={(event) => update(item.id, { start: event.target.value })}
            />
            <span aria-hidden="true">–</span>
            <input
              type="time"
              aria-label={`${m.ui.endTime} ${index + 1}`}
              value={item.end}
              onChange={(event) => update(item.id, { end: event.target.value })}
            />
          </div>
          <textarea
            rows={1}
            aria-label={`${m.ui.lever} ${index + 1}`}
            value={item.action}
            maxLength={12000}
            placeholder={m.ui.lever}
            onChange={(event) => update(item.id, { action: event.target.value })}
          />
          <button
            type="button"
            className="icon-button"
            aria-label={`${m.ui.removeLever} ${index + 1}`}
            onClick={() => onChange(items.filter(({ id }) => id !== item.id))}
          >
            <Trash2 size={15} />
          </button>
        </div>
      ))}
      {items.length < 3 && (
        <button
          type="button"
          className="pill pill--outline small"
          onClick={() =>
            onChange([...items, { id: crypto.randomUUID(), start: '', end: '', action: '' }])
          }
        >
          <Plus size={14} /> {m.ui.addLever}
        </button>
      )}
    </div>
  )
}

export function RuleEditor({
  items,
  onChange,
  m,
}: {
  items: Rule[]
  onChange: (next: Rule[]) => void
  m: Messages
}) {
  return (
    <div className="collection">
      {items.map((rule, index) => (
        <div className="rule-editor" key={rule.id}>
          <textarea
            rows={1}
            aria-label={`${m.ui.rule} ${index + 1}`}
            placeholder={m.ui.placeholderRule}
            value={rule.text}
            maxLength={12000}
            onChange={(event) =>
              onChange(
                items.map((item) =>
                  item.id === rule.id ? { ...item, text: event.target.value } : item,
                ),
              )
            }
          />
          <button
            type="button"
            className="icon-button"
            aria-label={`${m.ui.removeRule} ${index + 1}`}
            onClick={() => onChange(items.filter(({ id }) => id !== rule.id))}
          >
            <Trash2 size={15} />
          </button>
        </div>
      ))}
      {items.length < 30 && (
        <button
          type="button"
          className="pill pill--outline small"
          onClick={() => onChange([...items, { id: crypto.randomUUID(), text: '' }])}
        >
          <Plus size={14} /> {m.ui.addRule}
        </button>
      )}
    </div>
  )
}
