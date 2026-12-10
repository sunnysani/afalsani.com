import { useLayoutEffect, useRef } from 'react'

/** Browsers with `field-sizing` grow the box in CSS; the rest are measured. */
const GROWS_IN_CSS = typeof CSS !== 'undefined' && CSS.supports('field-sizing', 'content')

type Props = {
  value: string
  onChange: (event: { target: { value: string } }) => void
  onFocus: () => void
  onBlur: () => void
  className?: string
}

/** A one-line title that wraps onto more lines on a narrow screen. Enter finishes editing. */
export function TitleField({ value, onChange, onFocus, onBlur, className = '' }: Props) {
  const ref = useRef<HTMLTextAreaElement>(null)

  useLayoutEffect(() => {
    const element = ref.current
    if (GROWS_IN_CSS || !element) return
    const fit = () => {
      element.style.height = 'auto'
      element.style.height = `${element.scrollHeight + 2}px`
    }
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [value])

  return (
    <textarea
      ref={ref}
      rows={1}
      aria-label="Title"
      className={`field field-quiet title ${className}`}
      value={value}
      onChange={(event) =>
        onChange({ target: { value: event.target.value.replace(/\s*\n\s*/g, ' ') } })
      }
      onKeyDown={(event) => {
        if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
          event.preventDefault()
          event.currentTarget.blur()
        }
      }}
      onFocus={onFocus}
      onBlur={onBlur}
    />
  )
}
