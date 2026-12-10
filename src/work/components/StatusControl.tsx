import { STATUSES } from '../config'
import type { Status } from '../types'

/** Every status is one tap away; the current one is filled in. */
export function StatusControl({
  value,
  onChange,
}: {
  value: Status
  onChange: (next: Status) => void
}) {
  return (
    <div role="group" aria-label="Status" className="status">
      {STATUSES.map((status) => (
        <button
          key={status}
          type="button"
          data-status={status}
          aria-pressed={status === value}
          onClick={() => {
            if (status !== value) onChange(status)
          }}
        >
          {status}
        </button>
      ))}
    </div>
  )
}
