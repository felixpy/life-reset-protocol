import { TimeInput } from '@ui-sdk/react/time-input'
import { Plus, Trash2 } from 'lucide-react'
import type { Lever, Rule } from '../../domain/session'
import type { Messages } from '../../i18n'
import './editors.css'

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
            <TimeInput
              className="time-input"
              aria-label={`${m.ui.startTime} ${index + 1}`}
              hourCycle={24}
              granularity="minute"
              value={item.start || null}
              onValueChange={(next) => update(item.id, { start: next ?? '' })}
            />
            <span aria-hidden="true">–</span>
            <TimeInput
              className="time-input"
              aria-label={`${m.ui.endTime} ${index + 1}`}
              hourCycle={24}
              granularity="minute"
              value={item.end || null}
              onValueChange={(next) => update(item.id, { end: next ?? '' })}
            />
          </div>
          <div className="editor-field">
            <textarea
              rows={1}
              aria-label={`${m.ui.lever} ${index + 1}`}
              value={item.action}
              maxLength={12000}
              placeholder={m.ui.lever}
              onChange={(event) => update(item.id, { action: event.target.value })}
            />
          </div>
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
          <div className="editor-field">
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
          </div>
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
