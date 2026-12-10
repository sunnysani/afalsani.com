import { useCallback, useEffect, useRef, useState } from 'react'
import { draftPending } from './sync'

type Options = {
  /** Pause in typing, in ms, before the value is saved. */
  delay?: number
  /**
   * Cleans a typed value up for saving, or returns null if it cannot be saved
   * as it stands. A null is held back while typing and reverted on blur.
   */
  parse?: (value: string) => string | null
}

const keep = (value: string) => value

/**
 * An autosaving text field. Typing updates local state at once and saves after
 * a short pause (and always on blur). While the field has focus, changes
 * arriving from another device do not overwrite what is being typed.
 */
export function useDraft(value: string, save: (next: string) => void, options: Options = {}) {
  const { delay = 500, parse = keep } = options
  const [draft, setDraft] = useState(value)
  const state = useRef({
    draft,
    value,
    save,
    parse,
    focused: false,
    dirty: false,
    /** The stored value at the moment of our last save, until the new one arrives. */
    before: null as string | null,
  })
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => {
    const current = state.current
    current.save = save
    current.parse = parse
    if (current.before !== null) {
      // Our own save has not come back yet; the prop is still the old value.
      if (value === current.before) return
      current.before = null
    }
    current.value = value
    if (!current.focused && !current.dirty && current.draft !== value) {
      current.draft = value
      setDraft(value)
    }
  })

  /** Saves a pending change. Returns the text the field should settle on. */
  const flush = useCallback(() => {
    window.clearTimeout(timer.current)
    const current = state.current
    if (!current.dirty) return current.value
    current.dirty = false
    draftPending(-1)
    const parsed = current.parse(current.draft)
    if (parsed === null) return current.value
    if (parsed !== current.value) {
      current.save(parsed)
      current.before = current.value
      current.value = parsed
    }
    return parsed
  }, [])

  // Save whatever is pending if the row goes away (e.g. it moves to another group).
  useEffect(
    () => () => {
      flush()
    },
    [flush],
  )

  return {
    value: draft,
    onChange(event: { target: { value: string } }) {
      const current = state.current
      const next = event.target.value
      current.draft = next
      setDraft(next)
      if (!current.dirty) {
        current.dirty = true
        draftPending(1)
      }
      window.clearTimeout(timer.current)
      if (current.parse(next) !== null) timer.current = window.setTimeout(flush, delay)
    },
    onFocus() {
      state.current.focused = true
    },
    onBlur() {
      const current = state.current
      current.focused = false
      const settled = flush()
      current.draft = settled
      setDraft(settled)
    },
  }
}
