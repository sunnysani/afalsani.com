import { useEffect, useRef, useState } from 'react'
import { isDay } from '../dates'

type Props = {
  /** YYYY-MM-DD, or '' for no date. */
  value: string
  /** Called with a complete date, or '' when the field is left empty. */
  onCommit: (date: string) => void
  label: string
  className?: string
  onFocus?: () => void
  onBlur?: () => void
}

/**
 * A native date picker that saves as soon as a full date is chosen. While a
 * date is being typed segment by segment the half-finished values (and years
 * like 0202 on the way to 2026) wait until the field is left.
 */
export function DateField({ value, onCommit, label, className = '', onFocus, onBlur }: Props) {
  const [draft, setDraft] = useState(value)
  const focused = useRef(false)

  useEffect(() => {
    if (!focused.current) setDraft(value)
  }, [value])

  return (
    <input
      type="date"
      aria-label={label}
      className={`field ${className}`}
      value={draft}
      onFocus={() => {
        focused.current = true
        onFocus?.()
      }}
      onChange={(event) => {
        const next = event.target.value
        setDraft(next)
        if (isDay(next) && next >= '2000' && next !== value) onCommit(next)
      }}
      onBlur={() => {
        focused.current = false
        if (draft !== value && (draft === '' || isDay(draft))) onCommit(draft)
        else setDraft(value)
        onBlur?.()
      }}
    />
  )
}
