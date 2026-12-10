import { useState } from 'react'
import { daysBetween, isDay, relativeDay } from '../dates'
import type { Deadline, Task } from '../types'
import { useDraft } from '../useDraft'
import { updateTask } from '../useTasks'
import { DateField } from './DateField'
import { Close } from './icons'

/** Sets one deadline's date. Clearing the date of an unnamed deadline removes it. */
export function withDate(deadlines: Deadline[], index: number, date: string) {
  if (!date && !deadlines[index]?.label.trim()) return deadlines.filter((_, at) => at !== index)
  return deadlines.map((deadline, at) => (at === index ? { ...deadline, date } : deadline))
}

export function DeadlineEditor({ task, today }: { task: Task; today: string }) {
  const edit = (change: (deadlines: Deadline[]) => Deadline[]) =>
    updateTask(task, (current) => ({ deadlines: change(current.deadlines) }))
  const [label, setLabel] = useState('')
  // Bumped after each add, to hand the user a fresh, empty date picker.
  const [round, setRound] = useState(0)

  return (
    <section aria-label="Deadlines">
      <h3 className="label">Deadlines</h3>
      <ul className="mt-2 grid gap-3 sm:gap-2">
        {task.deadlines.map((deadline, index) => (
          <DeadlineItem
            key={index}
            deadline={deadline}
            today={today}
            onLabel={(next) =>
              edit((all) => all.map((item, at) => (at === index ? { ...item, label: next } : item)))
            }
            onDate={(date) => edit((all) => withDate(all, index, date))}
            onRemove={() => edit((all) => all.filter((_, at) => at !== index))}
          />
        ))}
        <li className="grid grid-cols-[1fr_auto] gap-2">
          <input
            className="field"
            aria-label="New deadline label"
            placeholder="Add a deadline: label (optional)"
            value={label}
            onChange={(event) => setLabel(event.target.value)}
          />
          <DateField
            key={round}
            value=""
            label="New deadline date"
            onCommit={(date) => {
              if (!date) return
              const added = { label: label.trim(), date }
              edit((all) => [...all, added])
              setLabel('')
              setRound((current) => current + 1)
            }}
          />
        </li>
      </ul>
    </section>
  )
}

function DeadlineItem({
  deadline,
  today,
  onLabel,
  onDate,
  onRemove,
}: {
  deadline: Deadline
  today: string
  onLabel: (label: string) => void
  onDate: (date: string) => void
  onRemove: () => void
}) {
  const label = useDraft(deadline.label, onLabel, { parse: (value) => value.trim() })
  const days = isDay(deadline.date) ? daysBetween(today, deadline.date) : null

  return (
    <li className="grid grid-cols-[1fr_auto] items-center gap-x-2 gap-y-1 sm:grid-cols-[1fr_7rem_auto_auto]">
      <input
        className="field col-span-2 sm:col-span-1"
        aria-label="Deadline label"
        placeholder="Label"
        {...label}
      />
      <span
        className={`order-last col-span-2 text-xs sm:order-none sm:col-span-1 sm:text-right ${
          days !== null && days < 0 ? 'text-danger' : 'text-faint'
        }`}
      >
        {days === null ? 'no date' : relativeDay(days)}
      </span>
      <DateField value={deadline.date} label="Deadline date" onCommit={onDate} />
      <button type="button" className="btn btn-icon" aria-label="Remove deadline" onClick={onRemove}>
        <Close />
      </button>
    </li>
  )
}
