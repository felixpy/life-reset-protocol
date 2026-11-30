import { useState } from 'react'
import { Popover, PopoverContent, PopoverTrigger } from '@ui-sdk/react/popover'
import { TimeInput } from '@ui-sdk/react/time-input'
import { Clock, X } from 'lucide-react'
import './time-picker.css'

const hours = Array.from({ length: 24 }, (_, index) => String(index).padStart(2, '0'))
const minutes = Array.from({ length: 12 }, (_, index) => String(index * 5).padStart(2, '0'))

function splitTime(value: string): [string | null, string | null] {
  const match = /^(\d{2}):(\d{2})$/.exec(value)
  return match ? [match[1], match[2]] : [null, null]
}

export function TimePicker({
  value,
  onChange,
  ariaLabel,
  clearLabel,
}: {
  value: string
  onChange: (next: string) => void
  ariaLabel: string
  clearLabel: string
}) {
  const [open, setOpen] = useState(false)
  const [selectedHour, selectedMinute] = splitTime(value)

  function pickHour(hour: string) {
    onChange(`${hour}:${selectedMinute ?? '00'}`)
  }

  function pickMinute(minute: string) {
    onChange(`${selectedHour ?? '09'}:${minute}`)
    setOpen(false)
  }

  return (
    <Popover open={open} onOpenChange={(next) => setOpen(next)}>
      <div className="time-picker glow-surface">
        <TimeInput
          className="time-picker-input"
          aria-label={ariaLabel}
          hourCycle={24}
          granularity="minute"
          value={value || null}
          onValueChange={(next) => onChange(next ?? '')}
        />
        <PopoverTrigger className="time-picker-trigger" aria-label={ariaLabel}>
          <Clock size={13} aria-hidden="true" />
        </PopoverTrigger>
      </div>
      <PopoverContent className="time-picker-popover" side="bottom" align="start" sideOffset={8}>
        <div className="time-picker-header">
          <span>{value || '--:--'}</span>
          {value && (
            <button
              type="button"
              className="time-picker-clear"
              aria-label={clearLabel}
              onClick={() => {
                onChange('')
                setOpen(false)
              }}
            >
              <X size={12} aria-hidden="true" />
            </button>
          )}
        </div>
        <div className="time-picker-columns">
          <fieldset className="time-picker-column" aria-label="HH">
            {hours.map((hour) => (
              <button
                key={hour}
                type="button"
                className="time-picker-option"
                aria-pressed={selectedHour === hour}
                onClick={() => pickHour(hour)}
              >
                {hour}
              </button>
            ))}
          </fieldset>
          <fieldset className="time-picker-column" aria-label="MM">
            {minutes.map((minute) => (
              <button
                key={minute}
                type="button"
                className="time-picker-option"
                aria-pressed={selectedMinute === minute}
                onClick={() => pickMinute(minute)}
              >
                {minute}
              </button>
            ))}
          </fieldset>
        </div>
      </PopoverContent>
    </Popover>
  )
}
