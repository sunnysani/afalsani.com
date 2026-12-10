import { memo, useState } from 'react'
import type { FocusEvent } from 'react'
import { DONE } from '../config'
import { daysBetween, formatDay, formatStamp, isDay, nearestDeadline, relativeDay } from '../dates'
import type { Nearest } from '../dates'
import { linkText, normalizeUrl } from '../links'
import type { Task } from '../types'
import { useDraft } from '../useDraft'
import { removeTask, updateTask } from '../useTasks'
import { DateField } from './DateField'
import { DeadlineEditor, withDate } from './DeadlineEditor'
import { ChevronDown, ChevronRight } from './icons'
import { LinkEditor } from './LinkEditor'
import { StatusControl } from './StatusControl'
import { TitleField } from './TitleField'

type Props = {
  task: Task
  today: string
  expanded: boolean
  onToggle: (id: string) => void
  /** Typing in the row: keep it where it is in the list until focus leaves. */
  onHold: (task: Task) => void
  onRelease: () => void
}

const isField = (target: EventTarget) =>
  target instanceof HTMLElement && target.matches('input, textarea, select')

export const TaskRow = memo(function TaskRow({
  task,
  today,
  expanded,
  onToggle,
  onHold,
  onRelease,
}: Props) {
  const done = task.status === DONE
  const title = useDraft(task.title, (next) => updateTask(task, { title: next }), {
    parse: (value) => value.trim() || null,
  })

  // The row shows the nearest deadline. While its date is being edited the
  // field stays tied to that same deadline, even if another becomes nearest.
  const [pinned, setPinned] = useState<number | null>(null)
  const nearest = nearestDeadline(task.deadlines, today)
  const pinnedDeadline = pinned === null ? undefined : task.deadlines[pinned]
  const shown: Nearest | null =
    pinned !== null && pinnedDeadline
      ? {
          index: pinned,
          deadline: pinnedDeadline,
          days: isDay(pinnedDeadline.date) ? daysBetween(today, pinnedDeadline.date) : 0,
          passed: 0,
        }
      : nearest
  const dated = task.deadlines.filter((deadline) => isDay(deadline.date)).length
  const others = shown ? dated - 1 - shown.passed : 0

  const setShownDate = (date: string) => {
    if (shown) {
      updateTask(task, (current) => ({ deadlines: withDate(current.deadlines, shown.index, date) }))
    } else if (date) {
      setPinned(task.deadlines.length)
      updateTask(task, (current) => ({ deadlines: [...current.deadlines, { label: '', date }] }))
    }
  }

  const links = task.links.flatMap((link) => {
    const href = normalizeUrl(link.url)
    return href ? [{ href, type: link.type, text: linkText(link) }] : []
  })

  const detailsId = `details-${task.id}`

  return (
    <li
      className="task"
      data-status={task.status}
      onFocus={(event) => {
        if (isField(event.target)) onHold(task)
      }}
      onBlur={(event: FocusEvent<HTMLLIElement>) => {
        if (!event.currentTarget.contains(event.relatedTarget)) onRelease()
      }}
    >
      <div className="grid gap-3 p-3 sm:p-4">
        <div className="flex items-start gap-1">
          <TitleField
            {...title}
            className={`flex-1 ${done ? 'text-muted line-through decoration-faint' : ''}`}
          />
          <button
            type="button"
            className="btn btn-icon"
            aria-expanded={expanded}
            aria-controls={detailsId}
            aria-label={expanded ? 'Hide details' : 'Show details'}
            onClick={() => onToggle(task.id)}
          >
            {expanded ? <ChevronDown /> : <ChevronRight />}
          </button>
        </div>

        <StatusControl
          value={task.status}
          onChange={(status) => {
            // A status change is a deliberate move: let the row go to its new group.
            onRelease()
            updateTask(task, { status })
          }}
        />

        {done ? (
          <p className="text-sm text-faint">
            Completed{task.completedAt ? ` ${formatStamp(task.completedAt)}` : ''}
          </p>
        ) : (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <DateField
              value={shown?.deadline.date ?? ''}
              label={shown ? 'Nearest deadline' : 'Add a deadline'}
              onCommit={setShownDate}
              onFocus={() => setPinned(shown?.index ?? null)}
              onBlur={() => setPinned(null)}
            />
            {shown && isDay(shown.deadline.date) ? (
              <p className="min-w-0 text-sm">
                <span
                  className={`font-semibold ${
                    shown.days < 0 ? 'text-danger' : shown.days === 0 ? 'text-warn' : 'text-foreground'
                  }`}
                >
                  {relativeDay(shown.days)}
                </span>
                <span className="text-faint">
                  {` · ${formatDay(shown.deadline.date, today)}`}
                  {shown.deadline.label && ` · ${shown.deadline.label}`}
                </span>
                {shown.passed > 0 && (
                  <span className="text-warn">{` · ${shown.passed} passed`}</span>
                )}
                {others > 0 && <span className="text-faint">{` · ${others} more`}</span>}
              </p>
            ) : null}
          </div>
        )}

        {links.length > 0 && (
          <ul className="flex flex-wrap gap-2" aria-label="Links">
            {links.map((link, index) => (
              <li key={index} className="max-w-full">
                <a className="chip" href={link.href} target="_blank" rel="noopener noreferrer">
                  <span className="chip-type">{link.type}</span>
                  <span className="truncate">{link.text}</span>
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>

      {expanded && <Details id={detailsId} task={task} today={today} />}
    </li>
  )
})

function Details({ id, task, today }: { id: string; task: Task; today: string }) {
  const notes = useDraft(task.notes, (next) => updateTask(task, { notes: next }))
  const [confirming, setConfirming] = useState(false)

  return (
    <div id={id} className="grid gap-5 border-t border-border p-3 sm:p-4">
      <label className="block">
        <span className="label">Notes</span>
        <textarea
          className="field mt-2 w-full"
          rows={3}
          aria-label="Notes"
          placeholder="Plain text"
          {...notes}
        />
      </label>

      <DeadlineEditor task={task} today={today} />
      <LinkEditor task={task} />

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <p className="text-xs leading-relaxed text-faint">
          {task.createdAt && <>Created {formatStamp(task.createdAt)}</>}
          {task.updatedAt && <> · Updated {formatStamp(task.updatedAt)}</>}
          {task.completedAt && <> · Completed {formatStamp(task.completedAt)}</>}
        </p>
        {confirming ? (
          <div role="alertdialog" aria-label="Delete this task?" className="flex items-center gap-2">
            <span className="text-sm font-semibold">Delete this task?</span>
            <button type="button" className="btn" autoFocus onClick={() => setConfirming(false)}>
              Cancel
            </button>
            <button type="button" className="btn btn-danger" onClick={() => removeTask(task)}>
              Delete
            </button>
          </div>
        ) : (
          <button type="button" className="btn" onClick={() => setConfirming(true)}>
            Delete
          </button>
        )}
      </div>
    </div>
  )
}
